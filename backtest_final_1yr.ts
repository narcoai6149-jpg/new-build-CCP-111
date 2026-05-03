
import axios from 'axios';
import { calculateCCP, MarketData } from './src/services/marketService';

async function fetchData(years: number) {
    const symbol = 'BTCUSDT';
    const interval = '4h';
    const totalLimit = 2190 * years; // 2190 periods of 4H in a year
    let allKlines: MarketData[] = [];
    let endTime: number | undefined = undefined;
    const batchSize = 1000;

    console.log(`Fetching ${totalLimit} klines for ${symbol} ${interval}...`);

    while (allKlines.length < totalLimit) {
        const limit = Math.min(batchSize, totalLimit - allKlines.length);
        const url = `https://api.binance.com/api/v3/klines`;
        const params: any = { symbol, interval, limit };
        if (endTime) params.endTime = endTime;

        try {
            const response = await axios.get(url, { params });
            const data = response.data;
            if (!Array.isArray(data) || data.length === 0) break;

            const batch = data.map((d: any) => ({
                time: d[0],
                open: parseFloat(d[1]),
                high: parseFloat(d[2]),
                low: parseFloat(d[3]),
                close: parseFloat(d[4]),
                volume: parseFloat(d[5]),
            }));

            if (endTime) {
                allKlines = [...batch, ...allKlines];
            } else {
                allKlines = batch;
            }

            endTime = batch[0].time - 1;
            if (data.length < limit) break;
            console.log(`  Progress: ${allKlines.length}/${totalLimit}`);
        } catch (e: any) {
            console.error("Fetch error:", e.message);
            break;
        }
    }
    return allKlines;
}

interface Trade {
    entryTime: number;
    exitTime: number | null;
    entryPrice: number;
    exitPrice: number | null;
    profit: number;
    profitPct: number;
    duration: number;
    mode: 'buy' | 'sell';
}

async function runBacktest() {
    const klines = await fetchData(1);
    if (klines.length < 200) return;

    let balance = 10000;
    const trades: Trade[] = [];
    
    // State machine matching App.tsx
    let mode: 'idle' | 'buy' | 'sell' = 'idle';
    let phase = 0;
    let extremeVisited: 'low' | 'high' | null = null;
    let entryPrice = 0;
    let entryTime = 0;
    const COOLING_PERIOD = 4 * 3600 * 1000; // 4 hours cooling
    let lastCloseTime = 0;

    for (let i = 100; i < klines.length; i++) {
        const subKlines = klines.slice(0, i + 1);
        const stats = calculateCCP(subKlines, '4h'); 
        const pa = stats.paCC;
        const now = klines[i].time;
        const price = stats.price;

        const inCooling = lastCloseTime && (now - lastCloseTime < COOLING_PERIOD);

        // 1. Visit Extreme
        if (pa < 5) extremeVisited = 'low';
        if (pa > 95) extremeVisited = 'high';

        // 2. Trigger Logic
        if (mode === 'idle' && !inCooling) {
            // [Phase 1] Buy Entry (Bottom -> Neutral)
            if (extremeVisited === 'low' && pa >= 35 && pa <= 45) {
                mode = 'buy';
                phase = 1;
                entryPrice = price;
                entryTime = now;
                extremeVisited = null;
            }
            // [Phase 1] Sell Entry (Top -> Neutral) - Right side selling
            else if (extremeVisited === 'high' && pa >= 55 && pa <= 85) {
                mode = 'sell';
                phase = 3; 
                entryPrice = price;
                entryTime = now;
                extremeVisited = null;
            }
        }
        else if (mode === 'buy') {
            // [Phase 1 -> 2] Cross 50
            if (phase === 1 && pa > 50) {
                phase = 2;
            }
            // [Phase 2 -> 3] Exit at 70
            if (pa >= 70) {
                const profitPct = (price - entryPrice) / entryPrice;
                const profit = balance * profitPct;
                balance += profit;
                
                trades.push({
                    entryTime,
                    exitTime: now,
                    entryPrice,
                    exitPrice: price,
                    profit,
                    profitPct: profitPct * 100,
                    duration: (now - entryTime) / (3600 * 1000),
                    mode: 'buy'
                });
                
                mode = 'idle';
                phase = 0;
                lastCloseTime = now;
            }
            // Optional: Stop Loss logic for backtest robustness? 
            // In theory Emotional Pivot doesn't use hard stops but relies on "Extreme Visited" reset.
            // Let's add a basic 5% emergency stop for real-world simulation
            else if ((entryPrice - price) / entryPrice > 0.05) {
                const profitPct = (price - entryPrice) / entryPrice;
                const profit = balance * profitPct;
                balance += profit;
                trades.push({
                    entryTime,
                    exitTime: now,
                    entryPrice,
                    exitPrice: price,
                    profit,
                    profitPct: profitPct * 100,
                    duration: (now - entryTime) / (3600 * 1000),
                    mode: 'buy'
                });
                mode = 'idle';
                phase = 0;
                lastCloseTime = now;
            }
        }
        else if (mode === 'sell') {
            // [Phase 3 -> 2] Cross 50
            if (phase === 3 && pa < 50) {
                phase = 2;
            }
            // [Phase 2 -> 1] Exit at 30
            if (pa <= 30) {
                const profitPct = (entryPrice - price) / entryPrice;
                const profit = balance * profitPct;
                balance += profit;
                
                trades.push({
                    entryTime,
                    exitTime: now,
                    entryPrice,
                    exitPrice: price,
                    profit,
                    profitPct: profitPct * 100,
                    duration: (now - entryTime) / (3600 * 1000),
                    mode: 'sell'
                });
                
                mode = 'idle';
                phase = 0;
                lastCloseTime = now;
            }
            else if ((price - entryPrice) / entryPrice > 0.05) {
                const profitPct = (entryPrice - price) / entryPrice;
                const profit = balance * profitPct;
                balance += profit;
                trades.push({
                    entryTime,
                    exitTime: now,
                    entryPrice,
                    exitPrice: price,
                    profit,
                    profitPct: profitPct * 100,
                    duration: (now - entryTime) / (3600 * 1000),
                    mode: 'sell'
                });
                mode = 'idle';
                phase = 0;
                lastCloseTime = now;
            }
        }
    }

    console.log("\n--- Emotional Pivot Theory (1-2-3 Lifecycle) 1-Year Backtest ---");
    console.log(`Starting Capital: $10,000`);
    console.log(`Ending Balance: $${balance.toFixed(2)}`);
    console.log(`Total Profit: $${(balance - 10000).toFixed(2)} (${((balance-10000)/100).toFixed(2)}%)`);
    console.log(`Total Trades: ${trades.length}`);
    console.log(`Trades Per Month: ${(trades.length / 12).toFixed(1)}`);
    console.log(`Win Rate: ${((trades.filter(t => t.profit > 0).length / trades.length) * 100).toFixed(2)}%`);
    console.log(`Avg Profit Per Trade: ${(trades.reduce((a, b) => a + b.profitPct, 0) / trades.length).toFixed(2)}%`);
    console.log(`Avg Duration: ${(trades.reduce((a, b) => a + b.duration, 0) / trades.length).toFixed(1)} hours`);

    console.log("\n--- Last 5 Trades ---");
    trades.slice(-5).forEach(t => {
        console.log(`${new Date(t.exitTime!).toLocaleDateString()} | ${t.mode.toUpperCase()} | Entry: $${t.entryPrice.toFixed(0)} | Exit: $${t.exitPrice!.toFixed(0)} | Profit: ${t.profitPct.toFixed(2)}%`);
    });
}

runBacktest();
