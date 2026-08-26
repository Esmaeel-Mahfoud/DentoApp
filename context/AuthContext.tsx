import React, { createContext, useContext, useEffect, useState } from 'react';
import { Alert } from 'react-native';
import { 
  onAuthStateChanged, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword,
  signOut,
  User as FirebaseUser
} from 'firebase/auth';
import { doc, getDoc, setDoc, serverTimestamp, onSnapshot, getDocFromServer } from 'firebase/firestore';
import { auth, db } from '../services/firebase';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Localization from 'expo-localization';
import { secureGet, secureSave, secureDelete } from '../utils/secure_storage';

const getSystemLanguage = (): 'ar' | 'en' | 'tr' => {
  try {
    const locales = Localization.getLocales();
    if (locales && locales.length > 0) {
      const langCode = locales[0].languageCode?.toLowerCase();
      if (langCode === 'ar' || langCode === 'en' || langCode === 'tr') {
        return langCode as 'ar' | 'en' | 'tr';
      }
    }
  } catch (err) {
    console.warn('[Auth] Error getting system language, defaulting to en:', err);
  }
  return 'en';
};

export type UserRole = 'doctor' | 'warehouse' | 'admin' | 'super_admin';

export interface UserProfile {
  uid: string;
  email: string;
  fullName: string;
  doctorName?: string;
  clinicName?: string;
  phoneNumber?: string;
  phone: string;
  role: UserRole;
  isApproved: boolean;
  createdAt: any;
  address?: string;
  currency?: 'SYP' | 'USD';
  location?: {
    latitude: number;
    longitude: number;
    address: string;
  };
  approvedBy?: string;
  language?: 'ar' | 'en' | 'tr';
  certificateUrl?: string | null;
  profileImage?: string | null;
}

interface AuthContextType {
  user: FirebaseUser | null;
  profile: UserProfile | null;
  loading: boolean;
  authError: string | null;
  login: (email: string, pass: string) => Promise<void>;
  register: (email: string, pass: string, data: Omit<UserProfile, 'uid' | 'createdAt' | 'isApproved'>) => Promise<void>;
  logout: () => Promise<void>;
  retrySync: () => void;
  localCurrency: 'SYP' | 'USD';
  setLocalCurrency: (c: 'SYP' | 'USD') => Promise<void>;
  language: 'ar' | 'en' | 'tr';
  setLanguage: (l: 'ar' | 'en' | 'tr') => Promise<void>;
}

enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
  }
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
    },
    operationType,
    path
  }
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  const [isInitializationComplete, setIsInitializationComplete] = useState(false);
  const [localCurrency, setLocalCurrencyState] = useState<'SYP' | 'USD'>('SYP');
  const [language, setLanguageState] = useState<'ar' | 'en' | 'tr'>(getSystemLanguage());

  const setLocalCurrency = async (c: 'SYP' | 'USD') => {
    setLocalCurrencyState(c);
    await AsyncStorage.setItem('local_currency_pref', c);
  };

  const setLanguage = async (l: 'ar' | 'en' | 'tr') => {
    setLanguageState(l);
    await AsyncStorage.setItem('local_language_pref', l);
    if (user?.uid) {
      try {
        await setDoc(doc(db, 'users', user.uid), { language: l }, { merge: true });
      } catch (err) {
        console.log('[Auth] Failed to update Firestore language pref:', err);
      }
    }
  };

  const retrySync = () => {
    setLoading(true);
    setAuthError(null);
    setRetryCount(prev => prev + 1);
  };

  useEffect(() => {
    let authSettled = false;
    let cacheSettled = false;

    const checkSettle = () => {
      if (authSettled && cacheSettled) {
        setIsInitializationComplete(true);
        setLoading(false);
      }
    };

    // 1. Initial cached profile check
    const loadCachedAuth = async () => {
      try {
        const pref = await AsyncStorage.getItem('local_currency_pref');
        if (pref) setLocalCurrencyState(pref as any);

        const langPref = await AsyncStorage.getItem('local_language_pref');
        if (langPref) {
          setLanguageState(langPref as any);
        } else {
          setLanguageState(getSystemLanguage());
        }

        const uid = await secureGet('last_user_uid');
        if (uid) {
          const cachedProfile = await secureGet(`user_profile_${uid}`);
          if (cachedProfile) {
            console.log('[Auth] Loaded cached profile for UID:', uid);
            setProfile(JSON.parse(cachedProfile));
          }
        }
      } catch (e) {
        console.log('[Auth] Cache load error:', e);
      } finally {
        cacheSettled = true;
        checkSettle();
      }
    };
    loadCachedAuth();

    // 2. Firebase Auth Listener
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      console.log('[Auth] State changed:', u?.uid || 'null');
      
      if (u) {
        setUser(u);
        secureSave('last_user_uid', u.uid).catch(console.log);
      } else {
        // Only set user to null if we didn't find a cached profile
        // This keeps the "offline" state active until we are sure
        setUser(null);
      }
      
      authSettled = true;
      checkSettle();
    }, (error) => {
      console.log('[Auth] Auth listener error:', error);
      authSettled = true;
      checkSettle();
    });

    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!user) return;

    const cachedKey = `user_profile_${user.uid}`;
    
    // Safety timeout for profile fetch
    const timeout = setTimeout(() => {
      if (loading) setLoading(false);
    }, 10000);

    const unsubscribeProfile = onSnapshot(doc(db, 'users', user.uid), (docSnap) => {
      clearTimeout(timeout);
      if (docSnap.exists()) {
        const data = docSnap.data() as UserProfile;
        setProfile(data);
        secureSave(cachedKey, JSON.stringify(data)).catch(console.log);
        console.log('[Sync] Profile synced with Firestore');
        if (data.language && (data.language === 'ar' || data.language === 'en' || data.language === 'tr')) {
          setLanguageState(data.language);
          AsyncStorage.setItem('local_language_pref', data.language).catch(console.log);
        } else {
          const sysLang = getSystemLanguage();
          setDoc(doc(db, 'users', user.uid), { language: sysLang }, { merge: true }).catch(console.log);
        }
      } else {
        console.log('[Sync] No profile document found');
        // If we are definitely online and no doc exists, we might need to re-create or logout
      }
      setLoading(false);
    }, (error) => {
      clearTimeout(timeout);
      console.log('[Sync] Profile fetch error:', error.message);
      // Fallback: keep using cached profile if available
      setLoading(false);
    });

    return () => {
      unsubscribeProfile();
      clearTimeout(timeout);
    };
  }, [user, retryCount]);

  const login = async (email: string, pass: string) => {
    const res = await signInWithEmailAndPassword(auth, email, pass);
    if (res.user) {
      secureSave('last_user_uid', res.user.uid).catch(console.log);
      // Pre-fetch profile to cache it immediately
      const docSnap = await getDoc(doc(db, 'users', res.user.uid));
      if (docSnap.exists()) {
        const p = docSnap.data() as UserProfile;
        setProfile(p);
        secureSave(`user_profile_${res.user.uid}`, JSON.stringify(p)).catch(console.log);
      }
    }
  };

  const register = async (email: string, pass: string, data: Omit<UserProfile, 'uid' | 'createdAt' | 'isApproved'>) => {
    const res = await createUserWithEmailAndPassword(auth, email, pass);
    const isApproved = false; // All new roles require approval now
    
    const profileData: UserProfile = {
      uid: res.user.uid,
      email: email,
      fullName: data.fullName,
      phone: data.phone,
      role: data.role,
      isApproved: isApproved,
      createdAt: serverTimestamp(),
      language: language,
      ...(data.address ? { address: data.address } : {}),
      ...(data.location ? { location: data.location } : {}),
      ...(data.certificateUrl ? { certificateUrl: data.certificateUrl } : {}),
      ...(data.profileImage ? { profileImage: data.profileImage } : {}),
    };

    try {
      await setDoc(doc(db, 'users', res.user.uid), profileData);
      setProfile(profileData);
      await secureSave(`user_profile_${res.user.uid}`, JSON.stringify(profileData));
    } catch (error) {
      try {
        await res.user.delete();
        console.log('[Auth] Successfully cleaned up newly created auth user after Firestore write failed.');
      } catch (cleanUpError) {
        console.error('[Auth] Failed to clean up newly created auth user:', cleanUpError);
      }
      handleFirestoreError(error, OperationType.WRITE, `users/${res.user.uid}`);
    }
  };

  const logout = async () => {
    try {
      await secureDelete('last_user_uid');
      if (user) {
        await secureDelete(`user_profile_${user.uid}`);
      }
      await signOut(auth);
      setProfile(null);
      setUser(null);
    } catch (err) {
      console.log('[Auth] Logout error:', err);
    }
  };

  return (
    <AuthContext.Provider value={{ user, profile, loading: loading || !isInitializationComplete, authError, login, register, logout, retrySync, localCurrency, setLocalCurrency, language, setLanguage }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
};

export const getCurrencySymbol = (profile: UserProfile | null, localCurrency?: 'SYP' | 'USD') => {
  if (!profile || profile.role !== 'doctor') return 'ل.س';
  const cur = localCurrency || profile.currency || 'SYP';
  switch(cur) {
    case 'USD': return '$';
    default: return 'ل.س';
  }
};
