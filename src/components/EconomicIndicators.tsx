import { TrendingUp, TrendingDown, Minus } from "lucide-react";

type Indicator = {
  name: string;
  nameEn: string;
  value: string;
  previous: string;
  forecast: string;
  date: string;
  importance: "high" | "medium" | "low";
  trend: "up" | "down" | "neutral";
};

const indicators: Indicator[] = [
  // 고용
  { name: "비농업 고용 (NFP)", nameEn: "Nonfarm Payrolls", value: "151K", previous: "125K", forecast: "160K", date: "2025.03.07", importance: "high", trend: "up" },
  { name: "실업률", nameEn: "Unemployment Rate", value: "4.1%", previous: "4.0%", forecast: "4.0%", date: "2025.03.07", importance: "high", trend: "up" },
  { name: "평균 시간당 임금 (YoY)", nameEn: "Avg Hourly Earnings", value: "4.0%", previous: "3.9%", forecast: "4.1%", date: "2025.03.07", importance: "high", trend: "up" },
  { name: "JOLTS 구인건수", nameEn: "JOLTS Job Openings", value: "7.74M", previous: "7.51M", forecast: "7.63M", date: "2025.02.04", importance: "medium", trend: "up" },
  // 물가
  { name: "소비자물가지수 (CPI YoY)", nameEn: "CPI Year-over-Year", value: "2.8%", previous: "3.0%", forecast: "2.9%", date: "2025.03.12", importance: "high", trend: "down" },
  { name: "근원 CPI (Core CPI YoY)", nameEn: "Core CPI YoY", value: "3.1%", previous: "3.3%", forecast: "3.2%", date: "2025.03.12", importance: "high", trend: "down" },
  { name: "생산자물가지수 (PPI YoY)", nameEn: "PPI Year-over-Year", value: "3.2%", previous: "3.7%", forecast: "3.3%", date: "2025.03.13", importance: "medium", trend: "down" },
  { name: "PCE 물가지수 (YoY)", nameEn: "PCE Price Index YoY", value: "2.5%", previous: "2.6%", forecast: "2.5%", date: "2025.02.28", importance: "high", trend: "down" },
  // 경기
  { name: "ISM 제조업 PMI", nameEn: "ISM Manufacturing PMI", value: "50.3", previous: "50.9", forecast: "50.5", date: "2025.03.03", importance: "high", trend: "down" },
  { name: "ISM 비제조업 PMI", nameEn: "ISM Services PMI", value: "53.5", previous: "52.8", forecast: "53.0", date: "2025.03.05", importance: "high", trend: "up" },
  { name: "GDP 성장률 (QoQ)", nameEn: "GDP Growth Rate QoQ", value: "2.3%", previous: "3.1%", forecast: "2.3%", date: "2025.02.27", importance: "high", trend: "down" },
  { name: "소비자신뢰지수", nameEn: "Consumer Confidence", value: "98.3", previous: "105.3", forecast: "102.5", date: "2025.02.25", importance: "medium", trend: "down" },
  { name: "미시간 소비자심리", nameEn: "Michigan Consumer Sentiment", value: "57.9", previous: "64.7", forecast: "63.1", date: "2025.03.14", importance: "medium", trend: "down" },
  // 주택/기타
  { name: "소매판매 (MoM)", nameEn: "Retail Sales MoM", value: "0.2%", previous: "-0.9%", forecast: "0.6%", date: "2025.03.17", importance: "medium", trend: "up" },
  { name: "산업생산 (MoM)", nameEn: "Industrial Production MoM", value: "0.7%", previous: "0.3%", forecast: "0.2%", date: "2025.03.18", importance: "low", trend: "up" },
  { name: "신규주택착공", nameEn: "Housing Starts", value: "1.366M", previous: "1.515M", forecast: "1.390M", date: "2025.03.18", importance: "low", trend: "down" },
];

const importanceOrder = { high: 0, medium: 1, low: 2 };
const importanceLabel = { high: "★★★", medium: "★★", low: "★" };
const importanceColor = { high: "text-yellow-400", medium: "text-yellow-600", low: "text-muted-foreground" };

const EconomicIndicators = () => {
  const sorted = [...indicators].sort((a, b) => importanceOrder[a.importance] - importanceOrder[b.importance]);

  return (
    <div className="indicator-card">
      <div className="flex items-center justify-between mb-4">
        <h3 className="section-title text-base">
          <span>📊</span> 주요 경제지표
        </h3>
        <span className="text-xs text-muted-foreground">중요도순 정렬</span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-border text-muted-foreground">
              <th className="text-left py-2 px-2 font-medium">중요도</th>
              <th className="text-left py-2 px-2 font-medium">지표</th>
              <th className="text-right py-2 px-2 font-medium">실제</th>
              <th className="text-right py-2 px-2 font-medium">예상</th>
              <th className="text-right py-2 px-2 font-medium">이전</th>
              <th className="text-right py-2 px-2 font-medium">발표일</th>
              <th className="text-center py-2 px-2 font-medium">추세</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((ind, i) => (
              <tr key={i} className="border-b border-border/50 hover:bg-muted/30 transition-colors">
                <td className={`py-2.5 px-2 ${importanceColor[ind.importance]}`}>
                  {importanceLabel[ind.importance]}
                </td>
                <td className="py-2.5 px-2">
                  <div className="font-medium text-foreground">{ind.name}</div>
                  <div className="text-muted-foreground text-[10px]">{ind.nameEn}</div>
                </td>
                <td className="py-2.5 px-2 text-right font-mono font-semibold text-foreground">{ind.value}</td>
                <td className="py-2.5 px-2 text-right font-mono text-muted-foreground">{ind.forecast}</td>
                <td className="py-2.5 px-2 text-right font-mono text-muted-foreground">{ind.previous}</td>
                <td className="py-2.5 px-2 text-right text-muted-foreground">{ind.date}</td>
                <td className="py-2.5 px-2 text-center">
                  {ind.trend === "up" && <TrendingUp className="inline w-4 h-4 text-up" />}
                  {ind.trend === "down" && <TrendingDown className="inline w-4 h-4 text-down" />}
                  {ind.trend === "neutral" && <Minus className="inline w-4 h-4 text-muted-foreground" />}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default EconomicIndicators;
