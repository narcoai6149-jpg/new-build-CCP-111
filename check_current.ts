
import { calculateCCP } from './src/services/marketService';

async function checkCurrent() {
  const symbol = 'BTCUSDT';
  const intervals = ['15m', '30m', '1h'];
  
  for (const interval of intervals) {
    const response = await fetch(`https://api.binance.com/api/v3/klines?symbol=${symbol}&interval=${interval}&limit=100`);
    const data = await response.json();
    const klines = data.map((d: any) => ({
      time: d[0],
      open: parseFloat(d[1]),
      high: parseFloat(d[2]),
      low: parseFloat(d[3]),
      close: parseFloat(d[4]),
      volume: parseFloat(d[5])
    }));
    
    const stats = calculateCCP(klines);
    console.log(`[${interval}] Price: $${stats.price.toFixed(2)} | CC: ${stats.cc.toFixed(2)} | State: ${stats.state}`);
  }
  
  const tickerRes = await fetch('https://api.binance.com/api/v3/ticker/price?symbol=BTCUSDT');
  const tickerData = await tickerRes.json();
  console.log(`\nTicker Price: $${parseFloat(tickerData.price).toLocaleString()}`);
}

checkCurrent();
