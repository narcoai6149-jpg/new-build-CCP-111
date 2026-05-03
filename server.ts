import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";
import axios from "axios";
import cors from "cors";
import admin from "firebase-admin";
import { getFirestore } from "firebase-admin/firestore";
import fs from "fs";

// Load Firebase Config for Database ID
const firebaseConfig = JSON.parse(fs.readFileSync("./firebase-applet-config.json", "utf-8"));

let dbCache: Record<string, admin.firestore.Firestore> = {};
let primaryDbFailed = false;

const initDb = (app: admin.app.App, dbId: string = '(default)') => {
  if (dbCache[dbId]) return dbCache[dbId];
  
  console.log(`[Monitor] Initializing Firestore DB: ${dbId}`);
  const db = getFirestore(app, dbId === '(default)' ? undefined : dbId);
  try {
    db.settings({ ignoreUndefinedProperties: true });
  } catch (e) {
    console.warn(`[Monitor] Could not set settings for ${dbId} (possibly already initialized):`, e.message);
  }
  dbCache[dbId] = db;
  return db;
};

const getDb = () => {
  if (admin.apps.length === 0) {
    console.log(`[Monitor] Initializing Firebase Admin...`);
    try {
      // Use config but tolerate missing/placeholder values
      const options: any = {
        credential: admin.credential.applicationDefault()
      };
      
      if (firebaseConfig.projectId && !firebaseConfig.projectId.includes('placeholder')) {
        options.projectId = firebaseConfig.projectId;
      }
      
      admin.initializeApp(options);
      console.log(`[Monitor] Firebase Admin initialized for project: ${admin.app().options.projectId || 'Auto-detected'}`);
    } catch (e) {
      console.error(`[Monitor] Firebase Admin initialization error:`, e.message);
      // Last resort: initialize with no options to pick up environment defaults
      if (admin.apps.length === 0) admin.initializeApp();
    }
  }

  const app = admin.app();
  
  // Choose target DB ID
  const configDbId = firebaseConfig.firestoreDatabaseId;
  const targetDbId = (!primaryDbFailed && configDbId) ? configDbId : '(default)';
  
  try {
    return initDb(app, targetDbId);
  } catch (err) {
    console.error(`[Monitor] Failed to get Firestore instance for ${targetDbId}:`, err.message);
    if (targetDbId !== '(default)') {
      primaryDbFailed = true;
      return initDb(app, '(default)');
    }
    throw err;
  }
};

// Global helper to get the secondary/default DB if primary is blocked
const getDefaultDb = () => {
  const app = admin.app();
  return initDb(app, '(default)');
};

// Import calculation logic
// Note: In server.ts (ESM + tsx), we can import from src
import { calculateCCP, calculateCCPSequence } from "./src/lib/cc-engine";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const BINANCE_ENDPOINTS = [
  "https://api.binance.com",
  "https://api1.binance.com",
  "https://api2.binance.com",
  "https://api3.binance.com",
  "https://data-api.binance.vision"
];

// Helper to fetch klines directly on server
async function fetchBinanceKlines(symbol: string, interval: string, limit: number = 300) {
  for (const baseUrl of BINANCE_ENDPOINTS) {
    try {
      const url = `${baseUrl}/api/v3/klines`;
      const response = await axios.get(url, {
        params: { symbol: symbol.toUpperCase(), interval, limit },
        headers: { "Accept": "application/json" },
        timeout: 10000
      });
      if (Array.isArray(response.data)) return response.data;
    } catch (e) {
      console.warn(`Background fetch failed for ${baseUrl}:`, e.message);
    }
  }
  return null;
}

// Transform Binance data to MarketData
function transformKlines(data: any[]): any[] {
  return data.map((d: any) => {
    const totalVol = parseFloat(d[5]);
    const takerBuyVol = parseFloat(d[9]);
    const netF = totalVol > 0 ? (2 * takerBuyVol - totalVol) / totalVol : 0;
    return {
      time: d[0],
      open: parseFloat(d[1]),
      high: parseFloat(d[2]),
      low: parseFloat(d[3]),
      close: parseFloat(d[4]),
      price: parseFloat(d[4]), // added for trade simulation
      volume: totalVol,
      takerBuyVolume: takerBuyVol,
      netForce: netF
    };
  });
}

// Background Monitor Tasks
const MONITOR_GROUPS = {
  FAST: ["1m", "5m"],
  FULL: ["1m", "5m", "15m", "30m", "1h", "4h", "1d", "1w", "1M"]
};

