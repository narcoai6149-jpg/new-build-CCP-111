
import { fetchKlines, calculateCCP } from '../src/services/marketService';
import fs from 'fs';
import path from 'path';

async function monitor() {
  const symbol = 'BTCUSDT';
  const timeframes = ['30m', '1h', '4h'];
  const timestamp = new Date().toISOString();
  let logEntry = `--- Monitoring Log: ${timestamp} ---\n`;

  for (const tf of timeframes) {
    try {
      // Use absolute URL for node environment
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
      logEntry += `[${tf}] Price: ${stats.price.toFixed(2)} | CC: ${stats.cc.toFixed(2)} | INX: ${stats.cycleIndex.toFixed(2)} | State: ${stats.state} | Pressing: ${stats.isPressing}\n`;
    } catch (error) {
      logEntry += `[${tf}] Error: ${error instanceof Error ? error.message : String(error)}\n`;
    }
  }

  logEntry += '\n';
  const logPath = path.join(process.cwd(), 'market_monitor.log');
  fs.appendFileSync(logPath, logEntry);
  console.log(`Logged stats for ${timestamp}`);
}

monitor();
