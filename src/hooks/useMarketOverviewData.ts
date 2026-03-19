import { useEffect, useState } from "react";

type YahooChartResponse = {
  chart?: {
    error?: { code?: string; description?: string } | null;
    result?: Array<{
      timestamp?: number[];
      meta?: {
        exchangeName?: string;
        regularMarketPrice?: number;
        previousClose?: number;
        chartPreviousClose?: number;
      };
      indicators?: {
        quote?: Array<{
          close?: Array<number | null>;
        }>;
      };
    }>;
  };
};

type Snapshot = {
  current: number;
  previousClose: number | null;
  lastUpdated: string | null;
  sourceName: string;
};

type MarketConfig = {
  symbol: string;
  name: string;
  yahooSymbol: string;
  priceDecimals: number;
  changeDecimals: number;
  pricePrefix?: string;
  fallbackPrice: number;
  fallbackChange: number;
};

export type MarketOverviewCardData = {
  symbol: string;
  name: string;
  price: string;
  change: string;
  changePercent: string;
  up: boolean;
  sourceName: string;
  lastUpdated: string | null;
};

const REFRESH_INTERVAL_MS = 60_000;

const MARKET_CONFIGS: MarketConfig[] = [
  {
    symbol: "SPX",
    name: "S&P 500",
    yahooSymbol: "^GSPC",
    priceDecimals: 2,
    changeDecimals: 2,
    fallbackPrice: 5770.2,
    fallbackChange: 18.78,
  },
  {
    symbol: "NDX",
    name: "NASDAQ 100",
    yahooSymbol: "^NDX",
    priceDecimals: 2,
    changeDecimals: 2,
    fallbackPrice: 20123.45,
    fallbackChange: -45.67,
  },
  {
    symbol: "DJI",
    name: "Dow Jones",
    yahooSymbol: "^DJI",
    priceDecimals: 2,
    changeDecimals: 2,
    fallbackPrice: 43840.91,
    fallbackChange: 222.64,
  },
  {
    symbol: "BTC",
    name: "Bitcoin",
    yahooSymbol: "BTC-USD",
    priceDecimals: 0,
    changeDecimals: 0,
    pricePrefix: "$",
    fallbackPrice: 87420,
    fallbackChange: 1230,
  },
  {
    symbol: "GOLD",
    name: "Gold",
    yahooSymbol: "GC=F",
    priceDecimals: 2,
    changeDecimals: 2,
    pricePrefix: "$",
    fallbackPrice: 2918.5,
    fallbackChange: 12.3,
  },
  {
    symbol: "DXY",
    name: "Dollar Index",
    yahooSymbol: "DX-Y.NYB",
    priceDecimals: 2,
    changeDecimals: 2,
    fallbackPrice: 103.82,
    fallbackChange: -0.45,
  },
];

const VIX_SYMBOL = "^VIX";
const VIX_FALLBACK_VALUE = 25.15;

