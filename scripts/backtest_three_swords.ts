import axios from 'axios';

interface MarketData {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

const BINANCE_BASE = "https://api.binance.com/api/v3/klines";

async function fetchKlines(symbol: string, interval: string, limit: number, endTime?: number): Promise<MarketData[]> {
  const params: any = { symbol, interval, limit };
  if (endTime) params.endTime = endTime;
  
  try {
    const res = await axios.get(BINANCE_BASE, { params });
    return res.data.map((d: any) => ({
      time: d[0],
      open: parseFloat(d[1]),
      high: parseFloat(d[2]),
      low: parseFloat(d[3]),
      close: parseFloat(d[4]),
      volume: parseFloat(d[5])
    }));
  } catch (e) {
    return [];
  }
}

async function fetchLongHistory(symbol: string, interval: string, total: number): Promise<MarketData[]> {
  let all: MarketData[] = [];
  let endTime: number | undefined = undefined;
  while (all.length < total) {
    const limit = Math.min(1000, total - all.length);
    const batch = await fetchKlines(symbol, interval, limit, endTime);
    if (batch.length === 0) break;
    all = [...batch, ...all];
    endTime = batch[0].time - 1;
    await new Promise(r => setTimeout(r, 100));
  }
  return all.sort((a, b) => a.time - b.time);
}

function getCC(prices: number[]): number {
  if (prices.length < 50) return 50;
  const current = prices[prices.length - 1];
  const window = prices.slice(-50);
  const min = Math.min(...window);
  const max = Math.max(...window);
  if (max === min) return 50;
  return ((current - min) / (max - min)) * 100;
}

async function runBacktest() {
  const symbol = "BTCUSDT";
  console.log("正在執行：三劍俠共振 (1H+4H+1D) 3年大數據回測...");
  
  const h1 = await fetchLongHistory(symbol, "1h", 26000);
  const h4 = await fetchLongHistory(symbol, "4h", 6500);
  const d1 = await fetchLongHistory(symbol, "1d", 1100);
  
  const scenarios = [5, 8, 12, 15]; // 不同 CC 閾值
  
  console.log("\n--- 回測結果摘要 (72小時反彈力度) ---");
  
  for (const threshold of scenarios) {
    let hits = 0;
    let totalGain = 0;
    let winCount = 0;

    for (let i = 100; i < h1.length - 72; i++) {
       const time = h1[i].time;
       const subH1 = h1.slice(i-50, i+1);
       const subH4 = h4.filter(k => k.time <= time).slice(-50);
       const subD1 = d1.filter(k => k.time <= time).slice(-50);
       
       if (subH4.length < 50 || subD1.length < 50) continue;
       
       const cc1 = getCC(subH1.map(k => k.close));
       const cc4 = getCC(subH4.map(k => k.close));
       const ccd = getCC(subD1.map(k => k.close));
       
       const prevCC1 = getCC(subH1.slice(0,-1).map(k => k.close));
       const velo1 = cc1 - prevCC1;

       // 三劍共振條件：1H+4H+1D 同時低於閾值，且 1H Velo > 0 (開始反彈)
       if (cc1 <= threshold && cc4 <= threshold && ccd <= threshold && velo1 > 0) {
          hits++;
          const entry = h1[i].close;
          const exitMax = Math.max(...h1.slice(i+1, i+73).map(k => k.high));
          const profit = (exitMax - entry) / entry * 100;
          totalGain += profit;
          if (profit > 3) winCount++;
          
          i += 48; // 避免重疊信號
       }
    }
    
    console.log(`CC < ${threshold}: 出現次數 ${hits} | 平均最大反彈 ${hits > 0 ? (totalGain/hits).toFixed(2) : 0}% | 強反彈(>3%)勝率 ${(winCount/hits*100).toFixed(1)}%`);
  }
}

runBacktest();
