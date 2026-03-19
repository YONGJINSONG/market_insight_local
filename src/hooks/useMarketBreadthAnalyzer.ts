import { useEffect, useMemo, useState } from "react";

type BreadthHistoryRow = {
  Date: string;
  Breadth_Index_Raw: string;
  Breadth_Index_200MA: string;
  Breadth_Index_8MA: string;
  Breadth_200MA_Trend: string;
  Bearish_Signal: string;
  Is_Peak: string;
  Is_Trough: string;
  Is_Trough_8MA_Below_04: string;
  Breadth_50_Index_Raw: string;
  Breadth_50_Index_50MA: string;
  Breadth_50_Index_8MA: string;
  Breadth_50_MA_Trend: string;
  Bearish_Signal_50: string;
  Is_Peak_50: string;
  Is_Trough_50: string;
};

type SummaryRow = {
  Metric: string;
  Value: string;
};

type BreadthStatus = "Strong" | "Improving" | "Neutral" | "Weak";

export type MarketBreadthData = {
  status: BreadthStatus;
  date: string;
  breadth200: number;
  breadth8: number;
  breadth50: number;
  breadth50Short: number;
  bearishSignal: boolean;
  bearishSignal50: boolean;
  trend200: number;
  trend50: number;
  isPeak: boolean;
  isTrough: boolean;
  isTroughBelow04: boolean;
  isPeak50: boolean;
  isTrough50: boolean;
  averagePeaks200: number | null;
  averageTroughs200: number | null;
  analysisStart: string | null;
  analysisEnd: string | null;
};

const parseCsv = <T extends Record<string, string>>(csv: string) => {
  const [headerLine, ...lines] = csv.trim().split(/\r?\n/);
  const headers = headerLine.split(",");

  return lines
    .filter(Boolean)
    .map((line) => {
      const values = line.split(",");
      return headers.reduce<Record<string, string>>((row, header, index) => {
        row[header] = values[index] ?? "";
        return row;
      }, {}) as T;
    });
};

const parseNumber = (value: string) => {
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : null;
};

const parseBoolean = (value: string) => value.toLowerCase() === "true";

const resolveStatus = (breadth8: number, breadth200: number): BreadthStatus => {
  if (breadth8 >= 0.6 && breadth200 >= 0.6) {
    return "Strong";
  }

  if (breadth8 >= 0.5 || breadth200 >= 0.55) {
    return "Improving";
  }

  if (breadth8 <= 0.4 && breadth200 <= 0.45) {
    return "Weak";
  }

  return "Neutral";
};

export function useMarketBreadthAnalyzer() {
  const [data, setData] = useState<MarketBreadthData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      setIsLoading(true);
      setError(null);

      try {
        const [historyResponse, summaryResponse] = await Promise.all([
          fetch("/api/tradermonty-breadth/market-breadth-analysis/market_breadth_data.csv", {
            signal: controller.signal,
            headers: { Accept: "text/csv, text/plain, */*" },
          }),
          fetch("/api/tradermonty-breadth/market-breadth-analysis/market_breadth_summary.csv", {
            signal: controller.signal,
            headers: { Accept: "text/csv, text/plain, */*" },
          }),
        ]);

        if (!historyResponse.ok) {
          throw new Error(`Breadth history request failed (${historyResponse.status})`);
        }

        if (!summaryResponse.ok) {
          throw new Error(`Breadth summary request failed (${summaryResponse.status})`);
        }

        const historyCsv = await historyResponse.text();
        const summaryCsv = await summaryResponse.text();

        const history = parseCsv<BreadthHistoryRow>(historyCsv);
        const summary = parseCsv<SummaryRow>(summaryCsv);
        const latest = history.at(-1);

        if (!latest) {
          throw new Error("Breadth history is empty");
        }

        const breadth200 = parseNumber(latest.Breadth_Index_200MA);
        const breadth8 = parseNumber(latest.Breadth_Index_8MA);
        const breadth50 = parseNumber(latest.Breadth_50_Index_50MA);
        const breadth50Short = parseNumber(latest.Breadth_50_Index_8MA);

        if (breadth200 == null || breadth8 == null || breadth50 == null || breadth50Short == null) {
          throw new Error("Breadth history contains invalid values");
        }

        const summaryMap = new Map(summary.map((row) => [row.Metric, row.Value]));

        setData({
          status: resolveStatus(breadth8, breadth200),
          date: latest.Date,
          breadth200,
          breadth8,
          breadth50,
          breadth50Short,
          bearishSignal: parseBoolean(latest.Bearish_Signal),
          bearishSignal50: parseBoolean(latest.Bearish_Signal_50),
          trend200: parseNumber(latest.Breadth_200MA_Trend) ?? 0,
          trend50: parseNumber(latest.Breadth_50_MA_Trend) ?? 0,
          isPeak: parseBoolean(latest.Is_Peak),
          isTrough: parseBoolean(latest.Is_Trough),
          isTroughBelow04: parseBoolean(latest.Is_Trough_8MA_Below_04),
          isPeak50: parseBoolean(latest.Is_Peak_50),
          isTrough50: parseBoolean(latest.Is_Trough_50),
          averagePeaks200: parseNumber(summaryMap.get("Average Peaks (200MA)") ?? ""),
          averageTroughs200: parseNumber(summaryMap.get("Average Troughs (8MA < 0.4)") ?? ""),
          analysisStart: summaryMap.get("Analysis Period Start") ?? null,
          analysisEnd: summaryMap.get("Analysis Period End") ?? null,
        });
      } catch (caughtError) {
        if (controller.signal.aborted) {
          return;
        }

        setData(null);
        setError(caughtError instanceof Error ? caughtError.message : "Unknown market breadth error");
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    void load();

    return () => controller.abort();
  }, []);

  const score = useMemo(() => {
    if (!data) {
      return null;
    }

    return Math.round(((data.breadth200 * 0.45) + (data.breadth8 * 0.35) + (data.breadth50Short * 0.2)) * 100);
  }, [data]);

  return {
    data,
    score,
    isLoading,
    isError: Boolean(error),
    error,
  };
}