function formatNumber(value: number, decimals: number) {
  return new Intl.NumberFormat("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}

function formatSignedNumber(value: number, decimals: number) {
  const sign = value >= 0 ? "+" : "-";
  return `${sign}${formatNumber(Math.abs(value), decimals)}`;
}

function formatSignedPercent(value: number) {
  const sign = value >= 0 ? "+" : "-";
  return `${sign}${Math.abs(value).toFixed(2)}%`;
}

function formatPrice(value: number, decimals: number, prefix = "") {
  return `${prefix}${formatNumber(value, decimals)}`;
}

function toFallbackSnapshot(config: MarketConfig): Snapshot {
  return {
    current: config.fallbackPrice,
    previousClose: config.fallbackPrice - config.fallbackChange,
    lastUpdated: null,
    sourceName: "Fallback",
  };
}

function toCardData(config: MarketConfig, snapshot: Snapshot): MarketOverviewCardData {
  const previousClose = snapshot.previousClose ?? snapshot.current;
  const changeValue = snapshot.current - previousClose;
  const changePercent = previousClose === 0 ? 0 : (changeValue / previousClose) * 100;

  return {
    symbol: config.symbol,
    name: config.name,
    price: formatPrice(snapshot.current, config.priceDecimals, config.pricePrefix),
    change: formatSignedNumber(changeValue, config.changeDecimals),
    changePercent: formatSignedPercent(changePercent),
    up: changeValue >= 0,
    sourceName: snapshot.sourceName,
    lastUpdated: snapshot.lastUpdated,
  };
}

async function fetchYahooSnapshot(symbol: string, signal: AbortSignal): Promise<Snapshot> {
  const url = new URL(`/api/yahoo-finance/v8/finance/chart/${encodeURIComponent(symbol)}`, window.location.origin);
  url.searchParams.set("interval", "1d");
  url.searchParams.set("range", "5d");
  url.searchParams.set("includePrePost", "false");
  url.searchParams.set("events", "div,splits");

  const response = await fetch(url.toString(), {
    signal,
    headers: {
      Accept: "application/json",
    },
  });

  if (!response.ok) {
    throw new Error(`Yahoo Finance request failed (${response.status})`);
  }

  const payload = (await response.json()) as YahooChartResponse;
  const result = payload.chart?.result?.[0];
  const apiError = payload.chart?.error;

  if (apiError) {
    throw new Error(apiError.description || apiError.code || "Yahoo Finance returned an error");
  }

  const timestamps = result?.timestamp ?? [];
  const closes = result?.indicators?.quote?.[0]?.close ?? [];
  const validPoints = timestamps
    .map((timestamp, index) => {
      const close = closes[index];

      if (close == null || Number.isNaN(close)) {
        return null;
      }

      return { timestamp, close };
    })
    .filter((point): point is { timestamp: number; close: number } => point !== null);

  const latestPoint = validPoints.at(-1) ?? null;
  const previousPoint = validPoints.at(-2) ?? null;
  const regularMarketPrice = result?.meta?.regularMarketPrice;
  const current =
    regularMarketPrice != null && !Number.isNaN(regularMarketPrice)
      ? regularMarketPrice
      : latestPoint?.close ?? null;

  if (current == null) {
    throw new Error("Yahoo Finance market price is empty");
  }

  return {
    current,
    previousClose: result?.meta?.previousClose ?? result?.meta?.chartPreviousClose ?? previousPoint?.close ?? null,
    lastUpdated: latestPoint ? new Date(latestPoint.timestamp * 1000).toISOString() : null,
    sourceName: result?.meta?.exchangeName ?? "Yahoo Finance",
  };
}

export function useMarketOverviewData() {
  const [cards, setCards] = useState<MarketOverviewCardData[]>(() =>
    MARKET_CONFIGS.map((config) => toCardData(config, toFallbackSnapshot(config))),
  );
  const [vixValue, setVixValue] = useState(VIX_FALLBACK_VALUE);
  const [vixSourceName, setVixSourceName] = useState("Fallback");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    let isFetching = false;

    async function load() {
      if (isFetching) {
        return;
      }

      isFetching = true;

      try {
        const results = await Promise.allSettled([
          ...MARKET_CONFIGS.map((config) => fetchYahooSnapshot(config.yahooSymbol, controller.signal)),
          fetchYahooSnapshot(VIX_SYMBOL, controller.signal),
        ]);

        if (controller.signal.aborted) {
          return;
        }

        setCards(
          MARKET_CONFIGS.map((config, index) => {
            const result = results[index];
            const snapshot = result && result.status === "fulfilled" ? result.value : toFallbackSnapshot(config);

            return toCardData(config, snapshot);
          }),
        );

        const vixResult = results.at(-1);

        if (vixResult?.status === "fulfilled") {
          setVixValue(vixResult.value.current);
          setVixSourceName(vixResult.value.sourceName);
        } else {
          setVixValue(VIX_FALLBACK_VALUE);
          setVixSourceName("Fallback");
        }

        const failures = results.filter((result) => result.status === "rejected").length;
        setError(failures === results.length ? "All market data requests failed" : failures > 0 ? "Some market data requests failed" : null);
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }

        isFetching = false;
      }
    }

    void load();

    const intervalId = window.setInterval(() => {
      void load();
    }, REFRESH_INTERVAL_MS);

    return () => {
      controller.abort();
      window.clearInterval(intervalId);
    };
  }, []);

  return {
    cards,
    vixValue,
    vixSourceName,
    isLoading,
    error,
  };
}
