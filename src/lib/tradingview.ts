export function mountTradingViewWidget(
  container: HTMLDivElement,
  scriptSrc: string,
  config: Record<string, unknown>,
) {
  container.innerHTML = "";
  container.classList.add("tradingview-widget-container");

  const widgetHost = document.createElement("div");
  widgetHost.className = "tradingview-widget-container__widget";
  widgetHost.style.width = "100%";
  widgetHost.style.height = "100%";
  container.appendChild(widgetHost);

  const script = document.createElement("script");
  script.src = scriptSrc;
  script.type = "text/javascript";
  script.async = true;
  script.innerHTML = JSON.stringify(
    {
      ...config,
      support_host: "https://www.tradingview.com",
    },
    null,
    2,
  );
  container.appendChild(script);
}
