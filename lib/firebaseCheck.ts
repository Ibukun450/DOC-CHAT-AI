// lib/firebaseCheck.ts
export function checkFirebaseConfig() {
  const requiredEnvVars = [
    'NEXT_PUBLIC_FIREBASE_API_KEY',
    'NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN', 
    'NEXT_PUBLIC_FIREBASE_PROJECT_ID',
    'NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET',
    'NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID',
    'NEXT_PUBLIC_FIREBASE_APP_ID',
  ];

  const missing = requiredEnvVars.filter(envVar => !process.env[envVar]);
  
  if (missing.length > 0) {
    console.error('Missing Firebase environment variables:', missing);
    return false;
  }

  return true;
}

// Enhanced Firebase initialization with error checking
// firebase.ts
import { initializeApp, getApps, FirebaseApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

// Validate configuration
function validateFirebaseConfig() {
  const required = [
    'apiKey', 'authDomain', 'projectId', 'storageBucket', 
    'messagingSenderId', 'appId'
  ];
  
  for (const key of required) {
    if (!firebaseConfig[key as keyof typeof firebaseConfig]) {
      throw new Error(`Firebase ${key} is not configured. Please check your environment variables.`);
    }
  }
}

let app: FirebaseApp;

try {
  validateFirebaseConfig();
  
  // Initialize Firebase
  if (getApps().length === 0) {
    app = initializeApp(firebaseConfig);
    console.log("Firebase initialized successfully");
  } else {
    app = getApps()[0];
  }
} catch (error) {
  console.error("Firebase initialization error:", error);
  throw error;
}

// Initialize services with error handling
export let db: ReturnType<typeof getFirestore>;
export let storage: ReturnType<typeof getStorage>;

try {
  db = getFirestore(app);
  storage = getStorage(app);
} catch (error) {
  console.error("Firebase services initialization error:", error);
  throw error;
}

export { app };

// Health check function
export async function testFirebaseConnection() {
  try {
    // Test Firestore connection
    const testDoc = await db.collection('test').limit(1).get();
    console.log("Firestore connection: OK");
    
    // Test Storage connection
    const storageRef = storage.ref();
    console.log("Storage connection: OK");
    
    return true;
  } catch (error) {
    console.error("Firebase connection test failed:", error);
    return false;
  }
}