async function runMonitorCycle(timeframes: string[]) {
  const symbol = "BTCUSDT";
  
  try {
    const db = getDb();
    
    // One-time resource check for the database
    if (!primaryDbFailed && firebaseConfig.firestoreDatabaseId) {
      try {
        // Quick internal check if possible, or just let the first write fail
      } catch (e) {}
    }
    
    const fetchPromises = timeframes.map(async (tf) => {
      const limit = tf === '1M' ? 50 : 500;
      try {
        const raw = await fetchBinanceKlines(symbol, tf, limit);
        return { tf, raw, error: null };
      } catch (e) {
        return { tf, raw: null, error: e.message };
      }
    });

    const results = await Promise.all(fetchPromises);

    for (const { tf, raw, error } of results) {
      if (!raw) {
        if (error) console.error(`[Monitor] Fetch failed for ${tf}:`, error);
        continue;
      }

      let stats: any = null;
      try {
        const marketData = transformKlines(raw);
        stats = calculateCCP(marketData, tf);

        const currentDb = getDb();
        const docRef = currentDb.collection("market_status").doc(tf);
        
        await docRef.set({
          ...stats,
          lastUpdated: admin.firestore.FieldValue.serverTimestamp(),
          symbol,
          timeframe: tf,
          server_sync: true
        }, { merge: true });
        
      } catch (e: any) {
        const errorMsg = e.message || String(e);
        const errorCode = e.code !== undefined ? String(e.code) : "";
        const isDbNotFound = errorCode === '5' || errorCode === 'NOT_FOUND' || errorMsg.includes("NOT_FOUND") || errorMsg.includes("NotFound");

        if (isDbNotFound && !primaryDbFailed) {
          console.log(`[Monitor] Auto-adjusting DB for ${tf}. Switching to fallback...`);
          primaryDbFailed = true;
          dbCache = {}; 
          
          try {
            const fallbackDb = getDefaultDb();
            await fallbackDb.collection("market_status").doc(tf).set({
              ...(stats || {}),
              lastUpdated: admin.firestore.FieldValue.serverTimestamp(),
              symbol,
              timeframe: tf,
              recovery_active: true
            }, { merge: true });
          } catch (recoveryErr) {
            // Keep completely silent if fallback also has issues to avoid log spam
          }
        } else if (!isDbNotFound) {
          // Only log unique or non-existence errors to keep logs clean
          console.error(`[Monitor] Update issue [${tf}]:`, errorMsg.split('\n')[0]);
        }
      }
    }
  } catch (globalErr) {
    console.error("[Monitor] Cycle global execution failure:", globalErr.message);
  }
}

async function runBackgroundMonitor() {
  console.log(`[Monitor] Starting 24/7 Battleground Watch... ${new Date().toISOString()}`);
  
  // Fast loop for 1m and 5m
  setInterval(() => {
    runMonitorCycle(MONITOR_GROUPS.FAST)
      .catch(e => console.error("[Monitor] Fast Interval Crash:", e.message));
  }, 20 * 1000); // 20s
  
  // Full loop for all timeframes
  setInterval(() => {
    runMonitorCycle(MONITOR_GROUPS.FULL).then(() => {
      // Update global state only during full cycle
      try {
        const currentDb = getDb();
        currentDb.collection("system_config").doc("global_state").set({
          lastSync: new Date().toISOString(),
          activeTimeframes: MONITOR_GROUPS.FULL,
          online: true,
          server_sync: true
        }, { merge: true }).catch(() => {});
      } catch (e) {}
    }).catch(e => console.error("[Monitor] Full Interval Crash:", e.message));
  }, 120 * 1000); // 2m
  
  // Initial run
  runMonitorCycle(MONITOR_GROUPS.FULL).catch(e => console.error("[Monitor] Initial Cycle Error:", e.message));
}

