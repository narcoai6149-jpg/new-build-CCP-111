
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
  if (interval === '15m') return 900000;
  if (interval === '30m') return 1800000;
  if (interval === '1h') return 3600000;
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
  
  // A: Specific counts
  console.log("--- 部分 A: 指定區間發動次數 ---");
  const tfs = ['1h', '4h', '1d'];
  const targets = [
    { tf: '1d', min: 5, max: 15, label: '1D CC 5-15' },
    { tf: '4h', min: 0, max: 5, label: '4H CC < 5' },
    { tf: '1d', min: 15, max: 30, label: '1D CC 15-30' },
  ];

  for (const t of targets) {
    const klines = await fetchKlinesSince('BTCUSDT', t.tf, START_DATE);
    const sequence = calculateCCPSequence(klines);
    const count = sequence.filter(s => s.cc >= t.min && s.cc < t.max).length;
    console.log(`${t.label}: ${count} 次`);
  }

  // B: Top 3 Frequency triggers
  console.log("\n--- 部分 B: 總次數最高的頭 3 名 (任何 CC 區間) ---");
  const allTfs = ['15m', '30m', '1h', '4h', '1d'];
  const results: { tf: string, zone: string, count: number }[] = [];

  for (const tf of allTfs) {
    const klines = await fetchKlinesSince('BTCUSDT', tf, START_DATE);
    const sequence = calculateCCPSequence(klines);
    
    const bins = {
        'CC < 5': sequence.filter(s => s.cc < 5).length,
        'CC 5-20': sequence.filter(s => s.cc >= 5 && s.cc < 20).length,
        'CC 20-30': sequence.filter(s => s.cc >= 20 && s.cc < 30).length,
        'CC 80-95': sequence.filter(s => s.cc >= 80 && s.cc < 95).length,
        'CC > 95': sequence.filter(s => s.cc >= 95).length
    };

    Object.entries(bins).forEach(([zone, count]) => {
        results.push({ tf, zone, count });
    });
  }

  results.sort((a, b) => b.count - a.count);
  results.slice(0, 3).forEach((r, idx) => {
    console.log(`第 ${idx+1} 名: ${r.tf.toUpperCase()} ${r.zone} -> ${r.count} 次`);
  });
}

start();
