import { useQuery } from "@tanstack/react-query";

interface FearGreedData {
  value: number;
  label: string;
}

function classifyFearGreed(value: number): string {
  if (value <= 25) return "Extreme Fear";
  if (value <= 45) return "Fear";
  if (value <= 55) return "Neutral";
  if (value <= 75) return "Greed";
  return "Extreme Greed";
}

export const useFearGreedData = () => {
  return useQuery({
    queryKey: ["cnn-fear-greed-index"],
    queryFn: async (): Promise<FearGreedData> => {
      // CNN Fear & Greed unofficial API (via CORS proxy)
      const response = await fetch(
        "https://corsproxy.io/?" + encodeURIComponent("https://production.dataviz.cnn.io/index/fearandgreed/graphdata")
      );
      if (!response.ok) {
        throw new Error("Failed to fetch CNN Fear & Greed data");
      }
      const data = await response.json();
      const value = Math.round(data.fear_and_greed?.score ?? 50);
      const label = data.fear_and_greed?.rating ?? classifyFearGreed(value);
      return { value, label };
    },
    refetchInterval: 300000,
    staleTime: 240000,
    retry: 2,
  });
};

export const useCryptoFearGreedData = () => {
  return useQuery({
    queryKey: ["crypto-fear-greed"],
    queryFn: async (): Promise<FearGreedData> => {
      const response = await fetch("https://api.alternative.me/fng/?limit=1");
      if (!response.ok) {
        throw new Error("Failed to fetch Crypto Fear & Greed data");
      }
      const data = await response.json();
      const value = parseInt(data.data[0].value);
      const label = data.data[0].value_classification;
      return { value, label };
    },
    refetchInterval: 300000,
    staleTime: 240000,
  });
};
