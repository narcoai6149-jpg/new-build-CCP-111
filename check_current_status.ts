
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

async function fetchLatestKlines(symbol: string, interval: string, limit: number = 100): Promise<MarketData[]> {
  const url = `https://api.binance.com/api/v3/klines`;
  const response = await axios.get(url, {
    params: { symbol, interval, limit }
  });
  return response.data.map((d: any) => ({
    time: d[0],
    open: parseFloat(d[1]),
    high: parseFloat(d[2]),
    low: parseFloat(d[3]),
    close: parseFloat(d[4]),
    volume: parseFloat(d[5]),
  }));
}

async function start() {
  console.log("正在掃描當前市場即時情緒 (BTCUSDT)...");
  
  const d1Klines = await fetchLatestKlines('BTCUSDT', '1d', 100);
  const h1Klines = await fetchLatestKlines('BTCUSDT', '1h', 100);
  
  const d1Seq = calculateCCPSequence(d1Klines);
  const h1Seq = calculateCCPSequence(h1Klines);

  const currentD1 = d1Seq[d1Seq.length - 1];
  const currentH1 = h1Seq[h1Seq.length - 1];

  console.log(`\n--- [即時情緒狀態] ---`);
  console.log(`1D CC: ${currentD1.cc.toFixed(2)}`);
  console.log(`1H CC: ${currentH1.cc.toFixed(2)}`);
  console.log(`當前價格: $${currentD1.price.toLocaleString()}`);

  if (currentD1.cc > 80) {
    console.log("\n診斷: 市場正處於高位情緒區 (Alert/Peak)。「戰術收割」的最佳買點確實偏遠，現在是持倉獲利或獲利了結的觀察點。");
  } else if (currentD1.cc < 30) {
    console.log("\n診斷: 市場正處於低位情緒區 (Attack/Moat)。你沒有錯過，此時正是佈局「戰略收割」的時機！");
  } else {
    console.log("\n診斷: 市場處於中性區 (Neutral)。上一波大底的收割期已過半，下一波大底尚未成形。");
  }
}

start();
