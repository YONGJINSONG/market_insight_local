import { useEffect, useMemo, useState } from "react";

export type YahooChartRange = "1mo" | "3mo" | "6mo" | "1y";

type YahooChartResponse = {
  chart?: {
    error?: { code?: string; description?: string } | null;
    result?: Array<{
      timestamp?: number[];
      meta?: {
        currency?: string;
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

export type YahooFuturesPoint = {
  date: string;
  close: number;
  label: string;
};

export type YahooFuturesChartData = {
  points: YahooFuturesPoint[];
  currency: string;
  exchangeName: string;
  latestPrice: number | null;
  previousClose: number | null;
  lastUpdated: string | null;
};

const RANGE_INTERVAL_MAP: Record<YahooChartRange, string> = {
  "1mo": "1d",
  "3mo": "1d",
  "6mo": "1d",
  "1y": "1wk",
};

export function useYahooFuturesChart(symbol: string, range: YahooChartRange) {
  const [data, setData] = useState<YahooFuturesChartData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    async function fetchChart() {
      setIsLoading(true);
      setError(null);

      try {
        const url = new URL(`/api/yahoo-finance/v8/finance/chart/${encodeURIComponent(symbol)}`, window.location.origin);
        url.searchParams.set("interval", RANGE_INTERVAL_MAP[range]);
        url.searchParams.set("range", range);
        url.searchParams.set("includePrePost", "false");
        url.searchParams.set("events", "div,splits");

        const response = await fetch(url.toString(), {
          signal: controller.signal,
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

        if (!result?.timestamp?.length || !result.indicators?.quote?.[0]?.close?.length) {
          throw new Error("Yahoo Finance chart data is empty");
        }

        const points = result.timestamp
          .map((timestamp, index) => {
            const close = result.indicators?.quote?.[0]?.close?.[index];

            if (close == null || Number.isNaN(close)) {
              return null;
            }

            const date = new Date(timestamp * 1000);

            return {
              date: date.toISOString(),
              close,
              label: new Intl.DateTimeFormat("ko-KR", {
                month: "short",
                day: "numeric",
              }).format(date),
            } satisfies YahooFuturesPoint;
          })
          .filter((point): point is YahooFuturesPoint => point !== null);

        if (!points.length) {
          throw new Error("Yahoo Finance chart data is empty");
        }

        const latestPoint = points.at(-1) ?? null;

        setData({
          points,
          currency: result.meta?.currency ?? "USD",
          exchangeName: result.meta?.exchangeName ?? "Yahoo Finance",
          latestPrice: result.meta?.regularMarketPrice ?? latestPoint?.close ?? null,
          previousClose: result.meta?.previousClose ?? result.meta?.chartPreviousClose ?? null,
          lastUpdated: latestPoint?.date ?? null,
        });
      } catch (caughtError) {
        if (controller.signal.aborted) {
          return;
        }

        setData(null);
        setError(caughtError instanceof Error ? caughtError.message : "Unknown Yahoo Finance error");
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    void fetchChart();

    return () => controller.abort();
  }, [range, symbol]);

  const change = useMemo(() => {
    if (!data?.latestPrice || !data.previousClose) {
      return null;
    }

    const value = data.latestPrice - data.previousClose;
    const percent = data.previousClose === 0 ? 0 : (value / data.previousClose) * 100;

    return { value, percent };
  }, [data]);

  return {
    data,
    change,
    isLoading,
    isError: Boolean(error),
    error,
  };
}
