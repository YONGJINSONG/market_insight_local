import { useEffect, useMemo, useState } from "react";

type YahooChartResponse = {
  chart?: {
    error?: { code?: string; description?: string } | null;
    result?: Array<{
      timestamp?: number[];
      indicators?: {
        quote?: Array<{
          close?: Array<number | null>;
        }>;
      };
    }>;
  };
};

type SeriesPoint = {
  date: string;
  close: number;
};

type IndicatorStatus = "bullish" | "bearish" | "neutral";
type MacroRegime = "Concentration" | "Broadening" | "Contraction" | "Inflationary" | "Transitional";

export type MacroIndicator = {
  key: string;
  label: string;
  status: IndicatorStatus;
  metric: string;
  detail: string;
};

export type MacroRegimeData = {
  regime: MacroRegime;
  confidence: number;
  description: string;
  updatedAt: string | null;
  indicators: MacroIndicator[];
};

const LOOKBACK_DAYS = 20;
const FRED_RETRY_STATUSES = new Set([429, 500, 502, 503, 504]);

const REGIME_COPY: Record<MacroRegime, string> = {
  Concentration: "Megacaps lead while breadth lags. Risk appetite is selective rather than broad.",
  Broadening: "Breadth, beta, credit, and cyclicals are improving together. Risk-on participation is widening.",
  Contraction: "Defensive leadership and weaker credit point to slowing growth or tightening financial conditions.",
  Inflationary: "Curve steepening with duration pressure suggests reflation or inflation-sensitive leadership.",
  Transitional: "Signals are mixed. Leadership is rotating, but the macro backdrop is not yet decisive.",
};

const formatPercent = (value: number) => `${value >= 0 ? "+" : ""}${value.toFixed(2)}%`;
const formatNumber = (value: number) => value.toFixed(2);

const wait = (ms: number) => new Promise((resolve) => window.setTimeout(resolve, ms));

async function fetchYahooSeries(symbol: string, signal: AbortSignal) {
  const url = new URL(`/api/yahoo-finance/v8/finance/chart/${encodeURIComponent(symbol)}`, window.location.origin);
  url.searchParams.set("interval", "1d");
  url.searchParams.set("range", "3mo");
  url.searchParams.set("includePrePost", "false");
  url.searchParams.set("events", "div,splits");

  const response = await fetch(url.toString(), {
    signal,
    headers: { Accept: "application/json" },
  });

  if (!response.ok) {
    throw new Error(`Yahoo Finance request failed for ${symbol} (${response.status})`);
  }

  const payload = (await response.json()) as YahooChartResponse;
  const result = payload.chart?.result?.[0];
  const apiError = payload.chart?.error;

  if (apiError) {
    throw new Error(apiError.description || apiError.code || `Yahoo Finance returned an error for ${symbol}`);
  }

  const timestamps = result?.timestamp ?? [];
  const closes = result?.indicators?.quote?.[0]?.close ?? [];

  return timestamps
    .map((timestamp, index) => {
      const close = closes[index];

      if (close == null || Number.isNaN(close)) {
        return null;
      }

      return {
        date: new Date(timestamp * 1000).toISOString().slice(0, 10),
        close,
      } satisfies SeriesPoint;
    })
    .filter((point): point is SeriesPoint => point !== null);
}

async function fetchFREDSeries(seriesId: string, signal: AbortSignal) {
  const url = new URL("/api/fred-graph/graph/fredgraph.csv", window.location.origin);
  url.searchParams.set("id", seriesId);
  url.searchParams.set("cosd", new Date(Date.now() - 365 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10));

  let lastStatus: number | null = null;
  let response: Response | null = null;

  for (let attempt = 0; attempt < 3; attempt += 1) {
    response = await fetch(url.toString(), {
      signal,
      headers: { Accept: "text/csv, text/plain, */*" },
    });

    if (response.ok) {
      break;
    }

    lastStatus = response.status;

    if (!FRED_RETRY_STATUSES.has(response.status) || attempt === 2) {
      break;
    }

    await wait(400 * (attempt + 1));
  }

  if (!response?.ok) {
    throw new Error(`FRED request failed for ${seriesId} (${lastStatus ?? "unknown"})`);
  }

  const csv = await response.text();
  const lines = csv.trim().split(/\r?\n/).slice(1);

  return lines
    .map((line) => {
      const [date, value] = line.split(",");
      const close = Number(value);

      if (!date || !Number.isFinite(close)) {
        return null;
      }

      return { date, close } satisfies SeriesPoint;
    })
    .filter((point): point is SeriesPoint => point !== null);
}

