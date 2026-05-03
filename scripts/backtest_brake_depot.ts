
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
    console.error(`Error fetching ${interval}:`, e);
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
    console.log(`Fetched ${all.length}/${total} for ${interval}`);
    await new Promise(r => setTimeout(r, 200));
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
  const raw = ((current - min) / (max - min)) * 100;
  return Math.max(0, Math.min(100, raw));
}

function calculateCC(prices: number[]): { cc: number, velocity: number, accel: number, isBrake: boolean } {
  const cc = getCC(prices);
  const prevCC = getCC(prices.slice(0, -1));
  const p2CC = getCC(prices.slice(0, -2));
  
  const velocity = cc - prevCC;
  const prevVelocity = prevCC - p2CC;
  const accel = velocity - prevVelocity;
  
  const isBrake = (velocity > 0 && accel < 0) || (velocity < 0 && accel > 0);
  
  return { cc, velocity, accel, isBrake };
}

async function runBacktest() {
  const symbol = "BTCUSDT";
  console.log("Starting Backtest for Brake Depot (3 Years)...");
  
  // 3 Years ~ 26300 hours
  const h1 = await fetchLongHistory(symbol, "1h", 27000);
  const h4 = await fetchLongHistory(symbol, "4h", 7000);
  const d1 = await fetchLongHistory(symbol, "1d", 1200);
  
  console.log(`Data Loaded. 1H: ${h1.length}, 4H: ${h4.length}, 1D: ${h1.length}`);
  
  const results = [];
  
  // Window size for CC is 50.
  for (let i = 100; i < h1.length - 72; i++) {
    const time = h1[i].time;
    
    // Get 4H and 1D data at this time
    const subH4 = h4.filter(k => k.time <= time).slice(-60);
    const subD1 = d1.filter(k => k.time <= time).slice(-60);
    const subH1 = h1.slice(i - 100, i + 1);
    
    if (subH4.length < 52 || subD1.length < 52) continue;
    
    const s1 = calculateCC(subH1.map(k => k.close));
    const s4 = calculateCC(subH4.map(k => k.close));
    const sd = calculateCC(subD1.map(k => k.close));
    
    const allStrike = s1.cc <= 12 && s4.cc <= 12 && sd.cc <= 12;
    const isBrake = s1.isBrake;
    
    if (allStrike && isBrake) {
      // Brake Depot Triggered
      const entryPrice = h1[i].close;
      
      // Look forward 24h, 48h, 72h
      const forward = h1.slice(i + 1, i + 73);
      if (forward.length < 72) continue;
      
      const drop24 = (Math.min(...forward.slice(0, 24).map(k => k.low)) - entryPrice) / entryPrice * 100;
      const drop48 = (Math.min(...forward.slice(0, 48).map(k => k.low)) - entryPrice) / entryPrice * 100;
      const drop72 = (Math.min(...forward.slice(0, 72).map(k => k.low)) - entryPrice) / entryPrice * 100;
      
      const maxRecovery = (Math.max(...forward.map(k => k.high)) - entryPrice) / entryPrice * 100;
      
      results.push({
        time: new Date(time).toISOString(),
        price: entryPrice,
        drop24,
        drop48,
        drop72,
        maxRecovery,
        isDrop: drop72 < -1.5 // Significant drop test
      });
      
      // Skip 24 hours to avoid clustering signals
      i += 24; 
    }
  }
  
  if (results.length === 0) {
    console.log("No Brake Depot events found in 3 years.");
    return;
  }
  
  const avgDrop24 = results.reduce((acc, r) => acc + r.drop24, 0) / results.length;
  const avgDrop72 = results.reduce((acc, r) => acc + r.drop72, 0) / results.length;
  const avgRecovery = results.reduce((acc, r) => acc + r.maxRecovery, 0) / results.length;
  const dropProb = (results.filter(r => r.drop72 < -2).length / results.length) * 100;
  
  console.log("\n--- BACKTEST RESULTS ---");
  console.log(`Total Brake Depot Events: ${results.length}`);
  console.log(`Probability of Drop > 2% (within 72h): ${dropProb.toFixed(2)}%`);
  console.log(`Average Max Drop (24h): ${avgDrop24.toFixed(2)}%`);
  console.log(`Average Max Drop (72h): ${avgDrop72.toFixed(2)}%`);
  console.log(`Average Max Recovery (72h): ${avgRecovery.toFixed(2)}%`);
  
  console.log("\nSample Events:");
  results.slice(0, 5).forEach(r => {
    console.log(`${r.time}: Price ${r.price.toFixed(2)}, Max Drop 72h ${r.drop72.toFixed(2)}%`);
  });
}

runBacktest();
