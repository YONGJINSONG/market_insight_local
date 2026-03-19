import { useQuery } from "@tanstack/react-query";

interface MarketScreenerHeatmapResponseItem {
  id?: string;
  name: string;
  parent?: string;
  mnemo?: string;
  value: number;
  colorValue: number;
  link?: string;
}

export interface MarketScreenerHeatmapStock {
  name: string;
  mnemo: string;
  value: number;
  colorValue: number;
  link?: string;
}

export interface MarketScreenerHeatmapSector {
  id: string;
  name: string;
  value: number;
  colorValue: number;
  share: number;
  topStocks: MarketScreenerHeatmapStock[];
}

export interface MarketScreenerHeatmapMarketConfig {
  queryKey: string;
  codezb: string;
  sourceUrl: string;
}

const buildProxyUrls = (targetUrl: string) => {
  const encoded = encodeURIComponent(targetUrl);

  return [
    `https://api.allorigins.win/raw?url=${encoded}`,
    `https://api.allorigins.win/get?url=${encoded}`,
  ];
};

const parseProxyResponse = async (response: Response) => {
  const payload = await response.json();

  if (Array.isArray(payload?.data)) {
    return payload;
  }

  if (typeof payload?.contents === "string") {
    return JSON.parse(payload.contents);
  }

  throw new Error("Invalid MarketScreener proxy response");
};

const fetchMarketScreenerHeatmap = async (market: MarketScreenerHeatmapMarketConfig): Promise<MarketScreenerHeatmapResponseItem[]> => {
  let lastError: Error | null = null;
  const targetUrl = `https://www.marketscreener.com/async/graph/heatmap/components-perf?codezb=${market.codezb}&grouping=sbS&varia=F271&weight=capi`;

  for (const proxyUrl of buildProxyUrls(targetUrl)) {
    try {
      const response = await fetch(proxyUrl);
      if (!response.ok) {
        throw new Error(`Proxy request failed with ${response.status}`);
      }

      const payload = await parseProxyResponse(response);
      if (!Array.isArray(payload?.data)) {
        throw new Error("Heatmap data is missing");
      }

      const items = payload.data as MarketScreenerHeatmapResponseItem[];
      if (items.length === 0) {
        throw new Error("MarketScreener returned no heatmap data for this index");
      }

      return items;
    } catch (error) {
      lastError = error instanceof Error ? error : new Error("Failed to fetch MarketScreener heatmap");
    }
  }

  throw lastError ?? new Error("Failed to fetch MarketScreener heatmap");
};

const transformHeatmapData = (items: MarketScreenerHeatmapResponseItem[]): MarketScreenerHeatmapSector[] => {
  const sectors = items.filter((item) => item.id);
  const stocks = items.filter((item) => !item.id && item.parent);
  const stockMap = new Map<string, MarketScreenerHeatmapStock[]>();
  const total = sectors.reduce((sum, sector) => sum + sector.value, 0);

  for (const stock of stocks) {
    const parentId = stock.parent!;
    const current = stockMap.get(parentId) ?? [];

    current.push({
      name: stock.name,
      mnemo: stock.mnemo ?? "",
      value: stock.value,
      colorValue: stock.colorValue,
      link: stock.link,
    });

    stockMap.set(parentId, current);
  }

  return sectors
    .map((sector) => ({
      id: sector.id!,
      name: sector.name,
      value: sector.value,
      colorValue: sector.colorValue,
      share: total > 0 ? (sector.value / total) * 100 : 0,
      topStocks: (stockMap.get(sector.id!) ?? [])
        .sort((left, right) => right.value - left.value)
        .slice(0, 3),
    }))
    .sort((left, right) => right.value - left.value);
};

export const useMarketScreenerHeatmap = (market: MarketScreenerHeatmapMarketConfig) => {
  return useQuery({
    queryKey: ["marketscreener-heatmap", market.queryKey],
    queryFn: async () => transformHeatmapData(await fetchMarketScreenerHeatmap(market)),
    staleTime: 1000 * 60 * 10,
    refetchInterval: 1000 * 60 * 15,
    retry: 1,
  });
};
