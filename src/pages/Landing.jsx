import { useEffect, useLayoutEffect, useRef, useState } from "react";
import CryptoBubbles from "../pages/CryptoBubbles";
import axios from "axios";
import BubbleLoader from "../components/animations/BubbleLoader";

const symbols = [
  "^NDX",
  "^DJI",
  "^GSPC",
  "^NSEI",
  "^HSI",
  "^N225",
  "BTC-USD",
  "ETH-USD",
  "SOL-USD",
  "ADA-USD",
  "XRP-USD",
  "GC=F",
  "SI=F",
  "CL=F",
  "HG=F",
  "NG=F",
  "AAPL",
  "MSFT",
  "META",
  "NVDA",
  "GOOG",
  "EURUSD=X",
  "GBPUSD=X",
  "USDJPY=X",
  "AUDUSD=X",
  "USDCAD=X",
  "USDCHF=X",
  "NZDUSD=X",
  "AMZN",
  "TSLA",
  "PLTR",
  "NFLX",
  "HOOD",
  "BABA",
  "AMD",
  "AVGO",
  "SMCI",
  "MSTR",
  "AXP",
  "AMGN",
  "BA",
  "CAT",
  "CSCO",
  "GS",
  "HD",
  "HON",
  "JPM",
  "JNJ",
  "MCD",
  "NKE",
  "KO",
  "CVX",
  "IBM",
  "PG",
  "SHW",
  "TRV",
  "UNH",
  "CRM",
  "VZ",
  "V",
  "WMT",
  "DIS",
];

function Landing() {
  const headerRef = useRef(null);
  const [headerHeight, setHeaderHeight] = useState(0);
  const [loading, setLoading] = useState(true);

  const [timeRange, setTimeRange] = useState("1w"); //24h
  const [data, setData] = useState([]);
  // const [apiSource, setApiSource] = useState("public");
  const positionsRef = useRef(new Map());

  const [windowSize, setWindowSize] = useState({
    width: window.innerWidth,
    height: window.innerHeight,
  });

  function calculatePercentageDifference(oldPrice, newPrice) {
    if (oldPrice === 0) {
      throw new Error("Old price cannot be zero.");
    }
    const difference = newPrice - oldPrice;
    const percentageDifference = (difference / oldPrice) * 100;
    return percentageDifference;
  }

  function cleanName(name) {
    if (!name) return undefined;
    let cleaned = name.replace(/,|\.\s*com/gi, "").trim();
    const words = cleaned.split(" ");
    if (words[0]?.toLowerCase() === "the") {
      return words[1] || cleaned;
    }
    return words[0];
  }

  useEffect(() => {
    const fetchMarketData = async () => {
      try {
        // const url =
        //   "https://fastone-market-data-storage.s3.eu-north-1.amazonaws.com/market-data.json";
        // const response = await axios.get(url);

        const newData = await Promise.all(
          symbols.map(async (symbol) => {
            // const response = await axios.get(
            //   `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(
            //     symbol
            //   )}`
            // );
            // const response = await axios.get(`/api/yahoo/symbol=${encodeURIComponent(symbol)}`);
            const url =
              import.meta.env.MODE === "development"
                ? `/api/yahoo/${encodeURIComponent(symbol)}`
                : `/api/yahoo?symbol=${encodeURIComponent(symbol)}`;

            const response = await axios.get(url);

            const meta = response.data.chart?.result?.[0]?.meta;

            return {
              id: symbol,
              symbol,
              name: symbol,
              price: meta?.regularMarketPrice,
              price_change: meta?.regularMarketChangePercent,
              meta: meta,
              all: response.data,
              timestamp: Date.now(),
            };
          })
        );

        // const newData = response.data;
        console.log("response", newData);

        // Create a Map of current data by id for quick lookup
        const currentPositionsMap = new Map();
        if (positionsRef.current) {
          positionsRef.current.forEach((value, key) => {
            currentPositionsMap.set(key, value);
          });
        }

        const updatedData = newData.map((symbol) => {
          // Clean up name for image

          const symbolName =
            cleanName(symbol?.meta?.longName)?.split(" ")[0] ||
            cleanName(symbol?.meta?.shortName)?.split(" ")[0] ||
            symbol.symbol;

          // Find existing positions, if any
          const existing = currentPositionsMap.get(symbol.id);

          const timestamps = symbol.all?.chart?.result?.[0]?.timestamp || [];
          const closes =
            symbol.all?.chart?.result?.[0]?.indicators?.quote?.[0]?.close || [];

          return {
            id: symbol.id,
            symbol: symbolName,
            name: symbol.name,
            fullName: symbol?.meta?.longName || symbol?.meta?.shortName,
            price: symbol?.price,
            image: `./images/symbols/${symbolName.replace(/\//g, "")}.png`,
            price_change: calculatePercentageDifference(
              symbol?.meta?.previousClose,
              symbol?.price
            ),
            volume: symbol?.meta?.regularMarketVolume,
            timestamps,
            closes,
            dayLow: symbol?.meta?.regularMarketDayLow,
            dayHigh: symbol?.meta?.regularMarketDayHigh,
            x: existing?.x ?? Math.random() * window.innerWidth,
            y: existing?.y ?? Math.random() * window.innerHeight,
            vx: existing?.vx ?? 0,
            vy: existing?.vy ?? 0,
            fx: null,
            fy: null,
          };
        });

        console.log("updatedData", updatedData);

        // Update data
        setData(updatedData);

        // Update positionsRef for future reference
        const updatedPositionsMap = new Map();
        updatedData.forEach((item) => {
          updatedPositionsMap.set(item.id, {
            x: item.x,
            y: item.y,
            vx: item.vx,
            vy: item.vy,
          });
        });
        positionsRef.current = updatedPositionsMap;

        console.log("Updated data:", newData);
      } catch (error) {
        console.error("Error fetching market data:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchMarketData();
    const interval = setInterval(fetchMarketData, 100000);
    return () => clearInterval(interval);
  }, []);

  useLayoutEffect(() => {
    const updateDimensions = () => {
      setWindowSize({
        width: window.innerWidth,
        height: window.innerHeight,
      });
      if (headerRef.current) {
        setHeaderHeight(headerRef.current.offsetHeight);
      }
    };

    // Initial measurement
    updateDimensions();

    // Set up listeners
    window.addEventListener("resize", updateDimensions);
    const resizeObserver = new ResizeObserver(updateDimensions);
    if (headerRef.current) {
      resizeObserver.observe(headerRef.current);
    }

    return () => {
      window.removeEventListener("resize", updateDimensions);
      resizeObserver.disconnect();
    };
  }, []);

  return (
    <div className="scrollbar-hidden">
      <div className="max-h-screen bg-[#0A0F2C] overflow-hidden">
        <div className="relative" style={{ height: `calc(95vh - ${10}px)` }}>
          <CryptoBubbles
            key={`${windowSize.width}-${windowSize.height}-${headerHeight}`} // Force re-render on dimension changes
            height={windowSize.height - 40}
            width={windowSize.width}
            data={data}
            setData={setData}
            timeRange={timeRange}
            setTimeRange={setTimeRange}
            positionsRef={positionsRef}
          />
          {loading && <BubbleLoader />}
        </div>
      </div>
    </div>
  );
}

export default Landing;
