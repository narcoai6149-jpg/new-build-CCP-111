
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
      mid: (t: number) => {
          const s1 = seq1h.find(s => klines1h[seq1h.indexOf(s)+50].time <= t && (seq1h.indexOf(s) === seq1h.length-1 || klines1h[seq1h.indexOf(s)+51].time > t));
          return (s1?.cc || 0) >= 45 && (s1?.cc || 0) <= 55;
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
      mid: (t: number) => {
          const s1 = seq4h.find(s => klines4h[seq4h.indexOf(s)+50].time <= t && (seq4h.indexOf(s) === seq4h.length-1 || klines4h[seq4h.indexOf(s)+51].time > t));
          return (s1?.cc || 0) >= 45 && (s1?.cc || 0) <= 55;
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
      mid: (t: number) => {
          const s1 = seq4h.find(s => klines4h[seq4h.indexOf(s)+50].time <= t && (seq4h.indexOf(s) === seq4h.length-1 || klines4h[seq4h.indexOf(s)+51].time > t));
          return (s1?.cc || 0) >= 45 && (s1?.cc || 0) <= 55;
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
      mid: (t: number) => {
          const s1 = seq1d.find(s => klines1d[seq1d.indexOf(s)+50].time <= t && (seq1d.indexOf(s) === seq1d.length-1 || klines1d[seq1d.indexOf(s)+51].time > t));
          return (s1?.cc || 0) >= 45 && (s1?.cc || 0) <= 55;
      },
      sell: (t: number) => {
          const s1 = seq1d.find(s => klines1d[seq1d.indexOf(s)+50].time <= t && (seq1d.indexOf(s) === seq1d.length-1 || klines1d[seq1d.indexOf(s)+51].time > t));
          return (s1?.cc || 0) > 90;
      }
    }
  ];

  console.log(`--- [四大戰士] 續跌與壓力測試報告 (自 2026-03-01) ---`);

  for (const warrior of warriors) {
    let entryCount = 0;
    let dropCount = 0; // Entries that fell further (> 0.5%)
    let dropReturnMid = 0; // Fell further but returned to CC 50
    let dropReturnAlert = 0; // Fell further but returned to Sell Alert conditions

    for (let i = 0; i < klines1h.length; i++) {
        const t = klines1h[i].time;
        if (t < START_DATE) continue;
        
        if (warrior.buy(t)) {
            entryCount++;
            const entryPrice = klines1h[i].close;
            let droppedFurther = false;
            let currentMin = entryPrice;
            
            let reachedMid = false;
            let reachedAlert = false;
            
            // Look forward for 20 days max (approx 500 hours)
            for (let j = i + 1; j < Math.min(i + 500, klines1h.length); j++) {
                const futureT = klines1h[j].time;
                const futurePrice = klines1h[j].close;
                
                if (futurePrice < currentMin) currentMin = futurePrice;
                if (entryPrice - futurePrice > entryPrice * 0.005) { // meaningful drop > 0.5%
                    droppedFurther = true;
                }
                
                if (!reachedMid && warrior.mid(futureT)) reachedMid = true;
                if (!reachedAlert && warrior.sell(futureT)) {
                    reachedAlert = true;
                    break; 
                }
            }
            
            if (droppedFurther) {
                dropCount++;
                if (reachedMid) dropReturnMid++;
                if (reachedAlert) dropReturnAlert++;
            }

            // Skip current event
            while (i < klines1h.length && warrior.buy(klines1h[i].time)) {
                i++;
            }
        }
    }

    console.log(`\n[${warrior.name}]`);
    console.log(`總入場次數: ${entryCount}`);
    console.log(`入場後續跌次數 (>0.5%): ${dropCount} (${(dropCount/entryCount*100).toFixed(1)}%)`);
    console.log(`└─ 續跌後返回「中間區 (CC 50)」: ${dropReturnMid} 次`);
    console.log(`└─ 續跌後返回「警戒區 (獲利)」: ${dropReturnAlert} 次`);
    const recoveryRate = dropCount > 0 ? (dropReturnAlert / dropCount * 100).toFixed(1) : "100";
    console.log(`續跌恢復獲利比率: ${recoveryRate}%`);
  }
}

start();
