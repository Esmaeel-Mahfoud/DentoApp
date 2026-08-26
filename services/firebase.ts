import { initializeApp, getApp, getApps } from 'firebase/app';
import { 
  getAuth, 
  initializeAuth, 
  // @ts-ignore
  getReactNativePersistence,
  browserLocalPersistence,
  browserSessionPersistence
} from 'firebase/auth';
import { initializeFirestore, persistentLocalCache, memoryLocalCache } from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

// Use already initialized app if exists
const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

// Persistence configuration
// On Web (AI Studio preview) and React Native (Expo Go with JS SDK), persistence often causes IndexedDB errors.
// We explicitly use memory cache for maximum stability and zero-error logs.
let firestoreDb;
try {
  firestoreDb = initializeFirestore(app, {
    localCache: memoryLocalCache({}),
  }, firebaseConfig.firestoreDatabaseId);
} catch (e) {
  // Fallback to getFirestore if already initialized or error occurs
  const { getFirestore } = require('firebase/firestore');
  firestoreDb = getFirestore(app, firebaseConfig.firestoreDatabaseId);
}

export const db = firestoreDb;

export const auth = (() => {
  if (Platform.OS === 'web') {
    const _auth = getAuth(app);
    // Standard web persistence is handled by the SDK
    return _auth;
  } else {
    try {
      // For Native (iOS/Android), we use AsyncStorage to ensure the user stays logged in
      return initializeAuth(app, {
        persistence: getReactNativePersistence(AsyncStorage)
      });
    } catch (e) {
      // Return existing instance if already initialized
      return getAuth(app);
    }
  }
})();