function buildRatioSeries(numerator: SeriesPoint[], denominator: SeriesPoint[]) {
  const denominatorMap = new Map(denominator.map((point) => [point.date, point.close]));

  return numerator
    .map((point) => {
      const baseValue = denominatorMap.get(point.date);

      if (!baseValue || baseValue === 0) {
        return null;
      }

      return {
        date: point.date,
        close: point.close / baseValue,
      } satisfies SeriesPoint;
    })
    .filter((point): point is SeriesPoint => point !== null);
}

function buildSpreadSeries(longSeries: SeriesPoint[], shortSeries: SeriesPoint[]) {
  const shortMap = new Map(shortSeries.map((point) => [point.date, point.close]));

  return longSeries
    .map((point) => {
      const shortValue = shortMap.get(point.date);

      if (shortValue == null) {
        return null;
      }

      return {
        date: point.date,
        close: point.close - shortValue,
      } satisfies SeriesPoint;
    })
    .filter((point): point is SeriesPoint => point !== null);
}

function getMomentum(series: SeriesPoint[], lookback = LOOKBACK_DAYS) {
  if (series.length <= lookback) {
    return null;
  }

  const latest = series.at(-1);
  const previous = series.at(-(lookback + 1));

  if (!latest || !previous || previous.close === 0) {
    return null;
  }

  return ((latest.close / previous.close) - 1) * 100;
}

function getStatus(momentum: number | null, threshold = 0.5): IndicatorStatus {
  if (momentum == null) {
    return "neutral";
  }

  if (momentum > threshold) {
    return "bullish";
  }

  if (momentum < -threshold) {
    return "bearish";
  }

  return "neutral";
}

function getMostRecentDate(seriesList: SeriesPoint[][]) {
  return seriesList
    .flat()
    .map((point) => point.date)
    .sort()
    .at(-1) ?? null;
}

function computeRegime(indicators: MacroIndicator[]) {
  const byKey = Object.fromEntries(indicators.map((indicator) => [indicator.key, indicator.status])) as Record<string, IndicatorStatus>;

  const isBullish = (key: string) => byKey[key] === "bullish";
  const isBearish = (key: string) => byKey[key] === "bearish";

  if (["breadth", "credit", "beta", "consumer"].filter(isBullish).length >= 3) {
    return { regime: "Broadening" as const, confidence: 82 };
  }

  if (["breadth", "credit", "beta", "consumer"].filter(isBearish).length >= 3) {
    return { regime: "Contraction" as const, confidence: 80 };
  }

  if (isBearish("breadth") && isBullish("duration") && (isBullish("consumer") || isBullish("credit"))) {
    return { regime: "Concentration" as const, confidence: 74 };
  }

  if (isBullish("curve") && isBearish("duration")) {
    return { regime: "Inflationary" as const, confidence: 70 };
  }

  return { regime: "Transitional" as const, confidence: 58 };
}

