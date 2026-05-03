
import axios from 'axios';
import { calculateCCPSequence } from './src/services/marketService.js';

interface MarketData {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

function getMs(interval: string): number {
  if (interval === '1h') return 3600000;
  if (interval === '1d') return 3600000 * 24;
  return 3600000;
}

async function fetchKlines(symbol: string, interval: string, startTime: number): Promise<MarketData[]> {
  const url = `https://api.binance.com/api/v3/klines`;
  let allData: any[] = [];
  let currentStart = startTime - (100 * getMs(interval)); 

  while (true) {
    const response = await axios.get(url, {
      params: { symbol, interval, startTime: currentStart, limit: 1000 }
    });
    const data = response.data;
    if (data.length === 0) break;
    allData = [...allData, ...data];
    if (data.length < 1000) break;
    currentStart = data[data.length - 1][0] + 1;
    if (allData.length > 5000) break;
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

async function start() {
  const START_DATE = new Date('2026-03-01T00:00:00Z').getTime();
  const klines1h = await fetchKlines('BTCUSDT', '1h', START_DATE);
  const klines1d = await fetchKlines('BTCUSDT', '1d', START_DATE);

  const seq1h = calculateCCPSequence(klines1h);
  const seq1d = calculateCCPSequence(klines1d);

  console.log("--- 物理實驗：優化入場時機 ---");

  const runTest = (enhanced: boolean) => {
    let entryCount = 0;
    let drops: number[] = [];
    
    // seq1h[i] is klines1h[i+50]
    for (let i = 1; i < seq1h.length; i++) {
        const h1 = seq1h[i];
        const h1Time = klines1h[i+50].time;
        if (h1Time < START_DATE) continue;

        const d1 = seq1d.find((s, idx) => {
            const d1Time = klines1d[idx+50].time;
            return d1Time <= h1Time && (idx === seq1d.length - 1 || klines1d[idx+51].time > h1Time);
        });

        const baseMatch = (d1?.cc || 100) >= 15 && (d1?.cc || 100) <= 30 && (h1?.cc || 100) < 30;
        
        let shouldTrigger = baseMatch;
        if (enhanced && baseMatch) {
            const h1Prev = seq1h[i-1];
            // Enhanced: Wait for brake or velocity improvement
            shouldTrigger = h1.isBrake || h1.velocity > h1Prev.velocity;
        }

        if (shouldTrigger) {
            entryCount++;
            const entryPrice = klines1h[i+50].close;
            let lowest = entryPrice;
            for (let j = i + 51; j < Math.min(i + 150, klines1h.length); j++) {
                if (klines1h[j].low < lowest) lowest = klines1h[j].low;
                // exit simulation simplified
                if (klines1h[j].close > entryPrice * 1.025) break; 
            }
            drops.push(((entryPrice - lowest) / entryPrice) * 100);
            
            // Skip until baseMatch is gone 
            while (i < seq1h.length && (d1?.cc || 100) >= 15 && (d1?.cc || 100) <= 30 && (seq1h[i]?.cc || 100) < 30) {
                i++;
            }
        }
    }
    return { entryCount, avgDrop: drops.reduce((a, b) => a + b, 0) / (drops.length || 1), maxDrop: Math.max(...(drops.length ? drops : [0])) };
  };

  const original = runTest(false);
  const optimized = runTest(true);

  console.log(`\n測試目標: 黃金盾 (1D 15-30 + 1H < 30)`);
  console.log(`[原始模式] 入場次數: ${original.entryCount}, 平均續跌: -${original.avgDrop.toFixed(2)}%, 最大續跌: -${original.maxDrop.toFixed(2)}%`);
  console.log(`[優化模式] 入場次數: ${optimized.entryCount}, 平均續跌: -${optimized.avgDrop.toFixed(2)}%, 最大續跌: -${optimized.maxDrop.toFixed(2)}%`);
}

start();
