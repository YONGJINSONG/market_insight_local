import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";
import { rrgDevProxy } from "./vite.rrg";

const KRX_VKOSPI_PAGE_URL =
  "https://eindex.krx.co.kr/contents/GLB/05/0502/0502030101/GLB0502030101T2.jsp?upmidCd=0202&idxCd=1300&idxId=O2901P";
const KRX_OTP_URL = "https://eindex.krx.co.kr/contents/COM/GenerateOTP.jspx";
const KRX_DATA_URL = "https://eindex.krx.co.kr/contents/IDXE/99/IDXE99000001.jspx";
const KRX_BLD_PATH = "GLB/05/0502/0502030101/glb0502030101T2_02";

type KrxRange = "1mo" | "3mo" | "6mo" | "1y";

const KRX_BASE_HEADERS = {
  Accept: "application/json, text/javascript, */*; q=0.01",
  Origin: "https://eindex.krx.co.kr",
  Referer: KRX_VKOSPI_PAGE_URL,
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/134.0.0.0 Safari/537.36",
  "X-Requested-With": "XMLHttpRequest",
};

function formatSeoulDate(date: Date) {
  const value = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);

  return value.replaceAll("-", "");
}

function subtractMonths(date: Date, months: number) {
  const copy = new Date(date);
  copy.setMonth(copy.getMonth() - months);
  return copy;
}

function resolveKrxRangeStart(range: KrxRange, endDate: Date) {
  switch (range) {
    case "1mo":
      return subtractMonths(endDate, 1);
    case "3mo":
      return subtractMonths(endDate, 3);
    case "6mo":
      return subtractMonths(endDate, 6);
    case "1y":
    default: {
      const copy = new Date(endDate);
      copy.setFullYear(copy.getFullYear() - 1);
      return copy;
    }
  }
}

function readSetCookies(response: Response) {
  const headers = response.headers as Headers & { getSetCookie?: () => string[] };

  if (typeof headers.getSetCookie === "function") {
    return headers.getSetCookie().map((cookie) => cookie.split(";")[0]);
  }

  const singleHeader = headers.get("set-cookie");
  return singleHeader ? [singleHeader.split(";")[0]] : [];
}

async function fetchKrxVkospi(range: KrxRange) {
  const endDate = new Date();
  const fromdate = formatSeoulDate(resolveKrxRangeStart(range, endDate));
  const todate = formatSeoulDate(endDate);

  const pageResponse = await fetch(KRX_VKOSPI_PAGE_URL, {
    headers: {
      Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
      "User-Agent": KRX_BASE_HEADERS["User-Agent"],
    },
  });

  if (!pageResponse.ok) {
    throw new Error(`KRX page request failed (${pageResponse.status})`);
  }

  const cookieHeader = readSetCookies(pageResponse).join("; ");

  const otpResponse = await fetch(KRX_OTP_URL, {
    method: "POST",
    headers: {
      ...KRX_BASE_HEADERS,
      "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
      ...(cookieHeader ? { Cookie: cookieHeader } : {}),
    },
    body: new URLSearchParams({
      name: "form",
      bld: KRX_BLD_PATH,
    }),
  });

  if (!otpResponse.ok) {
    throw new Error(`KRX OTP request failed (${otpResponse.status})`);
  }

  const otp = (await otpResponse.text()).trim();

  if (!otp) {
    throw new Error("KRX OTP response was empty");
  }

  const dataResponse = await fetch(KRX_DATA_URL, {
    method: "POST",
    headers: {
      ...KRX_BASE_HEADERS,
      "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
      ...(cookieHeader ? { Cookie: cookieHeader } : {}),
    },
    body: new URLSearchParams({
      idx_cd: "1300",
      ind_tp_cd: "1",
      idx_ind_cd: "300",
      add_data_yn: "",
      bz_dd: "",
      fromdate,
      todate,
      code: otp,
    }),
  });

  if (!dataResponse.ok) {
    throw new Error(`KRX data request failed (${dataResponse.status})`);
  }

  const payload = (await dataResponse.json()) as { output?: unknown[] };

  if (!Array.isArray(payload.output)) {
    throw new Error("Invalid KRX VKOSPI payload");
  }

  return {
    output: payload.output,
    fromdate,
    todate,
    sourceUrl: KRX_VKOSPI_PAGE_URL,
  };
}

