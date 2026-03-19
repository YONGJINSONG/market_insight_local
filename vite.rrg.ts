import { promises as fs } from "fs";
import os from "os";
import path from "path";
import type { Plugin } from "vite";

const BENCHMARK = "SPY";
const TRAIL_LENGTH = 5;
const RS_PERIOD = 10;

const sectorEtfs = [
  { name: "Technology", symbol: "XLK" },
  { name: "Health Care", symbol: "XLV" },
  { name: "Financials", symbol: "XLF" },
  { name: "Energy", symbol: "XLE" },
  { name: "Consumer Discretionary", symbol: "XLY" },
  { name: "Consumer Staples", symbol: "XLP" },
  { name: "Industrials", symbol: "XLI" },
  { name: "Materials", symbol: "XLB" },
  { name: "Utilities", symbol: "XLU" },
  { name: "Real Estate", symbol: "XLRE" },
  { name: "Communication Services", symbol: "XLC" },
];

type DevConfig = {
  apiKey: string;
  requestDelaySeconds: number;
  responseTtlSeconds: number;
  symbolTtlSeconds: number;
};

type CachePayload<T> = {
  cachedAt?: number;
  payload?: T;
};

type AlphaVantageResponse = {
  Note?: string;
  Information?: string;
  ["Time Series (Daily)"]?: Record<string, { ["4. close"]?: string }>;
};

type SectorPoint = {
  rsRatio: number;
  rsMomentum: number;
};

type SectorResult = {
  name: string;
  symbol: string;
  trail: SectorPoint[];
};

type RrgPayload = {
  sectors: SectorResult[];
  lastUpdated: string;
  warnings?: string[];
  warning?: string;
  stale?: boolean;
};

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export function rrgDevProxy(rootDir: string): Plugin {
  return {
    name: "rrg-dev-proxy",
    configureServer(server) {
      server.middlewares.use("/api/rrg.php", async (req, res) => {
        if (req.method !== "GET") {
          res.statusCode = 405;
          res.setHeader("Content-Type", "application/json; charset=utf-8");
          res.end(JSON.stringify({ error: "Method Not Allowed" }));
          return;
        }

        try {
          const payload = await buildRrgPayload(rootDir);
          res.statusCode = 200;
          res.setHeader("Content-Type", "application/json; charset=utf-8");
          res.end(JSON.stringify(payload));
        } catch (error) {
          res.statusCode = 500;
          res.setHeader("Content-Type", "application/json; charset=utf-8");
          res.end(
            JSON.stringify({
              error: error instanceof Error ? error.message : "Unknown RRG proxy error",
            })
          );
        }
      });
    },
  };
}

async function buildRrgPayload(rootDir: string): Promise<RrgPayload> {
  const config = await loadDevConfig(rootDir);

  if (!config.apiKey) {
    throw new Error("RRG server API key is not configured. Set ALPHA_VANTAGE_API_KEY, ALPHA_VANTAGE_KEY, or create public/api/rrg-config.php.");
  }

  const cacheDir = path.join(os.tmpdir(), "market-pulse-rrg-dev");
  await fs.mkdir(cacheDir, { recursive: true });

  const responseCacheFile = path.join(cacheDir, "rrg-response.json");
  const cachedResponse = await loadJsonFile<RrgPayload>(responseCacheFile);

  if (isFreshPayload(cachedResponse, config.responseTtlSeconds) && cachedResponse.payload) {
    return cachedResponse.payload;
  }

  try {
    const remoteFetchState = { count: 0 };
    const benchmarkPrices = await loadSymbolPrices(BENCHMARK, config, cacheDir, remoteFetchState);
    const results: SectorResult[] = [];
    const warnings: string[] = [];

    for (const etf of sectorEtfs) {
      try {
        const sectorPrices = await loadSymbolPrices(etf.symbol, config, cacheDir, remoteFetchState);
        const trail = calculateRrgTrail(sectorPrices, benchmarkPrices, RS_PERIOD, TRAIL_LENGTH);

        if (trail.length > 0) {
          results.push({
            name: etf.name,
            symbol: etf.symbol,
            trail,
          });
        }
      } catch (error) {
        warnings.push(`${etf.symbol}: ${error instanceof Error ? error.message : "Unknown error"}`);
      }
    }

    if (results.length === 0) {
      throw new Error(`No RRG sector data could be calculated. ${warnings.join(" | ")}`);
    }

    const payload: RrgPayload = {
      sectors: results,
      lastUpdated: new Date().toISOString(),
    };

    if (warnings.length > 0) {
      payload.warnings = warnings;
    }

    await writeJsonFile(responseCacheFile, {
      cachedAt: Date.now(),
      payload,
    });

    return payload;
  } catch (error) {
    if (cachedResponse.payload) {
      return {
        ...cachedResponse.payload,
        warning: error instanceof Error ? error.message : "Unknown RRG proxy error",
        stale: true,
      };
    }

    throw error;
  }
}

async function loadDevConfig(rootDir: string): Promise<DevConfig> {
  const configPath = path.join(rootDir, "public", "api", "rrg-config.php");
  const configText = await readTextIfExists(configPath);

  return {
    apiKey: firstNonEmpty([
      process.env.ALPHA_VANTAGE_API_KEY,
      process.env.ALPHA_VANTAGE_KEY,
      readPhpStringValue(configText, ["alpha_vantage_api_key", "alpha_vantage_key", "ALPHA_VANTAGE_API_KEY", "ALPHA_VANTAGE_KEY"]),
    ]),
    requestDelaySeconds: readPhpNumberValue(configText, ["request_delay_seconds"]) ?? 13,
    responseTtlSeconds: readPhpNumberValue(configText, ["response_ttl_seconds"]) ?? 21600,
    symbolTtlSeconds: readPhpNumberValue(configText, ["symbol_ttl_seconds"]) ?? 21600,
  };
}

