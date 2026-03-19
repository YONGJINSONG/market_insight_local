interface FearGreedGaugeProps {
  value: number;
  label: string;
  title: string;
  source: string;
}

const getColor = (value: number) => {
  if (value <= 25) return { color: "hsl(0, 72%, 55%)", label: "극도 공포" };
  if (value <= 45) return { color: "hsl(20, 80%, 55%)", label: "공포" };
  if (value <= 55) return { color: "hsl(38, 92%, 55%)", label: "중립" };
  if (value <= 75) return { color: "hsl(80, 60%, 50%)", label: "탐욕" };
  return { color: "hsl(142, 72%, 50%)", label: "극도 탐욕" };
};

const FearGreedGauge = ({ value, label, title, source }: FearGreedGaugeProps) => {
  const { color, label: statusLabel } = getColor(value);
  const rotation = -90 + (value / 100) * 180;

  return (
    <div className="indicator-card flex flex-col items-center gap-3">
      <div className="flex items-center justify-between w-full">
        <h3 className="section-title text-base">{title}</h3>
        <span className="text-xs text-muted-foreground">출처: {source}</span>
      </div>

      <div className="relative w-48 h-28 mt-2">
        {/* Gauge background arc */}
        <svg viewBox="0 0 200 110" className="w-full h-full">
          <defs>
            <linearGradient id={`gauge-${title}`} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="hsl(0, 72%, 55%)" />
              <stop offset="25%" stopColor="hsl(20, 80%, 55%)" />
              <stop offset="50%" stopColor="hsl(38, 92%, 55%)" />
              <stop offset="75%" stopColor="hsl(80, 60%, 50%)" />
              <stop offset="100%" stopColor="hsl(142, 72%, 50%)" />
            </linearGradient>
          </defs>
          {/* Background arc */}
          <path
            d="M 20 100 A 80 80 0 0 1 180 100"
            fill="none"
            stroke="hsl(220, 16%, 18%)"
            strokeWidth="12"
            strokeLinecap="round"
          />
          {/* Colored arc */}
          <path
            d="M 20 100 A 80 80 0 0 1 180 100"
            fill="none"
            stroke={`url(#gauge-${title})`}
            strokeWidth="12"
            strokeLinecap="round"
            opacity="0.8"
          />
          {/* Needle */}
          <line
            x1="100"
            y1="100"
            x2="100"
            y2="30"
            stroke={color}
            strokeWidth="2.5"
            strokeLinecap="round"
            transform={`rotate(${rotation}, 100, 100)`}
          />
          <circle cx="100" cy="100" r="5" fill={color} />
        </svg>
      </div>

      <div className="text-center">
        <span className="data-value text-4xl font-bold" style={{ color }}>
          {value}
        </span>
        <p className="text-sm mt-1" style={{ color }}>
          {label || statusLabel}
        </p>
      </div>

      <div className="flex justify-between w-full text-xs text-muted-foreground px-2">
        <span>극도 공포</span>
        <span>중립</span>
        <span>극도 탐욕</span>
      </div>
    </div>
  );
};

export default FearGreedGauge;
