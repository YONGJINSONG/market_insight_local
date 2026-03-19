import { useEffect, useMemo, useState } from "react";

export type KrxVkospiRange = "1mo" | "3mo" | "6mo" | "1y";

type KrxVkospiApiPoint = {
  trd_dd?: string;
  clsprc_idx?: string;
  cmpprevdd_idx?: string;
  fluc_rt?: string;
  opnprc_idx?: string;
  hgprc_idx?: string;
  lwprc_idx?: string;
  fluc_tp_cd?: string;
};

type KrxVkospiResponse = {
  output?: KrxVkospiApiPoint[];
  sourceUrl?: string;
};

export type KrxVkospiPoint = {
  date: string;
  label: string;
  close: number;
  open: number | null;
  high: number | null;
  low: number | null;
  change: number | null;
  changePercent: number | null;
  direction: string | null;
};

export type KrxVkospiChartData = {
  points: KrxVkospiPoint[];
  latestPrice: number | null;
  previousClose: number | null;
  lastUpdated: string | null;
  sourceUrl: string;
};

const KRX_SOURCE_URL =
  "https://eindex.krx.co.kr/contents/GLB/05/0502/0502030101/GLB0502030101T2.jsp?upmidCd=0202&idxCd=1300&idxId=O2901P";

const parseNumber = (value?: string) => {
  if (!value) {
    return null;
  }

  const numeric = Number(value.replaceAll(",", ""));
  return Number.isFinite(numeric) ? numeric : null;
};

const normalizeDate = (value?: string) => {
  if (!value) {
    return null;
  }

  const normalized = value.replaceAll("/", "-");
  const date = new Date(`${normalized}T00:00:00+09:00`);

  return Number.isNaN(date.getTime()) ? null : date;
};

export function useKrxVkospiChart(range: KrxVkospiRange) {
  const [data, setData] = useState<KrxVkospiChartData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    async function fetchChart() {
      setIsLoading(true);
      setError(null);

      try {
        const url = new URL("/api/krx-vkospi", window.location.origin);
        url.searchParams.set("range", range);

        const response = await fetch(url.toString(), {
          signal: controller.signal,
          headers: {
            Accept: "application/json",
          },
        });

        const payload = (await response.json()) as KrxVkospiResponse & { error?: string };

        if (!response.ok) {
          throw new Error(payload.error || `KRX VKOSPI request failed (${response.status})`);
        }

        if (!Array.isArray(payload.output)) {
          throw new Error("KRX VKOSPI chart data is empty");
        }

        const points = payload.output
          .map((item) => {
            const date = normalizeDate(item.trd_dd);
            const close = parseNumber(item.clsprc_idx);

            if (!date || close == null) {
              return null;
            }

            return {
              date: date.toISOString(),
              label: new Intl.DateTimeFormat("ko-KR", {
                month: "short",
                day: "numeric",
              }).format(date),
              close,
              open: parseNumber(item.opnprc_idx),
              high: parseNumber(item.hgprc_idx),
              low: parseNumber(item.lwprc_idx),
              change: parseNumber(item.cmpprevdd_idx),
              changePercent: parseNumber(item.fluc_rt),
              direction: item.fluc_tp_cd ?? null,
            } satisfies KrxVkospiPoint;
          })
          .filter((point): point is KrxVkospiPoint => point !== null);

        if (!points.length) {
          throw new Error("KRX VKOSPI chart data is empty");
        }

        const latestPoint = points.at(-1) ?? null;
        const latestChange = latestPoint?.change ?? null;

        setData({
          points,
          latestPrice: latestPoint?.close ?? null,
          previousClose:
            latestPoint?.close != null && latestChange != null ? latestPoint.close - latestChange : null,
          lastUpdated: latestPoint?.date ?? null,
          sourceUrl: payload.sourceUrl ?? KRX_SOURCE_URL,
        });
      } catch (caughtError) {
        if (controller.signal.aborted) {
          return;
        }

        setData(null);
        setError(caughtError instanceof Error ? caughtError.message : "Unknown KRX VKOSPI error");
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    void fetchChart();

    return () => controller.abort();
  }, [range]);

  const change = useMemo(() => {
    const latestPoint = data?.points.at(-1);

    if (!latestPoint || latestPoint.change == null || latestPoint.changePercent == null) {
      return null;
    }

    return {
      value: latestPoint.change,
      percent: latestPoint.changePercent,
    };
  }, [data]);

  return {
    data,
    change,
    isLoading,
    isError: Boolean(error),
    error,
  };
}