function krxVkospiProxy(): Plugin {
  return {
    name: "krx-vkospi-proxy",
    configureServer(server) {
      server.middlewares.use("/api/krx-vkospi", async (req, res) => {
        if (req.method !== "GET") {
          res.statusCode = 405;
          res.setHeader("Content-Type", "application/json");
          res.end(JSON.stringify({ error: "Method Not Allowed" }));
          return;
        }

        try {
          const requestUrl = new URL(req.url ?? "/", "http://localhost");
          const rangeParam = requestUrl.searchParams.get("range");
          const range: KrxRange =
            rangeParam === "1mo" || rangeParam === "3mo" || rangeParam === "6mo" || rangeParam === "1y"
              ? rangeParam
              : "1y";

          const payload = await fetchKrxVkospi(range);
          res.statusCode = 200;
          res.setHeader("Content-Type", "application/json; charset=utf-8");
          res.end(JSON.stringify(payload));
        } catch (error) {
          res.statusCode = 500;
          res.setHeader("Content-Type", "application/json; charset=utf-8");
          res.end(
            JSON.stringify({
              error: error instanceof Error ? error.message : "Unknown KRX proxy error",
            })
          );
        }
      });
    },
  };
}

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8080,
    hmr: {
      overlay: false,
    },
    proxy: {
      "/api/hankyung-proxy": {
        target: "https://markets.hankyung.com",
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/hankyung-proxy/, ""),
        headers: {
          Accept: "application/json",
          Authorization: "Bearer 0ZdNlr7LrQoawewqweq78k6usasBsqhqSIaUarSTf8mxnHuQVh9CvKAfpUy94LhBmZMg",
        },
      },
      "/api/yahoo-finance": {
        target: "https://query1.finance.yahoo.com",
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/yahoo-finance/, ""),
        headers: {
          Accept: "application/json",
          Origin: "https://finance.yahoo.com",
          Referer: "https://finance.yahoo.com/",
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/134.0.0.0 Safari/537.36",
        },
      },
      "/api/fred-graph": {
        target: "https://fred.stlouisfed.org",
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/fred-graph/, ""),
        headers: {
          Accept: "text/csv, text/plain, */*",
          Referer: "https://fred.stlouisfed.org/",
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/134.0.0.0 Safari/537.36",
        },
      },
      "/api/tradermonty-breadth": {
        target: "https://tradermonty.github.io",
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/tradermonty-breadth/, ""),
        headers: {
          Accept: "text/csv, text/plain, */*",
          Referer: "https://tradermonty.github.io/",
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/134.0.0.0 Safari/537.36",
        },
      },
      "/api/reuters-markets": {
        target: "https://www.reuters.com",
        changeOrigin: true,
        rewrite: () => "/markets/",
        headers: {
          Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
          Referer: "https://www.reuters.com/",
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/134.0.0.0 Safari/537.36",
        },
      },
      "/api/bbc-business-rss": {
        target: "https://feeds.bbci.co.uk",
        changeOrigin: true,
        rewrite: () => "/news/business/rss.xml",
        headers: {
          Accept: "application/rss+xml, application/xml, text/xml;q=0.9, */*;q=0.8",
          Referer: "https://www.bbc.com/",
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/134.0.0.0 Safari/537.36",
        },
      },
      "/api/ft-home-rss": {
        target: "https://www.ft.com",
        changeOrigin: true,
        rewrite: () => "/rss/home",
        headers: {
          Accept: "application/rss+xml, application/xml, text/xml;q=0.9, */*;q=0.8",
          Referer: "https://www.ft.com/",
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/134.0.0.0 Safari/537.36",
        },
      },
    },
  },
  plugins: [react(), krxVkospiProxy(), rrgDevProxy(__dirname), mode === "development" && componentTagger()].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
}));
