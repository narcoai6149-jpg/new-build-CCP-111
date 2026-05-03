
import { calculateCCP } from './src/services/marketService';

async function analyzeEvent() {
  const symbol = 'BTCUSDT';
  const interval = '30m';
  const limit = 400;
  
  console.log(`Fetching ${limit} klines for ${symbol} ${interval} from Binance...`);
  const response = await fetch(`https://api.binance.com/api/v3/klines?symbol=${symbol}&interval=${interval}&limit=${limit}`);
  const data = await response.json();
  
  const klines = data.map((d: any) => ({
    time: d[0],
    open: parseFloat(d[1]),
    high: parseFloat(d[2]),
    low: parseFloat(d[3]),
    close: parseFloat(d[4]),
    volume: parseFloat(d[5])
  }));
  
  const history = [];
  const window = 50;
  
  for (let i = window; i < klines.length; i++) {
    const subKlines = klines.slice(0, i + 1);
    const stats = calculateCCP(subKlines);
    const dateObj = new Date(klines[i].time);
    const time = dateObj.toLocaleString('zh-HK', { 
      month: 'numeric', 
      day: 'numeric', 
      hour: '2-digit', 
      minute: '2-digit',
      hour12: true 
    });
    
    history.push({
      time,
      rawTime: klines[i].time,
      price: stats.price,
      cc: stats.cc,
      velocity: stats.velocity,
      accel: stats.accel,
      state: stats.state,
      isPressing: stats.isPressing,
      isBrake: stats.isBrake
    });
  }

  console.log("\n--- April 13th & 14th Analysis ---");
  history.forEach(h => {
    const d = new Date(h.rawTime);
    const month = d.getUTCMonth() + 1;
    const date = d.getUTCDate();
    
    if (month === 4 && (date === 13 || date === 14)) {
      const pressMark = h.isPressing ? ' [PRESS]' : '';
      const brakeMark = h.isBrake ? ' [BRAKE/GREEN]' : '';
      const revMark = h.state === 'Reversal' ? ' [!!! REV !!!]' : '';
      console.log(`${h.time} | Price: $${h.price.toFixed(2)} | CC: ${h.cc.toFixed(2).padStart(6)} | Velocity: ${h.velocity.toFixed(3).padStart(7)} | Accel: ${h.accel.toFixed(3).padStart(7)} | State: ${h.state.padEnd(10)}${pressMark}${brakeMark}${revMark}`);
    }
  });
}

analyzeEvent();
