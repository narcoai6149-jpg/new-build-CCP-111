
import { fetchKlines, calculateCCP } from './src/services/marketService';

async function checkAll() {
  const symbol = 'BTCUSDT';
  const timeframes = ['30m', '1h', '4h', '1d'];
  
  console.log('--- Multi-Timeframe Diagnostic ---');
  for (const tf of timeframes) {
    const url = `https://api.binance.com/api/v3/klines?symbol=${symbol}&interval=${tf}&limit=100`;
    const response = await fetch(url);
    const data = await response.json();
    const klines = data.map((d: any) => ({
      time: d[0],
      open: parseFloat(d[1]),
      high: parseFloat(d[2]),
      low: parseFloat(d[3]),
      close: parseFloat(d[4]),
      volume: parseFloat(d[5]),
    }));
    
    const stats = calculateCCP(klines);
    console.log(`[${tf}] CC: ${stats.cc.toFixed(2)} | Velocity: ${stats.velocity.toFixed(3)} | State: ${stats.state}`);
  }
}

checkAll();
