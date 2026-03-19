const vixLevels = [
  { range: "0-15", label: "Low volatility", color: "bg-up" },
  { range: "16-25", label: "Normal volatility", color: "bg-neutral_" },
  { range: "26-40", label: "Elevated volatility", color: "bg-orange-500" },
  { range: "40+", label: "Panic zone", color: "bg-down" },
];

interface VixIndicatorProps {
  value: number;
  source?: string;
}

const VixIndicator = ({ value, source = "Yahoo Finance" }: VixIndicatorProps) => {
  const getLevel = () => {
    if (value <= 15) return { label: "Low volatility", color: "text-up", bg: "bg-up/15" };
    if (value <= 25) return { label: "Normal volatility", color: "text-neutral_", bg: "bg-neutral_/15" };
    if (value <= 40) return { label: "Elevated volatility", color: "text-orange-400", bg: "bg-orange-400/15" };
    return { label: "Panic zone", color: "text-down", bg: "bg-down/15" };
  };

  const level = getLevel();

  return (
    <div className="indicator-card">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="section-title text-base">VIX Volatility Index</h3>
        <span className="text-xs text-muted-foreground">Source: {source}</span>
      </div>

      <div className="flex items-center gap-4">
        <div className={`rounded-lg px-4 py-3 ${level.bg}`}>
          <div className={`data-value text-3xl font-bold ${level.color}`}>{value.toFixed(2)}</div>
          <div className={`mt-1 text-sm ${level.color}`}>{level.label}</div>
        </div>

        <div className="flex-1 space-y-1.5">
          {vixLevels.map((levelItem) => (
            <div key={levelItem.range} className="flex items-center gap-2 text-xs">
              <div className={`h-2 w-2 rounded-full ${levelItem.color}`} />
              <span className="w-12 text-muted-foreground">{levelItem.range}</span>
              <span className="text-muted-foreground">{levelItem.label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default VixIndicator;