async function loadSymbolPrices(
  symbol: string,
  config: DevConfig,
  cacheDir: string,
  remoteFetchState: { count: number }
): Promise<number[]> {
  const cacheFile = path.join(cacheDir, `${symbol.toLowerCase()}.json`);
  const cached = await loadJsonFile<{ symbol: string; prices: number[] }>(cacheFile);

  if (isFreshPayload(cached, config.symbolTtlSeconds) && Array.isArray(cached.payload?.prices)) {
    return cached.payload.prices;
  }

  if (remoteFetchState.count > 0 && config.requestDelaySeconds > 0) {
    await delay(config.requestDelaySeconds * 1000);
  }

  const url =
    `https://www.alphavantage.co/query?function=TIME_SERIES_DAILY&outputsize=compact&symbol=${encodeURIComponent(symbol)}` +
    `&apikey=${encodeURIComponent(config.apiKey)}`;
  const response = await fetch(url, {
    headers: {
      Accept: "application/json",
      "User-Agent": "MarketPulseRRG/1.0",
    },
  });

  remoteFetchState.count += 1;

  if (!response.ok) {
    throw new Error(`HTTP request failed with status ${response.status}.`);
  }

  const payload = (await response.json()) as AlphaVantageResponse;

  if (payload.Note || payload.Information) {
    throw new Error("Alpha Vantage rate limit was reached.");
  }

  const timeSeries = payload["Time Series (Daily)"];
  if (!timeSeries || typeof timeSeries !== "object") {
    throw new Error(`Missing daily time series for ${symbol}.`);
  }

  const prices = Object.entries(timeSeries)
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([, row]) => Number(row["4. close"]))
    .filter((value) => Number.isFinite(value));

  if (prices.length === 0) {
    throw new Error(`No closing prices were returned for ${symbol}.`);
  }

  await writeJsonFile(cacheFile, {
    cachedAt: Date.now(),
    payload: {
      symbol,
      prices,
    },
  });

  return prices;
}

function calculateRrgTrail(sectorPrices: number[], benchmarkPrices: number[], period: number, trailLength: number): SectorPoint[] {
  const length = Math.min(sectorPrices.length, benchmarkPrices.length);
  if (length < period + trailLength + 5) {
    return [];
  }

  const rs: number[] = [];
  for (let index = 0; index < length; index += 1) {
    if (benchmarkPrices[index] === 0) {
      continue;
    }

    rs.push(sectorPrices[index] / benchmarkPrices[index]);
  }

  const rsAverage: number[] = [];
  for (let index = period - 1; index < rs.length; index += 1) {
    const slice = rs.slice(index - period + 1, index + 1);
    rsAverage.push(slice.reduce((sum, value) => sum + value, 0) / period);
  }

  const rsRatio: number[] = [];
  rsAverage.forEach((average, index) => {
    if (average === 0) {
      return;
    }

    const rawIndex = index + period - 1;
    rsRatio.push((rs[rawIndex] / average) * 100);
  });

  const trail: SectorPoint[] = [];
  const startIndex = rsRatio.length - trailLength;

  for (let index = 0; index < trailLength; index += 1) {
    const ratioIndex = startIndex + index;
    if (ratioIndex < 1 || rsRatio[ratioIndex] == null || rsRatio[ratioIndex - 1] == null || rsRatio[ratioIndex - 1] === 0) {
      continue;
    }

    const ratio = rsRatio[ratioIndex];
    const momentum = (ratio / rsRatio[ratioIndex - 1]) * 100;

    trail.push({
      rsRatio: Number(ratio.toFixed(2)),
      rsMomentum: Number(momentum.toFixed(2)),
    });
  }

  return trail;
}

async function readTextIfExists(filePath: string): Promise<string> {
  try {
    return await fs.readFile(filePath, "utf8");
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (message.includes("ENOENT")) {
      return "";
    }

    throw error;
  }
}

function readPhpStringValue(source: string, keys: string[]): string {
  for (const key of keys) {
    const match = source.match(new RegExp(`["']${escapeRegExp(key)}["']\\s*=>\\s*["']([^"']+)["']`));
    if (match?.[1]) {
      return match[1].trim();
    }
  }

  return "";
}

function readPhpNumberValue(source: string, keys: string[]): number | null {
  for (const key of keys) {
    const match = source.match(new RegExp(`["']${escapeRegExp(key)}["']\\s*=>\\s*(\\d+)`));
    if (match?.[1]) {
      return Number(match[1]);
    }
  }

  return null;
}

function firstNonEmpty(values: Array<string | undefined>): string {
  for (const value of values) {
    if (typeof value === "string" && value.trim()) {
      return value.trim();
    }
  }

  return "";
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

async function loadJsonFile<T>(filePath: string): Promise<CachePayload<T>> {
  try {
    const text = await fs.readFile(filePath, "utf8");
    const parsed = JSON.parse(text) as CachePayload<T>;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (message.includes("ENOENT")) {
      return {};
    }

    return {};
  }
}

async function writeJsonFile(filePath: string, payload: unknown): Promise<void> {
  await fs.writeFile(filePath, JSON.stringify(payload, null, 2), "utf8");
}

function isFreshPayload(cached: CachePayload<unknown>, ttlSeconds: number): boolean {
  if (!cached.cachedAt || ttlSeconds <= 0) {
    return false;
  }

  return Date.now() - cached.cachedAt < ttlSeconds * 1000;
}
