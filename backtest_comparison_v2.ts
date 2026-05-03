
import axios from 'axios';
import { calculateCCP, MarketData } from './src/services/marketService';

async function fetchData(years: number) {
    const symbol = 'BTCUSDT';
    const interval = '4h';
    const totalLimit = 2190 * years;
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
    mode: 'buy' | 'sell';
}

function runSim(klines: MarketData[], config: { buyWindow: [number, number], sellWindow: [number, number] }) {
    let balance = 10000;
    const trades: Trade[] = [];
    let mode: 'idle' | 'buy' | 'sell' = 'idle';
    let phase = 0;
    let extremeVisited: 'low' | 'high' | null = null;
    let entryPrice = 0;
    let entryTime = 0;
    const COOLING = 4 * 3600 * 1000;
    let lastClose = 0;

    for (let i = 100; i < klines.length; i++) {
        const subKlines = klines.slice(0, i + 1);
        const stats = calculateCCP(subKlines, '4h');
        const pa = stats.paCC;
        const now = klines[i].time;
        const price = stats.price;

        if (pa < 5) extremeVisited = 'low';
        if (pa > 95) extremeVisited = 'high';

        const inCooling = lastClose && (now - lastClose < COOLING);

        if (mode === 'idle' && !inCooling) {
            if (extremeVisited === 'low' && pa >= config.buyWindow[0] && pa <= config.buyWindow[1]) {
                mode = 'buy';
                phase = 1;
                entryPrice = price;
                entryTime = now;
                extremeVisited = null;
            } else if (extremeVisited === 'high' && pa >= config.sellWindow[0] && pa <= config.sellWindow[1]) {
                mode = 'sell';
                phase = 3;
                entryPrice = price;
                entryTime = now;
                extremeVisited = null;
            }
        } else if (mode === 'buy') {
            if (pa > 50) phase = 2;
            if (pa >= 70 || (entryPrice - price) / entryPrice > 0.05) {
                const profitPct = (price - entryPrice) / entryPrice;
                balance += balance * profitPct;
                trades.push({ entryTime, exitTime: now, entryPrice, exitPrice: price, profit: balance * profitPct, profitPct: profitPct * 100, mode: 'buy' });
                mode = 'idle'; phase = 0; lastClose = now;
            }
        } else if (mode === 'sell') {
            if (pa < 50) phase = 2;
            if (pa <= 30 || (price - entryPrice) / entryPrice > 0.05) {
                const profitPct = (entryPrice - price) / entryPrice;
                balance += balance * profitPct;
                trades.push({ entryTime, exitTime: now, entryPrice, exitPrice: price, profit: balance * profitPct, profitPct: profitPct * 100, mode: 'sell' });
                mode = 'idle'; phase = 0; lastClose = now;
            }
        }
    }
    return { balance, trades };
}

async function main() {
    const klines = await fetchData(1);
    
    console.log("\n--- Comparison Report (4H Timeframe, 1 Year) ---");
    
    // Baseline (Current)
    const baseline = runSim(klines, { buyWindow: [35, 45], sellWindow: [55, 85] });
    console.log("\n[Baseline Logic: Buy 35-45, Sell 55-85]");
    console.log(`Final Balance: $${baseline.balance.toFixed(2)} (${((baseline.balance-10000)/100).toFixed(2)}%)`);
    console.log(`Total Trades: ${baseline.trades.length}`);
    console.log(`Win Rate: ${((baseline.trades.filter(t => t.profitPct > 0).length / baseline.trades.length) * 100).toFixed(2)}%`);

    // Proposed
    const proposed = runSim(klines, { buyWindow: [25, 35], sellWindow: [65, 85] });
    console.log("\n[Proposed Logic: Buy 25-35, Sell 65-85]");
    console.log(`Final Balance: $${proposed.balance.toFixed(2)} (${((proposed.balance-10000)/100).toFixed(2)}%)`);
    console.log(`Total Trades: ${proposed.trades.length}`);
    console.log(`Win Rate: ${((proposed.trades.filter(t => t.profitPct > 0).length / proposed.trades.length) * 100).toFixed(2)}%`);
    
    const diff = proposed.balance - baseline.balance;
    console.log(`\nDifference: $${diff.toFixed(2)} (${(diff/100).toFixed(2)}%)`);
}

main();
