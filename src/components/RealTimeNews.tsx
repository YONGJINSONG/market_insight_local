import { useRealNewsData } from "@/hooks/useRealNewsData.ts";

const RealTimeNews = () => {
  const { items, fallbackMessage, isLoading } = useRealNewsData();
  const tickerItems = items.slice(0, 15);
  const displayItems =
    tickerItems.length > 0
      ? tickerItems
      : [
          {
            source: "System",
            title: fallbackMessage ?? "표시할 뉴스가 없습니다.",
            link: undefined,
          },
        ];

  return (
    <section className="border-b border-border bg-background/95">
      <div className="mx-auto max-w-[1600px] px-4 py-2.5">
        <div className="flex items-center gap-3 overflow-hidden rounded-lg border border-border bg-card px-4 py-3">
          <div className="flex shrink-0 items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-primary" />
            <span className="text-sm font-semibold text-foreground">실시간 뉴스</span>
          </div>

          {fallbackMessage ? (
            <span className="hidden shrink-0 rounded-full border border-amber-400/30 bg-amber-500/10 px-2 py-0.5 text-[11px] text-amber-300 lg:inline-flex">
              Fallback
            </span>
          ) : (
            <span className="hidden shrink-0 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-2 py-0.5 text-[11px] text-emerald-300 lg:inline-flex">
              Live
            </span>
          )}

          {isLoading ? (
            <div className="min-w-0 flex-1 overflow-hidden">
              <div className="truncate text-sm text-muted-foreground">뉴스 데이터 불러오는 중...</div>
            </div>
          ) : (
            <div className="min-w-0 flex-1 overflow-hidden">
              <div className="news-marquee">
                {[...displayItems, ...displayItems].map((item, index) => {
                  const title = item.title;

                  if (item.link) {
                    return (
                      <a
                        key={`${item.source}-${index}-${title}`}
                        href={item.link}
                        target="_blank"
                        rel="noreferrer"
                        className="news-marquee-item text-sm text-foreground/90 transition-colors hover:text-primary"
                      >
                        <span className="shrink-0">{title}</span>
                        <span className="text-primary/60">•</span>
                      </a>
                    );
                  }

                  return (
                    <span
                      key={`${item.source}-${index}-${title}`}
                      className="news-marquee-item text-sm text-foreground/90"
                    >
                      <span className="shrink-0">{title}</span>
                      <span className="text-primary/60">•</span>
                    </span>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

export default RealTimeNews;
