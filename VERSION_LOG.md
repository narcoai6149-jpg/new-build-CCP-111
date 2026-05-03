# Version History

## v1.1.0 (2026-05-03)
### Features:
- **Firebase Core Integration**: Production-ready setup in `asia-southeast1`.
- **Hardened Security Rules**: Implemented "8 Pillars" protocol with schema validation and identity integrity.
- **Sync System**: Cloud-enabled state synchronization for user settings and historical logs.
- **Quota Guard**: Automatic fallback to local storage when Firestore limits are approached.
- **Admin Gateway**: Secure administrative functions for account `narco.ai6149@gmail.com`.

### Key Files:
- `firestore.rules`
- `firebase-blueprint.json`
- `src/lib/firebase.ts`
- `src/services/firebaseService.ts`
- `security_spec.md`

## v1.0.0 (2026-04-10)
### Features:
- **CCP Cycle Monitor**: 5-zone visualization (Super High, High, Buffer, Focus, Super Focus).
- **Dynamic Thresholds**: Super zones calculated using 95th and 5th percentiles of 1000-candle historical data.
- **Reversal Analytics**: Average hours from "Pressure" to peak/reversal, filtered for full cycle crosses.
- **Profitability Backtest**: 200-day simulation comparing 30M, 1H, 4H, 12H, and 24H timeframes.
- **Strategy Fit Analysis**: Automatic assessment of timeframe suitability for 1-2 trades per week goal.
- **Live Pulse**: 3-second real-time CC and price updates.
- **Visual Feedback**: Flashing SELL/BUY indicators in extreme zones.

### Key Files:
- `src/App.tsx`
- `src/services/marketService.ts`
- `src/index.css`
- `package.json`
- `metadata.json`
