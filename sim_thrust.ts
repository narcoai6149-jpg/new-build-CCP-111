import axios from "axios";

const BINANCE_ENDPOINTS = [
  "https://api.binance.com",
  "https://api1.binance.com",
  "https://api2.binance.com",
  "https://api3.binance.com"
];

async function fetchBinanceKlines(symbol: string, interval: string, limit: number = 1000) {
  for (const baseUrl of BINANCE_ENDPOINTS) {
    try {
      const url = `${baseUrl}/api/v3/klines`;
      const response = await axios.get(url, {
        params: { symbol: symbol.toUpperCase(), interval, limit },
        headers: { "Accept": "application/json" },
        timeout: 10000
      });
      if (Array.isArray(response.data)) return response.data;
    } catch (e: any) {
      // console.warn(`Fetch failed for ${baseUrl}:`, e.message);
    }
  }
  return null;
}

function transformKlines(data: any[]): any[] {
  return data.map((d: any) => {
    const totalVol = parseFloat(d[5]);
    const takerBuyVol = parseFloat(d[9]);
    return {
      time: d[0],
      price: parseFloat(d[4]),
      close: parseFloat(d[4]),
      volume: totalVol,
      takerBuyVolume: takerBuyVol,
    };
  });
}

// Minimal CC/PA simulation logic
function calculatePA(data: any[]) {
    // We need PA logic similar to cc-engine.ts
    // For the sake of this simulation, I'll just use a mock PA or I should import it
    // But since I can't easily import from the script in shell_exec if dependencies aren't aligned,
    // I will just use the logic from src/lib/cc-engine.ts if I can read it.
    return data; 
}

// Actually, I can just fetch the results FROM the server by writing a small node script that uses fetch/axios to hit http://localhost:3000
// Axios is already in package.json.

async function run() {
    try {
        const scenarios = [
            { tf: "1h", exit: 60 },
            { tf: "1h", exit: 70 },
            { tf: "1h", exit: 80 },
            { tf: "4h", exit: 60 },
            { tf: "4h", exit: 70 }
        ];

        console.log("=== STRATEGY COMPARISON (EXIT THRESHOLD) ===");
        for (const s of scenarios) {
            const res = await axios.get(`http://localhost:3000/api/backtest/thrust?symbol=BTCUSDT&timeframe=${s.tf}&exitBuy=${s.exit}&exitSell=${100-s.exit}`);
            console.log(`\n[${s.tf.toUpperCase()}] Exit @ PA ${s.exit}:`);
            console.log(` - Total Return: ${res.data.totalReturn}`);
            console.log(` - Trade Count: ${res.data.tradeCount}`);
            console.log(` - Success Rate: ${res.data.successRate}`);
            console.log(` - Final Capital: $${res.data.finalCapital}`);
        }
    } catch (e: any) {
        console.error("Simulation failed:", e.message);
    }
}

run();
