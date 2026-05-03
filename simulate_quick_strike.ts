
import axios from 'axios';

interface MarketData {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

function getCC(prices: number[]): number {
  if (prices.length < 2) return 50;
  const current = prices[prices.length - 1];
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  const range = max - min;
  if (range <= 0) return 50;
  return ((current - min) / range) * 100;
}

function calculateCCSequence(klines: MarketData[]): number[] {
  const windowSize = 50;
  if (klines.length < windowSize) return [];
  const prices = klines.map(k => k.close);
  const ccs: number[] = [];
  for (let i = windowSize - 1; i < prices.length; i++) {
    ccs.push(getCC(prices.slice(i - windowSize + 1, i + 1)));
  }
  return ccs;
}

async function fetchKlines(symbol: string, interval: string, startTime: number): Promise<MarketData[]> {
  const url = `https://api.binance.com/api/v3/klines`;
  let allData: any[] = [];
  let currentStart = startTime - (100 * (interval === '15m' ? 900000 : 3600000)); 

  while (true) {
    try {
      const response = await axios.get(url, {
        params: { symbol, interval, startTime: currentStart, limit: 1000 }
      });
      const data = response.data;
      if (data.length === 0) break;
      allData = [...allData, ...data];
      if (data.length < 1000) break;
      currentStart = data[data.length - 1][0] + 1;
      if (allData.length > 20000) break;
      // throttle slightly
      await new Promise(r => setTimeout(r, 200));
    } catch (e) {
      console.error("Fetch error", e);
      break;
    }
  }

  return allData.map((d: any) => ({
    time: d[0],
    open: parseFloat(d[1]),
    high: parseFloat(d[2]),
    low: parseFloat(d[3]),
    close: parseFloat(d[4]),
    volume: parseFloat(d[5]),
  }));
}

async function runSimulation() {
  const START_DATE = new Date('2026-03-01T00:00:00Z').getTime();
  console.log("Fetching data...");
  const klines1h = await fetchKlines('BTCUSDT', '1h', START_DATE);
  const klines15m = await fetchKlines('BTCUSDT', '15m', START_DATE);

  const ccs1h = calculateCCSequence(klines1h);
  const ccs15m = calculateCCSequence(klines15m);

  const stats = {
    oneFlash: { balance: 10000, trades: 0, wins: 0, totalPnl: 0 },
    twoFlash: { balance: 10000, trades: 0, wins: 0, totalPnl: 0 }
  };

  let activeSignals: number[] = [];

  // Find signals
  // Signal: 1H CC < 20 AND 15M CC < 5
  // We scan using 15m timeframe as it's the more granular one
  for (let i = 0; i < klines15m.length; i++) {
    const t = klines15m[i].time;
    if (t < START_DATE) continue;

    // Get 1H CC at this time
    // Find index in klines1h just before or at t
    const hIdx = klines1h.findIndex((k, idx) => k.time <= t && (idx === klines1h.length - 1 || klines1h[idx+1].time > t));
    if (hIdx < 50) continue;
    
    // ccs1h[0] corresponds to klines1h[49]
    const cc1h = ccs1h[hIdx - 49];
    
    // ccs15m[0] corresponds to klines15m[49]
    if (i < 49) continue;
    const cc15m = ccs15m[i - 49];

    if (cc1h < 20 && cc15m < 5) {
      // Avoid cluster signals (cooldown 12 hours)
      const lastSignal = activeSignals[activeSignals.length - 1];
      if (!lastSignal || t - lastSignal > 12 * 3600000) {
        activeSignals.push(t);
      }
    }
  }

  console.log(`\n--- 一擊必閃 (Quick Strike) 模擬報告 ---`);
  console.log(`起始日期: 2026-03-01`);
  console.log(`總信號次數: ${activeSignals.length}`);

  // Simulate Strategy A: Exit at CC 50
  for (const sigTime of activeSignals) {
    const entryPrice = klines15m.find(k => k.time >= sigTime)?.close || 0;
    const sigIdx15 = klines15m.findIndex(k => k.time >= sigTime);
    
    let exitPrice = 0;
    for (let j = sigIdx15 + 1; j < klines15m.length; j++) {
      const cc = ccs15m[j - 49];
      if (cc >= 50) {
        exitPrice = klines15m[j].close;
        break;
      }
    }
    
    if (exitPrice > 0) {
      const pnl = (exitPrice - entryPrice) / entryPrice;
      stats.oneFlash.balance *= (1 + pnl);
      stats.oneFlash.trades++;
      if (pnl > 0) stats.oneFlash.wins++;
    }
  }

  // Simulate Strategy B: Exit at CC 80
  for (const sigTime of activeSignals) {
    const entryPrice = klines15m.find(k => k.time >= sigTime)?.close || 0;
    const sigIdx15 = klines15m.findIndex(k => k.time >= sigTime);
    
    let exitPrice = 0;
    for (let j = sigIdx15 + 1; j < klines15m.length; j++) {
      const cc = ccs15m[j - 49];
      if (cc >= 80) {
        exitPrice = klines15m[j].close;
        break;
      }
      // Stop out if CC drops back to extremely low after initial recovery (fail check)
      // Or if too much time passes (3 days)
      if (klines15m[j].time - sigTime > 72 * 3600000) {
          exitPrice = klines15m[j].close;
          break;
      }
    }
    
    if (exitPrice > 0) {
      const pnl = (exitPrice - entryPrice) / entryPrice;
      stats.twoFlash.balance *= (1 + pnl);
      stats.twoFlash.trades++;
      if (pnl > 0) stats.twoFlash.wins++;
    }
  }

  console.log(`\n[策略 A: 一閃 (回 CC 50 離場)]`);
  console.log(`交易次數: ${stats.oneFlash.trades}`);
  console.log(`勝率: ${(stats.oneFlash.wins / stats.oneFlash.trades * 100).toFixed(2)}%`);
  console.log(`最終餘額: $${stats.oneFlash.balance.toFixed(2)}`);
  console.log(`回報率: ${((stats.oneFlash.balance - 10000) / 100).toFixed(2)}%`);

  console.log(`\n[策略 B: 二閃 (回 CC 80 離場)]`);
  console.log(`交易次數: ${stats.twoFlash.trades}`);
  console.log(`勝率: ${(stats.twoFlash.wins / stats.twoFlash.trades * 100).toFixed(2)}%`);
  console.log(`最終餘額: $${stats.twoFlash.balance.toFixed(2)}`);
  console.log(`回報率: ${((stats.twoFlash.balance - 10000) / 100).toFixed(2)}%`);
}

runSimulation();
