import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import * as FileSystem from 'expo-file-system';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { executeSql } from '../services/sqlite';

export interface PaymentEntry {
  id: string;
  amount: number;
  date: string;
  note?: string;
}

export interface TreatmentPlan {
  title: string;
  materials: string[];
  details: string;
  expectedSessions: number;
}

export interface PatientCase {
  id: string;
  title: string;
  totalCost: number;
  status: 'active' | 'completed';
  payments: PaymentEntry[];
  createdAt: number;
  treatmentPlan?: TreatmentPlan;
}

export interface PatientImage {
  id: string;
  uri: string;
  date: string;
  note?: string;
}

export interface PatientAccount {
  id: string;
  patientName: string;
  cases: PatientCase[];
  studentUid: string;
  updatedAt: number;
  medicalHistory?: string;
  images?: PatientImage[];
  patientWhatsapp?: string;
}

const ACCOUNTS_FILE = (Platform.OS === 'ios' || Platform.OS === 'android')
  ? `${FileSystem.documentDirectory || ''}dento_accounts_v2.json`
  : 'dento_accounts_v2_web';

export function useAccounts() {
  const [accounts, setAccounts] = useState<PatientAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const { profile } = useAuth();

  const migrateLegacyAccounts = async () => {
    try {
      const isMigrated = await AsyncStorage.getItem('accounts_migrated_v1');
      if (isMigrated === 'true') {
        return;
      }

      let legacyAccs: PatientAccount[] = [];

      if (Platform.OS === 'web') {
        const data = await AsyncStorage.getItem(ACCOUNTS_FILE);
        if (data) {
          legacyAccs = JSON.parse(data);
        }
      } else {
        const fileInfo = await FileSystem.getInfoAsync(ACCOUNTS_FILE);
        if (fileInfo.exists) {
          const data = await FileSystem.readAsStringAsync(ACCOUNTS_FILE);
          legacyAccs = JSON.parse(data);
        }
      }

      if (legacyAccs && legacyAccs.length > 0) {
        console.log(`[SQLite Accounts Migration] Found ${legacyAccs.length} legacy patient accounts. Migrating...`);
        for (const acc of legacyAccs) {
          try {
            await executeSql(
              'INSERT INTO accounts_financials (id, patientName, cases, studentUid, updatedAt, medicalHistory, images, patientWhatsapp) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
              [
                acc.id,
                acc.patientName,
                JSON.stringify(acc.cases || []),
                acc.studentUid,
                acc.updatedAt,
                acc.medicalHistory || '',
                JSON.stringify(acc.images || []),
                acc.patientWhatsapp || ''
              ]
            );
          } catch (insertErr) {
            console.error(`[SQLite Accounts Migration] Failed to insert patient ${acc.id}:`, insertErr);
          }
        }
        console.log(`[SQLite Accounts Migration] Successfully migrated ${legacyAccs.length} patient accounts.`);
      }

      await AsyncStorage.setItem('accounts_migrated_v1', 'true');
    } catch (err) {
      console.error('[SQLite Accounts Migration] Error migrating accounts:', err);
    }
  };

  const loadAll = async () => {
    if (!profile) {
      setAccounts([]);
      setLoading(false);
      return;
    }
    try {
      await migrateLegacyAccounts();

      const result = await executeSql(
        'SELECT * FROM accounts_financials WHERE studentUid = ?',
        [profile.uid]
      );

      const dbRows = result.rows || [];
      const parsedAccounts: PatientAccount[] = dbRows.map((row: any) => {
        let parsedCases: PatientCase[] = [];
        let parsedImages: PatientImage[] = [];
        try {
          parsedCases = typeof row.cases === 'string' ? JSON.parse(row.cases) : (row.cases || []);
        } catch {
          parsedCases = [];
        }
        try {
          parsedImages = typeof row.images === 'string' ? JSON.parse(row.images) : (row.images || []);
        } catch {
          parsedImages = [];
        }

        return {
          id: row.id,
          patientName: row.patientName,
          cases: parsedCases,
          studentUid: row.studentUid,
          updatedAt: Number(row.updatedAt),
          medicalHistory: row.medicalHistory || '',
          images: parsedImages,
          patientWhatsapp: row.patientWhatsapp || ''
        };
      });

      // Sort by updatedAt descending
      parsedAccounts.sort((a, b) => b.updatedAt - a.updatedAt);
      setAccounts(parsedAccounts);
    } catch (err) {
      console.log('[SQLite Accounts] Load error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, [profile?.uid]);

  const addCase = async (patientName: string, title: string, totalCost: number, whatsapp?: string) => {
    if (!profile) return;
    try {
      const result = await executeSql(
        'SELECT * FROM accounts_financials WHERE patientName = ? AND studentUid = ?',
        [patientName, profile.uid]
      );

      const existing = result.rows || [];
      const newCase: PatientCase = {
        id: Math.random().toString(36).substring(2, 9),
        title,
        totalCost,
        status: 'active',
        payments: [],
        createdAt: Date.now()
      };

      if (existing.length === 0) {
        // Create new account
        const newAccount: PatientAccount = {
          id: Math.random().toString(36).substring(2, 9),
          patientName,
          cases: [newCase],
          studentUid: profile.uid,
          updatedAt: Date.now(),
          patientWhatsapp: whatsapp || ''
        };

        await executeSql(
          'INSERT INTO accounts_financials (id, patientName, cases, studentUid, updatedAt, medicalHistory, images, patientWhatsapp) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
          [
            newAccount.id,
            newAccount.patientName,
            JSON.stringify(newAccount.cases),
            newAccount.studentUid,
            newAccount.updatedAt,
            '',
            JSON.stringify([]),
            newAccount.patientWhatsapp || ''
          ]
        );
      } else {
        // Update existing account
        const row = existing[0];
        let currentCases: PatientCase[] = [];
        try {
          currentCases = typeof row.cases === 'string' ? JSON.parse(row.cases) : (row.cases || []);
        } catch {
          currentCases = [];
        }
        currentCases.push(newCase);

        await executeSql(
          'UPDATE accounts_financials SET cases = ?, updatedAt = ?, patientWhatsapp = ? WHERE id = ?',
          [
            JSON.stringify(currentCases),
            Date.now(),
            whatsapp || row.patientWhatsapp || '',
            row.id
          ]
        );
      }

      await loadAll();
    } catch (err) {
      console.error('[SQLite Accounts] addCase error:', err);
      throw err;
    }
  };

  const addPayment = async (accountId: string, caseId: string, amount: number, date: string, note?: string) => {
    if (!profile) return;
    try {
      const result = await executeSql('SELECT * FROM accounts_financials WHERE id = ?', [accountId]);
      if (result.rows && result.rows.length > 0) {
        const row = result.rows[0];
        let currentCases: PatientCase[] = [];
        try {
          currentCases = typeof row.cases === 'string' ? JSON.parse(row.cases) : (row.cases || []);
        } catch {
          currentCases = [];
        }

        const updatedCases = currentCases.map(c => {
          if (c.id === caseId) {
            const newPayment: PaymentEntry = {
              id: Math.random().toString(36).substring(2, 9),
              amount,
              date,
              note
            };
            return { ...c, payments: [...c.payments, newPayment] };
          }
          return c;
        });

        await executeSql(
          'UPDATE accounts_financials SET cases = ?, updatedAt = ? WHERE id = ?',
          [JSON.stringify(updatedCases), Date.now(), accountId]
        );
        await loadAll();
      }
    } catch (err) {
      console.error('[SQLite Accounts] addPayment error:', err);
      throw err;
    }
  };

  const updatePayment = async (accountId: string, caseId: string, paymentId: string, amount: number, date: string, note?: string) => {
    if (!profile) return;
    try {
      const result = await executeSql('SELECT * FROM accounts_financials WHERE id = ?', [accountId]);
      if (result.rows && result.rows.length > 0) {
        const row = result.rows[0];
        let currentCases: PatientCase[] = [];
        try {
          currentCases = typeof row.cases === 'string' ? JSON.parse(row.cases) : (row.cases || []);
        } catch {
          currentCases = [];
        }

        const updatedCases = currentCases.map(c => {
          if (c.id === caseId) {
            const updatedPayments = c.payments.map(p => 
              p.id === paymentId ? { ...p, amount, date, note } : p
            );
            return { ...c, payments: updatedPayments };
          }
          return c;
        });

        await executeSql(
          'UPDATE accounts_financials SET cases = ?, updatedAt = ? WHERE id = ?',
          [JSON.stringify(updatedCases), Date.now(), accountId]
        );
        await loadAll();
      }
    } catch (err) {
      console.error('[SQLite Accounts] updatePayment error:', err);
      throw err;
    }
  };

  const updateCaseStatus = async (accountId: string, caseId: string, status: PatientCase['status']) => {
    if (!profile) return;
    try {
      const result = await executeSql('SELECT * FROM accounts_financials WHERE id = ?', [accountId]);
      if (result.rows && result.rows.length > 0) {
        const row = result.rows[0];
        let currentCases: PatientCase[] = [];
        try {
          currentCases = typeof row.cases === 'string' ? JSON.parse(row.cases) : (row.cases || []);
        } catch {
          currentCases = [];
        }

        const updatedCases = currentCases.map(c => {
          if (c.id === caseId) return { ...c, status };
          return c;
        });

        await executeSql(
          'UPDATE accounts_financials SET cases = ?, updatedAt = ? WHERE id = ?',
          [JSON.stringify(updatedCases), Date.now(), accountId]
        );
        await loadAll();
      }
    } catch (err) {
      console.error('[SQLite Accounts] updateCaseStatus error:', err);
      throw err;
    }
  };

  const deleteAccount = async (accountId: string) => {
    if (!profile) return;
    try {
      await executeSql('DELETE FROM accounts_financials WHERE id = ?', [accountId]);
      await loadAll();
    } catch (err) {
      console.error('[SQLite Accounts] deleteAccount error:', err);
      throw err;
    }
  };

  const updateMedicalHistory = async (accountId: string, history: string) => {
    if (!profile) return;
    try {
      await executeSql(
        'UPDATE accounts_financials SET medicalHistory = ?, updatedAt = ? WHERE id = ?',
        [history, Date.now(), accountId]
      );
      await loadAll();
    } catch (err) {
      console.error('[SQLite Accounts] updateMedicalHistory error:', err);
      throw err;
    }
  };

  const addPatientImage = async (accountId: string, uri: string, note?: string) => {
    if (!profile) return;
    try {
      const result = await executeSql('SELECT * FROM accounts_financials WHERE id = ?', [accountId]);
      if (result.rows && result.rows.length > 0) {
        const row = result.rows[0];
        let currentImages: PatientImage[] = [];
        try {
          currentImages = typeof row.images === 'string' ? JSON.parse(row.images) : (row.images || []);
        } catch {
          currentImages = [];
        }

        const newImage: PatientImage = {
          id: Math.random().toString(36).substring(2, 9),
          uri,
          date: new Date().toLocaleDateString('en-CA'),
          note
        };

        const updatedImages = [...currentImages, newImage];

        await executeSql(
          'UPDATE accounts_financials SET images = ?, updatedAt = ? WHERE id = ?',
          [JSON.stringify(updatedImages), Date.now(), accountId]
        );
        await loadAll();
      }
    } catch (err) {
      console.error('[SQLite Accounts] addPatientImage error:', err);
      throw err;
    }
  };

  const deletePatientImage = async (accountId: string, imageId: string) => {
    if (!profile) return;
    try {
      const result = await executeSql('SELECT * FROM accounts_financials WHERE id = ?', [accountId]);
      if (result.rows && result.rows.length > 0) {
        const row = result.rows[0];
        let currentImages: PatientImage[] = [];
        try {
          currentImages = typeof row.images === 'string' ? JSON.parse(row.images) : (row.images || []);
        } catch {
          currentImages = [];
        }

        const updatedImages = currentImages.filter(img => img.id !== imageId);

        await executeSql(
          'UPDATE accounts_financials SET images = ?, updatedAt = ? WHERE id = ?',
          [JSON.stringify(updatedImages), Date.now(), accountId]
        );
        await loadAll();
      }
    } catch (err) {
      console.error('[SQLite Accounts] deletePatientImage error:', err);
      throw err;
    }
  };

  const getOrCreateAccount = async (patientName: string): Promise<PatientAccount> => {
    if (!profile) throw new Error('Not logged in');
    try {
      const result = await executeSql(
        'SELECT * FROM accounts_financials WHERE patientName = ? AND studentUid = ?',
        [patientName, profile.uid]
      );

      const existing = result.rows || [];
      if (existing.length > 0) {
        const row = existing[0];
        let currentCases: PatientCase[] = [];
        let currentImages: PatientImage[] = [];
        try {
          currentCases = typeof row.cases === 'string' ? JSON.parse(row.cases) : (row.cases || []);
        } catch {
          currentCases = [];
        }
        try {
          currentImages = typeof row.images === 'string' ? JSON.parse(row.images) : (row.images || []);
        } catch {
          currentImages = [];
        }

        return {
          id: row.id,
          patientName: row.patientName,
          cases: currentCases,
          studentUid: row.studentUid,
          updatedAt: Number(row.updatedAt),
          medicalHistory: row.medicalHistory || '',
          images: currentImages,
          patientWhatsapp: row.patientWhatsapp || ''
        };
      }

      const newAccount: PatientAccount = {
        id: Math.random().toString(36).substring(2, 9),
        patientName,
        cases: [],
        studentUid: profile.uid,
        updatedAt: Date.now(),
        patientWhatsapp: ''
      };

      await executeSql(
        'INSERT INTO accounts_financials (id, patientName, cases, studentUid, updatedAt, medicalHistory, images, patientWhatsapp) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        [
          newAccount.id,
          newAccount.patientName,
          JSON.stringify([]),
          newAccount.studentUid,
          newAccount.updatedAt,
          '',
          JSON.stringify([]),
          ''
        ]
      );

      await loadAll();
      return newAccount;
    } catch (err) {
      console.error('[SQLite Accounts] getOrCreateAccount error:', err);
      throw err;
    }
  };

  const updateTreatmentPlan = async (accountId: string, caseId: string, treatmentPlan?: TreatmentPlan) => {
    if (!profile) return;
    try {
      const result = await executeSql('SELECT * FROM accounts_financials WHERE id = ?', [accountId]);
      if (result.rows && result.rows.length > 0) {
        const row = result.rows[0];
        let currentCases: PatientCase[] = [];
        try {
          currentCases = typeof row.cases === 'string' ? JSON.parse(row.cases) : (row.cases || []);
        } catch {
          currentCases = [];
        }

        const updatedCases = currentCases.map(c => {
          if (c.id === caseId) {
            return { ...c, treatmentPlan };
          }
          return c;
        });

        await executeSql(
          'UPDATE accounts_financials SET cases = ?, updatedAt = ? WHERE id = ?',
          [JSON.stringify(updatedCases), Date.now(), accountId]
        );
        await loadAll();
      }
    } catch (err) {
      console.error('[SQLite Accounts] updateTreatmentPlan error:', err);
      throw err;
    }
  };

  return { 
    accounts, 
    loading, 
    addCase, 
    addPayment, 
    updatePayment,
    updateCaseStatus,
    deleteAccount,
    updateMedicalHistory,
    addPatientImage,
    deletePatientImage,
    getOrCreateAccount,
    updateTreatmentPlan,
    refresh: loadAll 
  };
}
