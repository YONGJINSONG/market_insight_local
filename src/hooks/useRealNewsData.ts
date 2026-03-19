import { useEffect, useState } from "react";

type NewsItem = {
  source: string;
  title: string;
  dateLabel: string;
  link?: string;
};

type NewsResult = {
  items: NewsItem[];
  fallbackMessage?: string | null;
};

const MAX_ITEMS = 15;
const REFRESH_INTERVAL_MS = 15 * 60 * 1000;
const BLOCKED_REUTERS_TITLES = new Set([
  "Browse Business",
  "Browse Markets",
  "Browse Sustainability",
  "Investigations",
  "Wider Image",
  "Media Center",
  "Sponsored Content",
  "Asian Markets",
  "European Markets",
  "Breakingviews",
  "World",
  "Business",
  "Markets",
]);

const formatDateLabel = (date: Date) =>
  date.toLocaleDateString("ko-KR", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

const dedupeNews = (items: NewsItem[]) => {
  const seen = new Set<string>();

  return items.filter((item) => {
    const key = `${item.source}:${item.title}`;

    if (seen.has(key)) {
      return false;
    }

    seen.add(key);
    return true;
  });
};

const isLikelyHeadline = (title: string) => {
  const normalized = title.replace(/\s+/g, " ").trim();
  const lower = normalized.toLowerCase();

  if (!normalized || normalized.length <= 20 || normalized.length >= 220) {
    return false;
  }

  if (BLOCKED_REUTERS_TITLES.has(normalized)) {
    return false;
  }

  if (lower.startsWith("browse ") || lower.includes("sponsored content")) {
    return false;
  }

  return /\s/.test(normalized);
};

const buildFallbackNews = () => {
  const today = new Date();
  const dateLabel = formatDateLabel(today);

  const generatedTitles = [
    "미국 주식시장은 금리 경로와 경제지표 해석에 따라 업종별 차별화가 이어질 가능성",
    "달러와 국채 금리 움직임이 글로벌 위험자산 선호 심리에 핵심 변수로 작용",
    "원자재와 변동성 지표가 거시 국면 변화 가능성을 시사하는지 시장이 주시",
    "대형주 주도 장세와 시장 폭 확대 여부가 단기 섹터 로테이션의 핵심 포인트",
    "크레딧 스프레드와 경기민감주 흐름이 향후 리스크 온오프 판단 지표로 부상",
  ];

  return generatedTitles.map((title, index) => ({
    source: "Generated",
    title,
    dateLabel,
    link: undefined,
    key: `${dateLabel}-${index}`,
  }));
};

const parseReutersHtml = (html: string) => {
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, "text/html");
  const selectors = [
    'h3[data-testid="MediaCardHeadline"]',
    'h2[data-testid="MediaCardHeadline"]',
    "h3 a",
    "h2 a",
    ".media-story-card__headline",
    ".story-card__headline",
    '[data-testid="MediaCardHeadline"]',
    ".story-card__headline a",
    ".media-story-card__headline a",
  ];

  const items: NewsItem[] = [];
  const dateLabel = formatDateLabel(new Date());

  selectors.forEach((selector) => {
    doc.querySelectorAll(selector).forEach((element) => {
      const title = element.textContent?.trim();
      const href = element instanceof HTMLAnchorElement ? element.href : element.closest("a")?.href;

      if (!title || !isLikelyHeadline(title)) {
        return;
      }

      items.push({
        source: "Reuters",
        title,
        dateLabel,
        link: href,
      });
    });
  });

  return dedupeNews(items).slice(0, MAX_ITEMS);
};

const parseRss = (xml: string, source: string) => {
  const parser = new DOMParser();
  const doc = parser.parseFromString(xml, "application/xml");
  const items = Array.from(doc.querySelectorAll("item"));

  return items.slice(0, MAX_ITEMS).flatMap((item) => {
    const title = item.querySelector("title")?.textContent?.trim();
    const pubDate = item.querySelector("pubDate")?.textContent?.trim();
    const link = item.querySelector("link")?.textContent?.trim() ?? undefined;

    if (!title || !isLikelyHeadline(title)) {
      return [];
    }

    let dateLabel = formatDateLabel(new Date());

    if (pubDate) {
      const parsedDate = new Date(pubDate);

      if (!Number.isNaN(parsedDate.getTime())) {
        dateLabel = formatDateLabel(parsedDate);
      }
    }

    return [
      {
        source,
        title,
        dateLabel,
        link,
      } satisfies NewsItem,
    ];
  });
};

async function fetchRealNewsData(signal: AbortSignal): Promise<NewsResult> {
  const newsApis = [
    {
      source: "BBC Business",
      url: "/api/bbc-business-rss",
      parser: (text: string) => parseRss(text, "BBC"),
    },
    {
      source: "Financial Times",
      url: "/api/ft-home-rss",
      parser: (text: string) => parseRss(text, "FT"),
    },
    {
      source: "Reuters",
      url: "/api/reuters-markets",
      parser: parseReutersHtml,
    },
  ];

  for (const api of newsApis) {
    try {
      const response = await fetch(api.url, {
        signal,
      });

      if (!response.ok) {
        continue;
      }

      const text = await response.text();
      const items = api.parser(text);

      if (items.length > 0) {
        return { items };
      }
    } catch {
      continue;
    }
  }

  return {
    items: buildFallbackNews().map(({ key: _key, ...item }) => item),
    fallbackMessage: "뉴스 API 실패로 생성된 뉴스 사용 중",
  };
}

export function useRealNewsData() {
  const [items, setItems] = useState<NewsItem[]>([]);
  const [fallbackMessage, setFallbackMessage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    const load = async () => {
      const controller = new AbortController();

      try {
        const result = await fetchRealNewsData(controller.signal);

        if (!mounted) {
          return;
        }

        setItems(result.items);
        setFallbackMessage(result.fallbackMessage ?? null);
      } finally {
        if (mounted) {
          setIsLoading(false);
        }
      }

      return () => controller.abort();
    };

    void load();

    const interval = window.setInterval(() => {
      void load();
    }, REFRESH_INTERVAL_MS);

    return () => {
      mounted = false;
      window.clearInterval(interval);
    };
  }, []);

  return {
    items,
    fallbackMessage,
    isLoading,
  };
}
