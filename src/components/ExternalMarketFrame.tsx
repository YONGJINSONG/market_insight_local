interface ExternalMarketFrameProps {
  title: string;
  source: string;
  url: string;
  height?: number;
  note?: string;
}

const ExternalMarketFrame = ({
  title,
  source,
  url,
  height = 350,
  note,
}: ExternalMarketFrameProps) => {
  return (
    <div className="indicator-card">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h3 className="section-title text-base">{title}</h3>
        <span className="text-xs text-muted-foreground">출처: {source}</span>
      </div>

      <iframe
        src={url}
        title={title}
        loading="lazy"
        className="w-full rounded-md border border-border bg-background"
        style={{ height }}
        referrerPolicy="no-referrer-when-downgrade"
      />

      <div className="mt-2 flex items-center justify-between gap-3 text-xs text-muted-foreground">
        <span>{note ?? "외부 차트가 차단되면 새 창에서 확인해 주세요."}</span>
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="text-primary hover:underline"
        >
          새 창에서 열기
        </a>
      </div>
    </div>
  );
};

export default ExternalMarketFrame;
