
import axios from 'axios';
import { calculateCCP, MarketData } from './src/services/marketService';

async function fetch3YearData() {
    const symbol = 'BTCUSDT';
    const interval = '4h';
    const totalLimit = 6500; // ~3 years of 4H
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

interface PivotEvent {
    type: 'Top-to-Neutral' | 'Bottom-to-Neutral';
    startTime: number;
    pivotTime: number;
    extremePrice: number;
    pivotPrice: number;
    maxDrawdown: number;
    maxProfit: number;
    success: boolean;
    blowThrough: boolean;
}

async function runBacktest() {
    const klines = await fetch3YearData();
    if (klines.length < 200) return;

    const events: PivotEvent[] = [];
    let state: 'NORMAL' | 'EXTREME_TOP' | 'EXTREME_BOTTOM' = 'NORMAL';
    let extremePrice = 0;
    let extremeStartTime = 0;
    let extremeDuration = 0;

    for (let i = 100; i < klines.length; i++) {
        const subKlines = klines.slice(0, i + 1);
        const stats = calculateCCP(subKlines);
        const cc = stats.cc;
        const price = stats.price;

        if (state === 'NORMAL') {
            if (cc > 95) {
                state = 'EXTREME_TOP';
                extremePrice = price;
                extremeStartTime = klines[i].time;
                extremeDuration = 1;
            } else if (cc < 5) {
                state = 'EXTREME_BOTTOM';
                extremePrice = price;
                extremeStartTime = klines[i].time;
                extremeDuration = 1;
            }
        } else if (state === 'EXTREME_TOP') {
            extremePrice = Math.max(extremePrice, price);
            extremeDuration++;
            if (cc <= 60) {
                events.push({
                    type: 'Top-to-Neutral',
                    startTime: extremeStartTime,
                    pivotTime: klines[i].time,
                    extremePrice,
                    pivotPrice: price,
                    maxDrawdown: 0,
                    maxProfit: 0,
                    success: false,
                    blowThrough: extremeDuration > 24
                });
                state = 'NORMAL';
            }
        } else if (state === 'EXTREME_BOTTOM') {
            extremePrice = Math.min(extremePrice, price);
            extremeDuration++;
            if (cc >= 40) {
                events.push({
                    type: 'Bottom-to-Neutral',
                    startTime: extremeStartTime,
                    pivotTime: klines[i].time,
                    extremePrice,
                    pivotPrice: price,
                    maxDrawdown: 0,
                    maxProfit: 0,
                    success: false,
                    blowThrough: extremeDuration > 24
                });
                state = 'NORMAL';
            }
        }

        // Update metrics for all active events (look ahead 100 periods)
        events.forEach(e => {
            const periodsSincePivot = (klines[i].time - e.pivotTime) / (4 * 3600 * 1000);
            if (periodsSincePivot > 0 && periodsSincePivot <= 100) {
                if (e.type === 'Bottom-to-Neutral') {
                    const drawdown = (e.pivotPrice - klines[i].low) / e.pivotPrice * 100;
                    const profit = (klines[i].high - e.pivotPrice) / e.pivotPrice * 100;
                    e.maxDrawdown = Math.max(e.maxDrawdown, drawdown);
                    e.maxProfit = Math.max(e.maxProfit, profit);
                } else {
                    const drawdown = (klines[i].high - e.pivotPrice) / e.pivotPrice * 100;
                    const profit = (e.pivotPrice - klines[i].low) / e.pivotPrice * 100;
                    e.maxDrawdown = Math.max(e.maxDrawdown, drawdown);
                    e.maxProfit = Math.max(e.maxProfit, profit);
                }
                
                if (e.maxProfit >= 5 && e.maxDrawdown <= 2.5) {
                    e.success = true;
                }
            }
        });
    }

    console.log("\n--- Emotional Pivot (Golden Zone) 3-Year Backtest ---");
    console.log(`Total Events: ${events.length}`);
    
    const highQualityEvents = events.filter(e => e.maxProfit >= 5 && e.maxDrawdown <= 2.5);
    const blowThroughEvents = events.filter(e => e.blowThrough);
    
    console.log(`High Quality Success (Profit > 5%, Drawdown < 2.5%): ${((highQualityEvents.length / events.length) * 100).toFixed(2)}%`);
    console.log(`Average Max Profit: ${(events.reduce((a, b) => a + b.maxProfit, 0) / events.length).toFixed(2)}%`);
    console.log(`Average Max Drawdown: ${(events.reduce((a, b) => a + b.maxDrawdown, 0) / events.length).toFixed(2)}%`);
    
    console.log(`\n[Blow Through Analysis]`);
    console.log(`  Blow Through Count: ${blowThroughEvents.length}`);
    console.log(`  Blow Through Success Rate: ${((blowThroughEvents.filter(e => e.success).length / blowThroughEvents.length) * 100).toFixed(2)}%`);
    
    const nonBlowEvents = events.filter(e => !e.blowThrough);
    console.log(`  Non-Blow Success Rate: ${((nonBlowEvents.filter(e => e.success).length / nonBlowEvents.length) * 100).toFixed(2)}%`);

    console.log("\n--- Top 5 High Quality Pivots ---");
    highQualityEvents.slice(-5).forEach(e => {
        console.log(`${new Date(e.pivotTime).toLocaleDateString()} | ${e.type} | Pivot: $${e.pivotPrice.toFixed(0)} | Profit: ${e.maxProfit.toFixed(1)}% | DD: ${e.maxDrawdown.toFixed(1)}%`);
    });
}

runBacktest();
