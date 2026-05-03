import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore, doc, getDocFromServer } from 'firebase/firestore';
import firebaseConfig from '@/firebase-applet-config.json';

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Services
let dbInstance;
try {
  // Attempt to use the specific database ID if provided
  dbInstance = getFirestore(app, firebaseConfig.firestoreDatabaseId || undefined);
} catch (e) {
  console.warn("Could not initialize firestore with specific ID, falling back to default:", e.message);
  dbInstance = getFirestore(app);
}

export const db = dbInstance;
export const auth = getAuth(app);

// Connectivity check as per instructions
async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    console.log("Firebase connection successful");
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error("Please check your Firebase configuration. The client appears to be offline.");
    } else {
      // It's normal for the document not to exist, but the request should complete
      console.log("Firebase initialized and reachable");
    }
  }
}

testConnection();
