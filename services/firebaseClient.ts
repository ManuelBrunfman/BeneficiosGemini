import { initializeApp, getApp, getApps, type FirebaseApp } from "firebase/app";
import { getFirestore, type Firestore } from "firebase/firestore";
import { getAuth, type Auth } from "firebase/auth";

const firebaseEnv = {
  FIREBASE_API_KEY: process.env.FIREBASE_API_KEY,
  FIREBASE_AUTH_DOMAIN: process.env.FIREBASE_AUTH_DOMAIN,
  FIREBASE_PROJECT_ID: process.env.FIREBASE_PROJECT_ID,
  FIREBASE_STORAGE_BUCKET: process.env.FIREBASE_STORAGE_BUCKET,
  FIREBASE_MESSAGING_SENDER_ID: process.env.FIREBASE_MESSAGING_SENDER_ID,
  FIREBASE_APP_ID: process.env.FIREBASE_APP_ID,
  FIREBASE_COLLECTION: process.env.FIREBASE_COLLECTION,
  FIREBASE_USERS_COLLECTION: process.env.FIREBASE_USERS_COLLECTION,
};

const firebaseConfig = {
  apiKey: firebaseEnv.FIREBASE_API_KEY,
  authDomain: firebaseEnv.FIREBASE_AUTH_DOMAIN,
  projectId: firebaseEnv.FIREBASE_PROJECT_ID,
  storageBucket: firebaseEnv.FIREBASE_STORAGE_BUCKET,
  messagingSenderId: firebaseEnv.FIREBASE_MESSAGING_SENDER_ID,
  appId: firebaseEnv.FIREBASE_APP_ID,
};

const requiredKeys = [
  "FIREBASE_API_KEY",
  "FIREBASE_AUTH_DOMAIN",
  "FIREBASE_PROJECT_ID",
  "FIREBASE_STORAGE_BUCKET",
  "FIREBASE_MESSAGING_SENDER_ID",
  "FIREBASE_APP_ID",
] as const;

let cachedApp: FirebaseApp | null = null;
let cachedDb: Firestore | null = null;
let cachedAuth: Auth | null = null;

const getMissingKeys = () => requiredKeys.filter((key) => !firebaseEnv[key]);

export const getFirebaseApp = () => {
  if (cachedApp) return cachedApp;
  if (getApps().length) {
    cachedApp = getApp();
    return cachedApp;
  }
  const missing = getMissingKeys();
  if (missing.length > 0) {
    throw new Error(`Faltan variables de entorno Firebase: ${missing.join(", ")}`);
  }
  cachedApp = initializeApp(firebaseConfig);
  return cachedApp;
};

export const getFirestoreDb = () => {
  if (cachedDb) return cachedDb;
  cachedDb = getFirestore(getFirebaseApp());
  return cachedDb;
};

export const getFirebaseAuth = () => {
  if (cachedAuth) return cachedAuth;
  cachedAuth = getAuth(getFirebaseApp());
  return cachedAuth;
};

export const getBenefitsCollectionName = () => firebaseEnv.FIREBASE_COLLECTION || "beneficios";

export const getUsersCollectionName = () => firebaseEnv.FIREBASE_USERS_COLLECTION || "users";
