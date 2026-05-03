
import axios from 'axios';

async function analyzeFailureReversion() {
    const symbol = 'BTCUSDT';
    const interval = '4h';
    const limit = 1000; 
    const url = `https://api.binance.com/api/v3/klines?symbol=${symbol}&interval=${interval}&limit=${limit}`;
    
    const response = await axios.get(url);
    const klines = response.data;
    
    let failureToRetestCount = 0;
    let totalFailures = 0;

    const resistanceThreshold = 0.025; // +2.5% ($76,149 level)
    const supportThreshold = -0.0825; // -8.25% ($68,168.1 level)

    for (let i = 50; i < klines.length - 100; i++) {
        const currentPrice = parseFloat(klines[i][4]);
        const futureWindow = klines.slice(i + 1, i + 24); // 4 days (24 * 4h)
        const maxFuture = Math.max(...futureWindow.map((k: any) => parseFloat(k[2])));
        
        // Scenario: Price tries to hit resistance but fails (hits > 1% but < 2.5% and then turns down)
        const hitPartial = (maxFuture - currentPrice) / currentPrice;
        
        if (hitPartial > 0.005 && hitPartial < resistanceThreshold) {
            totalFailures++;
            
            // Check if it then hits the support threshold within the next 10 days
            const longWindow = klines.slice(i + 1, i + 60); // 10 days
            const minFuture = Math.min(...longWindow.map((k: any) => parseFloat(k[3])));
            
            if ((minFuture - currentPrice) / currentPrice <= supportThreshold) {
                failureToRetestCount++;
            }
        }
    }

    console.log(`Total Resistance Failures analyzed: ${totalFailures}`);
    console.log(`Probability of hitting Golden Buy Zone after failing Resistance: ${((failureToRetestCount / totalFailures) * 100).toFixed(2)}%`);
}

analyzeFailureReversion();