// Start monitor helper
const startBackgroundTasks = () => {
  runBackgroundMonitor().catch(err => console.error("Initial background monitor failed:", err));
};

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Initialize Firebase Admin safely
  try {
    getDb();
  } catch (e) {
    console.error("Firebase Admin init failed:", e);
  }

  // Enable CORS
  app.use(cors());

  // Logging middleware
  app.use((req, res, next) => {
    console.log(`${new Date().toISOString()} - ${req.method} ${req.url}`);
    next();
  });

  // Health check
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", time: new Date().toISOString() });
  });

  // Debug logger for all /api requests
  app.use("/api", (req, res, next) => {
    console.log(`[API Debug] ${req.method} ${req.url}`);
    next();
  });

  // API Proxy for Binance
  const apiRouter = express.Router();
  
  const BINANCE_ENDPOINTS = [
    "https://api.binance.com",
    "https://api1.binance.com",
    "https://api2.binance.com",
    "https://api3.binance.com",
    "https://data-api.binance.vision"
  ];

  apiRouter.get("/klines", async (req, res) => {
    const { symbol, interval, limit, endTime } = req.query;
    console.log(`[API] Klines request: symbol=${symbol}, interval=${interval}, limit=${limit}, endTime=${endTime}`);
    
    if (!symbol || !interval) {
      return res.status(400).json({ error: "Missing symbol or interval" });
    }

    let lastError: any = null;
    // Try rotating through different Binance endpoints
    for (const baseUrl of BINANCE_ENDPOINTS) {
      try {
        const url = `${baseUrl}/api/v3/klines`;
        const params: any = { 
          symbol: String(symbol).toUpperCase(), // Ensure uppercase
          interval: String(interval), 
          limit: limit ? Number(limit) : 500 
        };
        if (endTime) params.endTime = Number(endTime);
        
        console.log(`[API] Fetching from Binance (${baseUrl}): ${url}`);
        const response = await axios.get(url, {
          params,
          headers: {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36",
            "Accept": "application/json",
          },
          timeout: 15000 // Increased timeout
        });
        
        if (Array.isArray(response.data)) {
          return res.json(response.data);
        } else {
          // If we got a string response from Binance even on a 200, it's usually an error
          const responsePreview = typeof response.data === 'string' ? response.data.substring(0, 100) : 'Non-array object';
          console.warn(`[API] Binance returned non-array for ${symbol} on ${baseUrl}:`, responsePreview);
          throw new Error(`Binance returned non-array response: ${responsePreview}`);
        }
      } catch (error: any) {
        lastError = error;
        const msg = error.response?.data?.msg || error.message;
        console.warn(`[API] Failed to fetch from ${baseUrl}:`, msg);
        
        // If it's a 429 (Rate Limit), wait a bit before trying the next endpoint
        if (error.response?.status === 429) {
          console.warn(`[API] Rate limited on ${baseUrl}. Waiting 2s...`);
          await new Promise(r => setTimeout(r, 2000));
        }
        
        // If it's a 4xx error (other than 429), don't bother retrying with other endpoints
        if (error.response?.status && error.response.status >= 400 && error.response.status < 500 && error.response.status !== 429) {
          break;
        }
      }
    }

    const status = lastError?.response?.status || 500;
    const errorMsg = lastError?.message || "All Binance endpoints failed";
    const errorDetails = lastError?.response?.data || lastError?.message;
    
    // Ensure we always return a valid JSON object
    res.status(status).json({ 
      error: errorMsg, 
      details: errorDetails,
      timestamp: new Date().toISOString(),
      proxy: true
    });
  });

  apiRouter.get("/ticker", async (req, res) => {
    const { symbol } = req.query;
    if (!symbol) return res.status(400).json({ error: "Missing symbol" });

    let lastError = null;
    for (const baseUrl of BINANCE_ENDPOINTS) {
      try {
        const url = `${baseUrl}/api/v3/ticker/24hr`;
        const response = await axios.get(url, {
          params: { symbol: String(symbol).toUpperCase() },
          headers: { 
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36",
            "Accept": "application/json",
          },
          timeout: 15000
        });
        return res.json(response.data);
      } catch (error: any) {
        lastError = error;
        const msg = error.response?.data?.msg || error.message;
        console.warn(`[API] Ticker failed from ${baseUrl}:`, msg);
        
        // If it's a 429 (Rate Limit), wait a bit before trying the next endpoint
        if (error.response?.status === 429) {
          console.warn(`[API] Rate limited on ${baseUrl} for ticker. Waiting 2s...`);
          await new Promise(r => setTimeout(r, 2000));
        }

        // If it's a 4xx error (other than 429), don't bother retrying with other endpoints
        if (error.response?.status && error.response.status >= 400 && error.response.status < 500 && error.response.status !== 429) {
          break;
        }
      }
    }
    
    const status = lastError?.response?.status || 500;
    res.status(status).json({ 
      error: lastError?.message || "Failed",
      details: lastError?.response?.data || lastError?.message
    });
  });

  app.use("/api", apiRouter);

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  // Global error handler
  app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
    console.error("Global error handler:", err);
    res.status(500).json({ error: "Internal Server Error", details: err.message });
  });

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
    startBackgroundTasks();
  });
}

startServer().catch(err => {
  console.error("Failed to start server:", err);
});
