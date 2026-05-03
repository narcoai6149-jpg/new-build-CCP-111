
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
  const klines30m = await fetchKlines('BTCUSDT', '30m', START_DATE);
  const klines1h = await fetchKlines('BTCUSDT', '1h', START_DATE);
  const klines4h = await fetchKlines('BTCUSDT', '4h', START_DATE);
  const klines1d = await fetchKlines('BTCUSDT', '1d', START_DATE);

  const seq30m = calculateCCPSequence(klines30m);
  const seq1h = calculateCCPSequence(klines1h);
  const seq4h = calculateCCPSequence(klines4h);
  const seq1d = calculateCCPSequence(klines1d);

  const warriors = [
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
      }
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
      }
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
      }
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
      }
    }
  ];

  console.log(`--- [四大戰士] 持倉時間週期分析報告 (自 2026-03-01) ---`);

  for (const warrior of warriors) {
    let durations: number[] = [];
    let entryCount = 0;

    for (let i = 0; i < klines1h.length; i++) {
        const t = klines1h[i].time;
        if (t < START_DATE) continue;
        
        if (warrior.buy(t)) {
            entryCount++;
            let foundSell = false;
            
            for (let j = i + 1; j < Math.min(i + 1000, klines1h.length); j++) {
                if (warrior.sell(klines1h[j].time)) {
                    durations.push((klines1h[j].time - t) / (1000 * 60 * 60 * 24)); // Days
                    foundSell = true;
                    // Skip to sell time to find next independent signal
                    i = j;
                    break;
                }
            }
            if (!foundSell) {
                // Still holding
            }
        }
    }

    const avgTime = durations.length > 0 ? (durations.reduce((a, b) => a + b, 0) / durations.length).toFixed(2) : "N/A";
    const minTime = durations.length > 0 ? Math.min(...durations).toFixed(2) : "N/A";
    const maxTime = durations.length > 0 ? Math.max(...durations).toFixed(2) : "N/A";

    console.log(`\n[${warrior.name}]`);
    console.log(`完成收割週期次數: ${durations.length}`);
    console.log(`平均持倉天數: ${avgTime} 天`);
    console.log(`最短收割天數: ${minTime} 天`);
    console.log(`最長收割天數: ${maxTime} 天`);
    if (entryCount > durations.length) {
        console.log(`目前仍在持倉中: ${entryCount - durations.length} 次`);
    }
  }
}

start();
