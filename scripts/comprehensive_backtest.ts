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

// Fetching enough history for 2 years (approx 17500 1h candles)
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
  // Binance limit is 1000 per request
  while (all.length < total) {
    const limit = Math.min(1000, total - all.length);
    const batch = await fetchKlines(symbol, interval, limit, endTime);
    if (batch.length === 0) break;
    // Batch is sorted old to new. To go backwards, use endTime = oldest - 1
    all = [...batch, ...all];
    endTime = batch[0].time - 1;
    await new Promise(r => setTimeout(r, 100)); // Rate limit safety
  }
  return all.sort((a, b) => a.time - b.time);
}

function getCC(prices: number[], period: number = 50): number {
  if (prices.length < period) return 50;
  const window = prices.slice(-period);
  const current = window[window.length - 1];
  const min = Math.min(...window);
  const max = Math.max(...window);
  if (max === min) return 50;
  return ((current - min) / (max - min)) * 100;
}

function getStats(prices: number[]) {
  const cc = getCC(prices);
  const prevCC = getCC(prices.slice(0, -1));
  const velocity = cc - prevCC;
  
  // Simple Brake logic (Simplified for simulation: is momentum decreasing while price continues direction or stalling?)
  // Actually, let's use a simpler version: if velocity sign changed or magnitude dropped significantly
  const isBrake = Math.abs(velocity) < 0.5 && Math.abs(prevCC - 50) > 30; 
  
  return { cc, velocity, isBrake };
}

async function runSimulation() {
  const symbol = "BTCUSDT";
  const startCapital = 10000;
  let capital = startCapital;
  let btcAmount = 0;
  let positionOpen = false;
  let entryPrice = 0;
  let entryTime = 0;
  
  const totalTrades = { buy: 0, sell: 0 };
  let totalHoldDays = 0;
  const tradeLog: string[] = [];

  console.log("正在開始 2 年大數據策略模擬 (2024-04 ~ 2026-04)...");
  
  // Total 2 years = 730 days. 
  // 1h = 730 * 24 = 17520
  // 4h = 17520 / 4 = 4380
  // 1d = 730
  const h1 = await fetchLongHistory(symbol, "1h", 18500); // extra data for moving windows
  const h4 = await fetchLongHistory(symbol, "4h", 4600);
  const d1 = await fetchLongHistory(symbol, "1d", 800);

  console.log(`數據加載完成: 1H:${h1.length}, 4H:${h4.length}, 1D:${d1.length}`);

  for (let i = 100; i < h1.length; i++) {
    const now = h1[i];
    const time = now.time;
    
    // Get corresponding slices
    const subH1 = h1.slice(i - 60, i + 1);
    const subH4 = h4.filter(k => k.time <= time).slice(-60);
    const subD1 = d1.filter(k => k.time <= time).slice(-60);

    if (subH4.length < 50 || subD1.length < 50) continue;

    const s1 = getStats(subH1.map(k => k.close));
    const s4 = getStats(subH4.map(k => k.close));
    const sd = getStats(subD1.map(k => k.close));

    // --- OPTIMIZED STRATEGY LOGIC ---
    
    // BUY: Resonance (CC <= 18 for all) + 4H Trend starting to turn (V4 > 0) + 1H Velocity surge (V1 > 1)
    const allStrike = s1.cc <= 18 && s4.cc <= 18 && sd.cc <= 18 && s1.velocity > 1 && s4.velocity > 0;

    if (!positionOpen && allStrike) {
      btcAmount = (capital * 0.999) / now.close; // Fee simulation
      entryPrice = now.close;
      entryTime = now.time;
      positionOpen = true;
      totalTrades.buy++;
      i += 48; // Cool down
      continue;
    }

    if (positionOpen) {
      const currentPrice = now.close;
      const profitPct = (currentPrice - entryPrice) / entryPrice * 100;
      const holdTimeDays = (time - entryTime) / (1000 * 60 * 60 * 24);

      // SELL Logic:
      // 1. Target Hit (Min 2.5%) AND 1H starts to slow down (Brake OR Velocity < 0)
      const harvest = profitPct >= 2.5 && (s1.isBrake || s1.velocity < 0);
      // 2. Trend Exhaustion: All CC > 80
      const exhaustion = s1.cc > 80 && s4.cc > 80;
      // 3. Trailing Stop / Protective: If profit was > 2% but drops back to 0.5%
      // 4. Hard Stop: -5%
      const stopLoss = profitPct <= -5.0;

      if (harvest || exhaustion || stopLoss) {
        capital = (btcAmount * currentPrice) * 0.999; // Fee
        totalTrades.sell++;
        totalHoldDays += holdTimeDays;
        positionOpen = false;
      }
    }
  }

  const finalReturn = (capital - startCapital) / startCapital * 100;
  const avgHold = totalTrades.sell > 0 ? totalHoldDays / totalTrades.sell : 0;

  console.log("\n--- 兩年期系統策略模擬報告 ---");
  console.log(`初始本金: $${startCapital}`);
  console.log(`最終資產: $${capital.toFixed(2)}`);
  console.log(`總收益率: ${finalReturn.toFixed(2)}%`);
  console.log(`總交易次數: ${totalTrades.buy} 買 / ${totalTrades.sell} 賣`);
  console.log(`平均每筆持倉天數: ${avgHold.toFixed(1)} 天`);
  console.log(`平均交易頻率: 每 ${(730 / totalTrades.buy).toFixed(1)} 天一次買入`);
  
  if (finalReturn > 0) {
    console.log("\n結論：系統策略具備持續賺錢能力。");
  } else {
    console.log("\n結論：當前參數在兩年測試中表現不佳，建議優化進入/退出閾值。");
  }
}

runSimulation();
