import { useEffect, useState } from "react";
import { io } from "socket.io-client";

interface HankyungHeatmapStockResponse {
  shcode: string;
  name: string;
  value: string | number;
  chgrate: string | number;
  date?: string;
  close?: string;
  volume?: string;
  fill?: string;
  type?: string;
}

interface HankyungHeatmapSectorResponse {
  name: string;
  type?: string;
  children?: HankyungHeatmapStockResponse[];
}

interface HankyungHeatmapRootResponse {
  name: string;
  children?: HankyungHeatmapSectorResponse[];
}

interface HankyungHeatmapSocketResponse {
  "1day"?: HankyungHeatmapRootResponse;
}

export interface HankyungHeatmapStock {
  name: string;
  mnemo: string;
  value: number;
  colorValue: number;
  fill: string;
  close?: string;
  volume?: string;
  date?: string;
}

export interface HankyungHeatmapSector {
  id: string;
  name: string;
  value: number;
  colorValue: number;
  share: number;
  children: HankyungHeatmapStock[];
  topStocks: HankyungHeatmapStock[];
}

export interface HankyungHeatmapMarketConfig {
  queryKey: string;
  symbol: "KOSPI" | "KOSDAQ";
  sourceUrl: string;
}

export interface HankyungHeatmapData {
  sectors: HankyungHeatmapSector[];
  snapshotDate: string | null;
  changePeriodLabel: "1D";
}

const SOCKET_URL = "https://markets-ws.hankyung.com";

const toNumber = (value: string | number | undefined) => {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : 0;
  }

  if (!value) {
    return 0;
  }

  const normalized = Number(value);
  return Number.isFinite(normalized) ? normalized : 0;
};

const transformHeatmapData = (payload: HankyungHeatmapRootResponse): HankyungHeatmapData => {
  const sectors = payload.children ?? [];
  let snapshotDate: string | null = null;

  const normalized = sectors
    .map((sector) => {
      const stocks = sector.children ?? [];
      const latestSectorDate = stocks
        .map((stock) => stock.date ?? "")
        .filter(Boolean)
        .sort()
        .at(-1);

      if (latestSectorDate && (!snapshotDate || latestSectorDate > snapshotDate)) {
        snapshotDate = latestSectorDate;
      }

      const normalizedStocks = stocks
        .map((stock) => ({
          name: stock.name,
          mnemo: stock.shcode,
          value: toNumber(stock.value),
          colorValue: toNumber(stock.chgrate),
          fill: stock.fill ?? (toNumber(stock.chgrate) >= 0 ? "#8a414e" : "#4b87ff"),
          close: stock.close,
          volume: stock.volume,
          date: stock.date,
        }))
        .sort((left, right) => right.value - left.value);

      const sectorValue = normalizedStocks.reduce((sum, stock) => sum + stock.value, 0);
      const weightedChange = sectorValue
        ? normalizedStocks.reduce((sum, stock) => sum + stock.value * stock.colorValue, 0) / sectorValue
        : 0;

      return {
        id: sector.name,
        name: sector.name,
        value: sectorValue,
        colorValue: weightedChange,
        share: 0,
        children: normalizedStocks,
        topStocks: normalizedStocks.slice(0, 3),
      };
    })
    .filter((sector) => sector.value > 0)
    .sort((left, right) => right.value - left.value);

  const totalValue = normalized.reduce((sum, sector) => sum + sector.value, 0);

  return {
    sectors: normalized.map((sector) => ({
      ...sector,
      share: totalValue > 0 ? (sector.value / totalValue) * 100 : 0,
    })),
    snapshotDate,
    changePeriodLabel: "1D",
  };
};

export const useHankyungHeatmap = (market: HankyungHeatmapMarketConfig) => {
  const [data, setData] = useState<HankyungHeatmapData | undefined>();
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    const eventName = market.symbol === "KOSPI" ? "marketmap-kospi" : "marketmap-kosdaq";
    const socket = io(SOCKET_URL, {
      transports: ["websocket", "polling"],
      timeout: 10000,
      reconnection: true,
      reconnectionAttempts: 2,
    });

    setIsLoading(true);
    setError(null);

    const handlePayload = (payload: HankyungHeatmapSocketResponse) => {
      if (!payload?.["1day"]) {
        setError(new Error(`Hankyung ${market.symbol} socket payload was empty`));
        setIsLoading(false);
        return;
      }

      setData(transformHeatmapData(payload["1day"]));
      setIsLoading(false);
    };

    const handleConnect = () => {
      socket.emit(eventName);
    };

    const handleError = (nextError: Error) => {
      setError(nextError);
      setIsLoading(false);
    };

    socket.on("connect", handleConnect);
    socket.on(eventName, handlePayload);
    socket.on("connect_error", handleError);
    socket.on("error", handleError);

    return () => {
      socket.off("connect", handleConnect);
      socket.off(eventName, handlePayload);
      socket.off("connect_error", handleError);
      socket.off("error", handleError);
      socket.disconnect();
    };
  }, [market.queryKey, market.symbol]);

  return {
    data,
    isLoading,
    isError: error !== null,
    error,
  };
};
