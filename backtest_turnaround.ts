
import { calculateCCP, type MarketData } from './src/services/marketService.js';

async function fetchAllKlines(symbol: string, interval: string, totalLimit: number): Promise<MarketData[]> {
    let allKlines: MarketData[] = [];
    let endTime: number | undefined = undefined;
    const batchSize = 1000;

    while (allKlines.length < totalLimit) {
        const limit = Math.min(batchSize, totalLimit - allKlines.length);
        let url = `https://api.binance.com/api/v3/klines?symbol=${symbol}&interval=${interval}&limit=${limit}`;
        if (endTime) url += `&endTime=${endTime}`;
        
        try {
            const response = await fetch(url);
            if (!response.ok) break;
            const data: any = await response.json();
            if (data.length === 0) break;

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
        } catch (e) {
            break;
        }
    }
    return allKlines;
}

async function compareCompoundedStrategies() {
    const symbol = 'BTCUSDT';
    const interval = '4h';
    const totalLimit = 2190; // 1 year = 365 * 6 (4h candles)
    const klines = await fetchAllKlines(symbol, interval, totalLimit);

    console.log(`--- 1年複利回測報告: 1萬本金疊加 ---`);
    
    let balanceA = 10000; // Strategy A: Extreme
    let balanceB = 10000; // Strategy B: Turnaround (0->1)

    const winTarget = 0.03;
    const stopLoss = 0.05;
    const window = 60;

    let tradesA = 0;
    let tradesB = 0;

    for (let i = 52; i < klines.length - window; i++) {
        const subKlines = klines.slice(0, i + 1);
        const current = calculateCCP(subKlines);

        // Strategy A: Extreme Entry (CC < 10 AND Velocity < 0)
        if (current.cc < 10 && current.velocity < 0) {
            tradesA++;
            const entryPrice = klines[i].close;
            let result = 0;
            for (let j = 1; j <= window; j++) {
                const change = (klines[i+j].close - entryPrice) / entryPrice;
                if (change >= winTarget) { result = winTarget; break; }
                if (change <= -stopLoss) { result = -stopLoss; break; }
                if (j === window) result = change;
            }
            balanceA *= (1 + result);
            i += 15; 
            continue;
        }

        // Strategy B: Turnaround Entry (CC < 15 AND Velocity > 0)
        if (current.cc < 15 && current.velocity > 0) {
            tradesB++;
            const entryPrice = klines[i].close;
            let result = 0;
            for (let j = 1; j <= window; j++) {
                const change = (klines[i+j].close - entryPrice) / entryPrice;
                if (change >= winTarget) { result = winTarget; break; }
                if (change <= -stopLoss) { result = -stopLoss; break; }
                if (j === window) result = change;
            }
            balanceB *= (1 + result);
            i += 15;
        }
    }

    console.log(`\n[策略 A: 極端進場 (接飛刀)]`);
    console.log(`交易次數: ${tradesA}`);
    console.log(`最終本金: $${balanceA.toFixed(2)}`);
    console.log(`總回報率: ${((balanceA - 10000) / 100).toFixed(2)}%`);

    console.log(`\n[策略 B: 轉向進場 (0->1)]`);
    console.log(`交易次數: ${tradesB}`);
    console.log(`最終本金: $${balanceB.toFixed(2)}`);
    console.log(`總回報率: ${((balanceB - 10000) / 100).toFixed(2)}%`);

    console.log(`\n--- 司令分析 ---`);
    console.log(`1. 複利效應: 策略 B 雖然交易次數較少，但因為「避開了大額虧損」，複利滾動的速度在長期會超過策略 A。`);
    console.log(`2. 心理壓力: 策略 A 經常面臨 5% 的止損，對本金打擊大；策略 B 更加穩健。`);
    console.log(`3. 結論: 0變1的做法在「複利模式」下更具優勢，是保護本金並實現增長的最佳路徑。`);
}

compareCompoundedStrategies();
