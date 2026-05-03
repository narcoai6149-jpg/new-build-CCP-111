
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
  if (interval === '30m') return 1800000;
  if (interval === '1h') return 3600000;
  if (interval === '4h') return 3600000 * 4;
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
    if (allData.length > 30000) break;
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
  const klines15m = await fetchKlines('BTCUSDT', '15m', START_DATE);
  const klines30m = await fetchKlines('BTCUSDT', '30m', START_DATE);
  const klines1h = await fetchKlines('BTCUSDT', '1h', START_DATE);
  const klines4h = await fetchKlines('BTCUSDT', '4h', START_DATE);
  const klines1d = await fetchKlines('BTCUSDT', '1d', START_DATE);

  const seq15m = calculateCCPSequence(klines15m);
  const seq30m = calculateCCPSequence(klines30m);
  const seq1h = calculateCCPSequence(klines1h);
  const seq4h = calculateCCPSequence(klines4h);
  const seq1d = calculateCCPSequence(klines1d);

  const warriors = [
    { 
      name: '一擊必閃 (Quick Strike)', 
      buy: (t: number) => {
          const s1 = seq1h.find(s => klines1h[seq1h.indexOf(s)+50].time <= t && (seq1h.indexOf(s) === seq1h.length-1 || klines1h[seq1h.indexOf(s)+51].time > t));
          const s2 = seq15m.find(s => klines15m[seq15m.indexOf(s)+50].time <= t && (seq15m.indexOf(s) === seq15m.length-1 || klines15m[seq15m.indexOf(s)+51].time > t));
          return (s1?.cc || 100) < 20 && (s2?.cc || 100) < 5;
      },
      sell: (t: number) => {
          const s1 = seq1h.find(s => klines1h[seq1h.indexOf(s)+50].time <= t && (seq1h.indexOf(s) === seq1h.length-1 || klines1h[seq1h.indexOf(s)+51].time > t));
          const s2 = seq15m.find(s => klines15m[seq15m.indexOf(s)+50].time <= t && (seq15m.indexOf(s) === seq15m.length-1 || klines15m[seq15m.indexOf(s)+51].time > t));
          return (s1?.cc || 0) > 50 || (s2?.cc || 0) > 80;
      },
      spec: '1H < 20 + 15M < 5 / 1H > 50 or 15M > 80'
    },
    { 
      name: '狂暴戰士 (Berserker)', 
      buy: (t: number) => {
          const s1 = seq1h.find(s => klines1h[seq1h.indexOf(s)+50].time <= t && (seq1h.indexOf(s) === seq1h.length-1 || klines1h[seq1h.indexOf(s)+51].time > t));
          const s2 = seq30m.find(s => klines30m[seq30m.indexOf(s)+50].time <= t && (seq30m.indexOf(s) === seq30m.length-1 || klines30m[seq30m.indexOf(s)+51].time > t));
          return (s1?.cc || 100) < 30 && (s2?.cc || 100) < 5;
      },
      sell: (t: number) => {
          const s1 = seq1h.find(s => klines1h[seq1h.indexOf(s)+50].time <= t && (seq1h.indexOf(s) === seq1h.length-1 || klines1h[seq1h.indexOf(s)+51].time > t));
          const s2 = seq30m.find(s => klines30m[seq30m.indexOf(s)+50].time <= t && (seq30m.indexOf(s) === seq30m.length-1 || klines30m[seq30m.indexOf(s)+51].time > t));
          return (s1?.cc || 0) > 80 && (s2?.cc || 0) > 90;
      },
      spec: '1H < 30 + 30M < 5 / 1H > 80 + 30M > 90'
    },
    { 
      name: '常規戰士 (Soldier)', 
      buy: (t: number) => {
          const s1 = seq4h.find(s => klines4h[seq4h.indexOf(s)+50].time <= t && (seq4h.indexOf(s) === seq4h.length-1 || klines4h[seq4h.indexOf(s)+51].time > t));
          const s2 = seq1h.find(s => klines1h[seq1h.indexOf(s)+50].time <= t && (seq1h.indexOf(s) === seq1h.length-1 || klines1h[seq1h.indexOf(s)+51].time > t));
          return (s1?.cc || 100) < 20 && (s2?.cc || 100) < 20;
      },
      sell: (t: number) => {
          const s1 = seq4h.find(s => klines4h[seq4h.indexOf(s)+50].time <= t && (seq4h.indexOf(s) === seq4h.length-1 || klines4h[seq4h.indexOf(s)+51].time > t));
          const s2 = seq1h.find(s => klines1h[seq1h.indexOf(s)+50].time <= t && (seq1h.indexOf(s) === seq1h.length-1 || klines1h[seq1h.indexOf(s)+51].time > t));
          return (s1?.cc || 0) > 85 && (s2?.cc || 0) > 80;
      },
      spec: '4H < 20 + 1H < 20 / 4H > 85 + 1H > 80'
    },
    { 
      name: '狙擊刺客 (Assassin)', 
      buy: (t: number) => {
          const s1 = seq4h.find(s => klines4h[seq4h.indexOf(s)+50].time <= t && (seq4h.indexOf(s) === seq4h.length-1 || klines4h[seq4h.indexOf(s)+51].time > t));
          const s2 = seq1h.find(s => klines1h[seq1h.indexOf(s)+50].time <= t && (seq1h.indexOf(s) === seq1h.length-1 || klines1h[seq1h.indexOf(s)+51].time > t));
          return (s1?.cc || 100) < 20 && (s2?.cc || 100) < 15;
      },
      sell: (t: number) => {
          const s1 = seq4h.find(s => klines4h[seq4h.indexOf(s)+50].time <= t && (seq4h.indexOf(s) === seq4h.length-1 || klines4h[seq4h.indexOf(s)+51].time > t));
          const s2 = seq1h.find(s => klines1h[seq1h.indexOf(s)+50].time <= t && (seq1h.indexOf(s) === seq1h.length-1 || klines1h[seq1h.indexOf(s)+51].time > t));
          return (s1?.cc || 0) > 88 && (s2?.cc || 0) > 85;
      },
      spec: '4H < 20 + 1H < 15 / 4H > 88 + 1H > 85'
    },
    { 
      name: '黃金盾 (Golden Shield)', 
      buy: (t: number) => {
          const s1 = seq1d.find(s => klines1d[seq1d.indexOf(s)+50].time <= t && (seq1d.indexOf(s) === seq1d.length-1 || klines1d[seq1d.indexOf(s)+51].time > t));
          const s2 = seq1h.find(s => klines1h[seq1h.indexOf(s)+50].time <= t && (seq1h.indexOf(s) === seq1h.length-1 || klines1h[seq1h.indexOf(s)+51].time > t));
          return (s1?.cc || 100) >= 15 && (s1?.cc || 100) <= 30 && (s2?.cc || 100) < 30;
      },
      sell: (t: number) => {
          const s1 = seq1d.find(s => klines1d[seq1d.indexOf(s)+50].time <= t && (seq1d.indexOf(s) === seq1d.length-1 || klines1d[seq1d.indexOf(s)+51].time > t));
          return (s1?.cc || 0) > 90;
      },
      spec: '1D 15-30 + 1H < 30 / 1D > 90'
    }
  ];

  console.log(`--- 四大戰士物理效能分析報告 (自 2026-03-01) ---`);

  for (const warrior of warriors) {
    let entryCount = 0;
    let reboundCount = 0;
    let sellReachedCount = 0;
    let isActive = false;
    let entryPrice = 0;
    let minPriceInWindow = Infinity;
    let entryTime = 0;
    
    let totalHoldingTime = 0;
    let completedTrades = 0;
    
    // Scan by hourly intervals for consistency
    for (let i = 0; i < klines1h.length; i++) {
        const t = klines1h[i].time;
        if (t < START_DATE) continue;
        
        if (!isActive) {
            // Check for entry
            if (warrior.buy(t)) {
                isActive = true;
                entryCount++;
                entryPrice = klines1h[i].close;
                entryTime = t;
                minPriceInWindow = entryPrice;
                
                // Track forward for rebound and sell
                let hasRebounded = false;
                let hasReachedSell = false;
                
                for (let j = i + 1; j < Math.min(i + 1000, klines1h.length); j++) {
                    const futureT = klines1h[j].time;
                    const futurePrice = klines1h[j].close;
                    
                    if (!hasRebounded && (futurePrice - entryPrice) / entryPrice >= 0.025) {
                        hasRebounded = true;
                    }
                    if (warrior.sell(futureT)) {
                        hasReachedSell = true;
                        totalHoldingTime += (futureT - entryTime);
                        completedTrades++;
                        break;
                    }
                }
                
                if (hasRebounded) reboundCount++;
                if (hasReachedSell) sellReachedCount++;
                
                // Move index forward to avoid repeated signals within the same entry "event"
                // Simple cooldown: wait until buy conditions are NOT met
                while (i < klines1h.length && warrior.buy(klines1h[i].time)) {
                    i++;
                }
            }
        } else {
            isActive = false; // Reset to allow next signal detection after the while loop skip
        }
    }

    console.log(`\n[${warrior.name}]`);
    console.log(`條件: ${warrior.spec}`);
    console.log(`成功入場次數: ${entryCount}`);
    console.log(`入場勝率 (2.5%+ 反彈): ${(reboundCount / entryCount * 100).toFixed(2)}%`);
    console.log(`波段全吃率 (升上警戒區): ${(sellReachedCount / entryCount * 100).toFixed(2)}%`);
    const avgDays = completedTrades > 0 ? (totalHoldingTime / completedTrades / (1000 * 60 * 60 * 24)).toFixed(1) : 'N/A';
    const avgHours = completedTrades > 0 ? (totalHoldingTime / completedTrades / (1000 * 60 * 60)).toFixed(1) : 'N/A';
    console.log(`平均持倉時間: ${avgDays} 天 (${avgHours} 小時)`);
  }
}

start();