export function useMacroRegimeDetector() {
  const [data, setData] = useState<MacroRegimeData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      setIsLoading(true);
      setError(null);

      try {
        const results = await Promise.allSettled([
          fetchYahooSeries("SPY", controller.signal),
          fetchYahooSeries("RSP", controller.signal),
          fetchYahooSeries("IWM", controller.signal),
          fetchYahooSeries("HYG", controller.signal),
          fetchYahooSeries("LQD", controller.signal),
          fetchYahooSeries("TLT", controller.signal),
          fetchYahooSeries("XLY", controller.signal),
          fetchYahooSeries("XLP", controller.signal),
          fetchFREDSeries("DGS10", controller.signal),
          fetchFREDSeries("DGS2", controller.signal),
        ]);

        const [
          spyResult,
          rspResult,
          iwmResult,
          hygResult,
          lqdResult,
          tltResult,
          xlyResult,
          xlpResult,
          dgs10Result,
          dgs2Result,
        ] = results;

        const spy = spyResult.status === "fulfilled" ? spyResult.value : [];
        const rsp = rspResult.status === "fulfilled" ? rspResult.value : [];
        const iwm = iwmResult.status === "fulfilled" ? iwmResult.value : [];
        const hyg = hygResult.status === "fulfilled" ? hygResult.value : [];
        const lqd = lqdResult.status === "fulfilled" ? lqdResult.value : [];
        const tlt = tltResult.status === "fulfilled" ? tltResult.value : [];
        const xly = xlyResult.status === "fulfilled" ? xlyResult.value : [];
        const xlp = xlpResult.status === "fulfilled" ? xlpResult.value : [];
        const dgs10 = dgs10Result.status === "fulfilled" ? dgs10Result.value : [];
        const dgs2 = dgs2Result.status === "fulfilled" ? dgs2Result.value : [];

        if ([spy, rsp, iwm, hyg, lqd, tlt, xly, xlp].every((series) => series.length === 0)) {
          throw new Error("Core market series could not be loaded");
        }

        const breadthSeries = buildRatioSeries(rsp, spy);
        const creditSeries = buildRatioSeries(hyg, lqd);
        const betaSeries = buildRatioSeries(iwm, spy);
        const durationSeries = buildRatioSeries(spy, tlt);
        const consumerSeries = buildRatioSeries(xly, xlp);
        const curveSeries = buildSpreadSeries(dgs10, dgs2);

        const breadthMomentum = getMomentum(breadthSeries);
        const creditMomentum = getMomentum(creditSeries);
        const betaMomentum = getMomentum(betaSeries);
        const durationMomentum = getMomentum(durationSeries);
        const consumerMomentum = getMomentum(consumerSeries);
        const curveMomentum = getMomentum(curveSeries, 10);
        const curveLatest = curveSeries.at(-1)?.close ?? null;
        const curveAvailable = dgs10.length > 0 && dgs2.length > 0 && curveSeries.length > 0;

        const indicators: MacroIndicator[] = [
          {
            key: "breadth",
            label: "RSP / SPY",
            status: getStatus(breadthMomentum),
            metric: breadthMomentum == null ? "--" : formatPercent(breadthMomentum),
            detail: "Equal weight breadth",
          },
          {
            key: "curve",
            label: "10Y - 2Y",
            status: getStatus(curveMomentum, 2),
            metric: curveLatest == null ? "--" : `${formatNumber(curveLatest)}%`,
            detail: !curveAvailable
              ? "Yield curve unavailable"
              : curveMomentum == null
                ? "Yield curve"
                : `${formatPercent(curveMomentum)} / 2wk`,
          },
          {
            key: "credit",
            label: "HYG / LQD",
            status: getStatus(creditMomentum),
            metric: creditMomentum == null ? "--" : formatPercent(creditMomentum),
            detail: "Credit appetite",
          },
          {
            key: "beta",
            label: "IWM / SPY",
            status: getStatus(betaMomentum),
            metric: betaMomentum == null ? "--" : formatPercent(betaMomentum),
            detail: "Small caps vs large caps",
          },
          {
            key: "duration",
            label: "SPY / TLT",
            status: getStatus(durationMomentum),
            metric: durationMomentum == null ? "--" : formatPercent(durationMomentum),
            detail: "Risk assets vs duration",
          },
          {
            key: "consumer",
            label: "XLY / XLP",
            status: getStatus(consumerMomentum),
            metric: consumerMomentum == null ? "--" : formatPercent(consumerMomentum),
            detail: "Cyclicals vs defensives",
          },
        ];

        const { regime, confidence } = computeRegime(indicators);

        setData({
          regime,
          confidence,
          description: REGIME_COPY[regime],
          updatedAt: getMostRecentDate([spy, dgs10, dgs2]),
          indicators,
        });
      } catch (caughtError) {
        if (controller.signal.aborted) {
          return;
        }

        setData(null);
        setError(caughtError instanceof Error ? caughtError.message : "Unknown macro regime detector error");
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    void load();

    return () => controller.abort();
  }, []);

  const summary = useMemo(() => {
    if (!data) {
      return null;
    }

    return {
      bullish: data.indicators.filter((indicator) => indicator.status === "bullish").length,
      bearish: data.indicators.filter((indicator) => indicator.status === "bearish").length,
      neutral: data.indicators.filter((indicator) => indicator.status === "neutral").length,
    };
  }, [data]);

  return {
    data,
    summary,
    isLoading,
    isError: Boolean(error),
    error,
  };
}
