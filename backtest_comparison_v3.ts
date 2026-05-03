
import axios from 'axios';
import { calculateCCP, MarketData } from './src/services/marketService';

async function fetchData(years: number) {
    const symbol = 'BTCUSDT';
    const interval = '4h';
    const totalLimit = 2190 * years;
    let allKlines: MarketData[] = [];
    let endTime: number | undefined = undefined;
    const batchSize = 1000;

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
            if (endTime) allKlines = [...batch, ...allKlines];
            else allKlines = batch;
            endTime = batch[0].time - 1;
        } catch (e: any) { break; }
    }
    return allKlines;
}

interface Trade {
    profitPct: number;
}

function runSim(klines: MarketData[], config: { buyWindow: [number, number], sellWindow: [number, number], needExtreme: boolean }) {
    let balance = 10000;
    const trades: Trade[] = [];
    let mode: 'idle' | 'buy' | 'sell' = 'idle';
    let extremeVisited: 'low' | 'high' | null = null;
    let entryPrice = 0;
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
            const extremeCheckBuy = config.needExtreme ? extremeVisited === 'low' : true;
            const extremeCheckSell = config.needExtreme ? extremeVisited === 'high' : true;

            if (extremeCheckBuy && pa >= config.buyWindow[0] && pa <= config.buyWindow[1]) {
                mode = 'buy';
                entryPrice = price;
                extremeVisited = null;
            } else if (extremeCheckSell && pa >= config.sellWindow[0] && pa <= config.sellWindow[1]) {
                mode = 'sell';
                entryPrice = price;
                extremeVisited = null;
            }
        } else if (mode === 'buy') {
            // Exit logic: Standard 70 or 5% Stop
            if (pa >= 70 || (entryPrice - price) / entryPrice > 0.05) {
                const profitPct = (price - entryPrice) / entryPrice;
                balance += balance * profitPct;
                trades.push({ profitPct: profitPct * 100 });
                mode = 'idle'; lastClose = now;
            }
        } else if (mode === 'sell') {
            // Exit logic: Standard 30 or 5% Stop
            if (pa <= 30 || (price - entryPrice) / entryPrice > 0.05) {
                const profitPct = (entryPrice - price) / entryPrice;
                balance += balance * profitPct;
                trades.push({ profitPct: profitPct * 100 });
                mode = 'idle'; lastClose = now;
            }
        }
    }
    return { balance, trades };
}

async function main() {
    const klines = await fetchData(1);
    
    console.log("\n--- 'Emotional Pivot' 4H 1-Year Comparison Report ---");
    
    const baseline = runSim(klines, { buyWindow: [35, 45], sellWindow: [55, 85], needExtreme: true });
    const planA = runSim(klines, { buyWindow: [35, 45], sellWindow: [75, 85], needExtreme: true });
    const planB = runSim(klines, { buyWindow: [35, 45], sellWindow: [75, 85], needExtreme: false });

    const report = (name: string, res: any) => {
        const wr = (res.trades.filter((t: any) => t.profitPct > 0).length / res.trades.length * 100).toFixed(2);
        console.log(`\n[${name}]`);
        console.log(`Final Balance: $${res.balance.toFixed(2)} (${((res.balance-10000)/100).toFixed(2)}%)`);
        console.log(`Total Trades: ${res.trades.length} | Win Rate: ${wr}%`);
    };

    report("Baseline (35-45 / 55-85 / With Extreme)", baseline);
    report("Plan A (35-45 / 75-85 / With Extreme)", planA);
    report("Plan B (35-45 / 75-85 / NO Extreme)", planB);
}

main();
