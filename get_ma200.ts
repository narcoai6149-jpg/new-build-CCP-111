
import axios from 'axios';

async function getMA200() {
    const symbol = 'BTCUSDT';
    const interval = '1d';
    const limit = 500;
    const url = `https://api.binance.com/api/v3/klines?symbol=${symbol}&interval=${interval}&limit=${limit}`;
    
    const response = await axios.get(url);
    const klines = response.data;
    const prices = klines.map((k: any) => parseFloat(k[4]));
    const currentPrice = prices[prices.length - 1];
    
    const ma200 = prices.slice(-200).reduce((a: number, b: number) => a + b, 0) / 200;
    const layer3 = ma200 < currentPrice ? ma200 * 0.98 : currentPrice * 0.85;
    
    console.log(`Current Price: $${currentPrice}`);
    console.log(`MA200 (1D): $${ma200.toFixed(2)}`);
    console.log(`Third Layer (Extreme Defense): $${layer3.toFixed(2)}`);
}

getMA200();
