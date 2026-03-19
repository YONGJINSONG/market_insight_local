const bondData = [
  { country: "🇺🇸 미국", y1: "3.545", y2: "3.556", y5: "3.717", y10: "4.145", y30: "4.756" },
  { country: "🇰🇷 한국", y1: "2.831", y2: "2.992", y5: "3.472", y10: "3.616", y30: "3.521" },
  { country: "🇯🇵 일본", y1: "0.990", y2: "1.242", y5: "1.615", y10: "2.170", y30: "3.415" },
  { country: "🇨🇳 중국", y1: "1.283", y2: "1.350", y5: "1.533", y10: "1.801", y30: "2.291" },
  { country: "🇩🇪 독일", y1: "2.144", y2: "2.308", y5: "2.526", y10: "2.863", y30: "3.432" },
  { country: "🇬🇧 영국", y1: "3.767", y2: "3.873", y5: "4.119", y10: "4.622", y30: "5.306" },
  { country: "🇫🇷 프랑스", y1: "2.342", y2: "2.425", y5: "2.891", y10: "3.520", y30: "4.395" },
  { country: "🇨🇦 캐나다", y1: "2.415", y2: "2.636", y5: "2.953", y10: "3.414", y30: "3.866" },
  { country: "🇦🇺 호주", y1: "4.301", y2: "4.365", y5: "4.490", y10: "4.844", y30: "5.296" },
];

const getHeatColor = (value: number) => {
  if (value < 2) return "text-up";
  if (value < 3) return "text-neutral_";
  if (value < 4) return "text-foreground";
  return "text-down";
};

const BondYieldsTable = () => {
  return (
    <div className="indicator-card">
      <div className="flex items-center justify-between mb-4">
        <h3 className="section-title">
          <span>🏦</span> 글로벌 국채 금리
        </h3>
        <span className="text-xs text-muted-foreground">출처: Investing.com</span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border">
              <th className="text-left py-2 px-2 text-muted-foreground font-medium">국가</th>
              <th className="text-right py-2 px-2 text-muted-foreground font-medium">1년</th>
              <th className="text-right py-2 px-2 text-muted-foreground font-medium">2년</th>
              <th className="text-right py-2 px-2 text-muted-foreground font-medium">5년</th>
              <th className="text-right py-2 px-2 text-muted-foreground font-medium">10년</th>
              <th className="text-right py-2 px-2 text-muted-foreground font-medium">30년</th>
            </tr>
          </thead>
          <tbody>
            {bondData.map((row) => (
              <tr key={row.country} className="border-b border-border/50 hover:bg-secondary/50 transition-colors">
                <td className="py-2.5 px-2 font-medium whitespace-nowrap">{row.country}</td>
                <td className={`py-2.5 px-2 text-right data-value ${getHeatColor(parseFloat(row.y1))}`}>{row.y1}%</td>
                <td className={`py-2.5 px-2 text-right data-value ${getHeatColor(parseFloat(row.y2))}`}>{row.y2}%</td>
                <td className={`py-2.5 px-2 text-right data-value ${getHeatColor(parseFloat(row.y5))}`}>{row.y5}%</td>
                <td className={`py-2.5 px-2 text-right data-value ${getHeatColor(parseFloat(row.y10))}`}>{row.y10}%</td>
                <td className={`py-2.5 px-2 text-right data-value ${getHeatColor(parseFloat(row.y30))}`}>{row.y30}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default BondYieldsTable;
