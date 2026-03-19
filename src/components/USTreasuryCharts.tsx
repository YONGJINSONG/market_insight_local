import { useState } from "react";

const SERIES = [
  { label: "3개월", id: "DGS3MO" },
  { label: "2년", id: "DGS2" },
  { label: "10년", id: "DGS10" },
  { label: "30년", id: "DGS30" },
];
const CHART_HEIGHT = 360;
const CHART_WIDTH = 800;

const formatFREDDate = (date: Date) => {
  return new Intl.DateTimeFormat("sv-SE", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
};

const USTreasuryCharts = () => {
  const [activeIndex, setActiveIndex] = useState(2);
  const startDate = new Date();
  startDate.setFullYear(startDate.getFullYear() - 1);

  const tabs = SERIES.map((series) => ({
    ...series,
    imageUrl: `https://fred.stlouisfed.org/graph/fredgraph.png?id=${series.id}&cosd=${formatFREDDate(startDate)}&fq=Daily&fam=avg&fgst=lin&height=${CHART_HEIGHT}&width=${CHART_WIDTH}`,
  }));

  return (
    <div className="indicator-card">
      <div className="flex items-center justify-between mb-3">
        <h3 className="section-title text-base">
          <span>📈</span> 미국 국채 금리
        </h3>
        <span className="text-xs text-muted-foreground">출처: FRED</span>
      </div>

      <div className="flex gap-1 mb-3">
        {tabs.map((tab, i) => (
          <button
            key={tab.label}
            onClick={() => setActiveIndex(i)}
            className={`px-3 py-1.5 text-xs rounded-md font-medium transition-colors ${
              i === activeIndex
                ? "bg-primary text-primary-foreground"
                : "bg-muted/30 text-muted-foreground hover:bg-muted/50"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <img
        src={tabs[activeIndex].imageUrl}
        alt={`미국 국채 금리 ${tabs[activeIndex].label}`}
        className="w-full rounded-md border border-border"
        loading="lazy"
      />
    </div>
  );
};

export default USTreasuryCharts;
