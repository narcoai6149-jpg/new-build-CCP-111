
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
  if (interval === '4h') return 3600000 * 4;
  if (interval === '1d') return 3600000 * 24;
  return 3600000;
}

async function fetchKlinesSince(symbol: string, interval: string, startTime: number): Promise<MarketData[]> {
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
  
  console.log("正在分析雙重時區共振 (1D CC 15-30 + 4H CC < 5) 的重合概率...");
  
  const d1Klines = await fetchKlinesSince('BTCUSDT', '1d', START_DATE);
  const h4Klines = await fetchKlinesSince('BTCUSDT', '4h', START_DATE);
  
  const d1Seq = calculateCCPSequence(d1Klines);
  const h4Seq = calculateCCPSequence(h4Klines);

  let overlaps = 0;
  let totalH4Units = 0;

  // We iterate through 4H intervals
  for (let j = 0; j < h4Seq.length; j++) {
    const currentTime = h4Klines[j + 50].time;
    if (currentTime < START_DATE) continue;
    
    totalH4Units++;

    // Find corresponding 1D state
    const d1State = d1Seq.find((s, idx) => {
        const d1Time = d1Klines[idx+50].time;
        return d1Time <= currentTime && (idx === d1Seq.length - 1 || d1Klines[idx+51].time > currentTime);
    });

    if (d1State && d1State.cc >= 15 && d1State.cc < 30) {
        const h4State = h4Seq[j];
        if (h4State.cc < 5) {
            overlaps++;
        }
    }
  }

  console.log(`\n--- 物理共振分析結果 ---`);
  console.log(`總觀測時間 (4H 為單位): ${totalH4Units} 個`);
  console.log(`1D CC 15-30 與 4H CC < 5 同時發生的次數: ${overlaps} 次`);
  console.log(`重合機率 (相對於總時間): ${(overlaps / totalH4Units * 100).toFixed(2)}%`);
}

start();
