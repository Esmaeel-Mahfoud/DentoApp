import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useAuth } from './AuthContext';
import * as FileSystem from 'expo-file-system';
import * as ImageManipulator from 'expo-image-manipulator';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTranslation } from '../utils/translations';
import { executeSql, initDatabase, runTransaction } from '../services/sqlite';
import { AssistantBalanceDetail } from '../utils/finance';
import {
  InventoryItem,
  TreatmentTemplate,
  PaymentEntry,
  TreatmentPlan,
  LabCase,
  PatientCase,
  PatientImage,
  PatientAccount,
  AssistantDoctor,
  ExpenseEntry,
  DataContextType,
} from './types';

// Re-export types for consumer components
export * from './types';

const TEMPLATES_FILE = Platform.OS === 'web' ? 'dento_templates_v3' : `${FileSystem.documentDirectory}dento_templates_v3.json`;
const ASSISTANTS_FILE = Platform.OS === 'web' ? 'dento_assistants_v1' : `${FileSystem.documentDirectory}dento_assistants_v1.json`;
const EXPENSE_CATEGORIES_FILE = Platform.OS === 'web' ? 'dento_expense_categories_v1' : `${FileSystem.documentDirectory}dento_expense_categories_v1.json`;

const DataContext = createContext<DataContextType | undefined>(undefined);

// Helper for local JSON files (templates, assistants, expense categories)
const loadLocal = async (filePath: string) => {
  try {
    let content: string | null = null;
    if (Platform.OS === 'web') {
      content = await AsyncStorage.getItem(filePath);
    } else {
      const fileInfo = await FileSystem.getInfoAsync(filePath);
      if (fileInfo.exists) {
        content = await FileSystem.readAsStringAsync(filePath);
      }
    }
    return content ? JSON.parse(content) : [];
  } catch (err) {
    console.error(`[DataContext] Error loading ${filePath}:`, err);
    return [];
  }
};

const saveLocal = async (filePath: string, data: any) => {
  try {
    const json = JSON.stringify(data);
    if (Platform.OS === 'web') {
      await AsyncStorage.setItem(filePath, json);
    } else {
      await FileSystem.writeAsStringAsync(filePath, json);
    }
  } catch (err) {
    console.error(`[DataContext] Error saving ${filePath}:`, err);
  }
};

const resolveLocalUri = (uri: string) => {
  if (Platform.OS === 'web') return uri;
  if (!uri) return uri;
  if (uri.includes('patient_images/')) {
    const parts = uri.split('patient_images/');
    const fileName = parts[parts.length - 1];
    return `${FileSystem.documentDirectory}patient_images/${fileName}`;
  }
  return uri;
};

export const DataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { profile } = useAuth();
  const { t } = useTranslation((profile?.language as any) || 'ar');

  const [accounts, setAccounts] = useState<PatientAccount[]>([]);
  const [templates, setTemplates] = useState<TreatmentTemplate[]>([]);
  const [assistants, setAssistants] = useState<AssistantDoctor[]>([]);
  const [expenses, setExpenses] = useState<ExpenseEntry[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // Synchronize SQLite data to state
  const refreshAll = useCallback(async (showSpinner = false) => {
    if (!profile) {
      setAccounts([]);
      setTemplates([]);
      setAssistants([]);
      setExpenses([]);
      setLoading(false);
      return;
    }

    if (showSpinner) setLoading(true);

    try {
      await initDatabase();

      // 1. Fetch Accounts / Patient Financials & Related Cases, Payments, Images
      const accResult = await executeSql('SELECT * FROM accounts_financials WHERE studentUid = ?', [profile.uid]);
      const dbAccs = accResult.rows || [];

      const patientIds = dbAccs.map((row: any) => row.id);
      let dbCases: any[] = [];
      let dbImages: any[] = [];
      let dbPayments: any[] = [];

      if (patientIds.length > 0) {
        const placeholders = patientIds.map(() => '?').join(',');

        const casesResult = await executeSql(`SELECT * FROM treatment_cases WHERE patientAccountId IN (${placeholders})`, patientIds);
        dbCases = casesResult.rows || [];

        const imagesResult = await executeSql(`SELECT * FROM patient_images WHERE patientAccountId IN (${placeholders})`, patientIds);
        dbImages = imagesResult.rows || [];

        const caseIds = dbCases.map((c: any) => c.id);
        if (caseIds.length > 0) {
          const casePlaceholders = caseIds.map(() => '?').join(',');
          const paymentsResult = await executeSql(`SELECT * FROM payments WHERE caseId IN (${casePlaceholders})`, caseIds);
          dbPayments = paymentsResult.rows || [];
        }
      }

      const paymentsByCaseId: { [caseId: string]: PaymentEntry[] } = {};
      dbPayments.forEach((p: any) => {
        if (!paymentsByCaseId[p.caseId]) {
          paymentsByCaseId[p.caseId] = [];
        }
        paymentsByCaseId[p.caseId].push({
          id: p.id,
          amount: Number(p.amount || 0),
          date: p.date,
          note: p.note || '',
        });
      });

      const casesByPatientId: { [patientId: string]: PatientCase[] } = {};
      dbCases.forEach((c: any) => {
        if (!casesByPatientId[c.patientAccountId]) {
          casesByPatientId[c.patientAccountId] = [];
        }
        let parsedPlan: TreatmentPlan | undefined = undefined;
        if (c.treatmentPlan) {
          try {
            parsedPlan = typeof c.treatmentPlan === 'string' ? JSON.parse(c.treatmentPlan) : c.treatmentPlan;
          } catch {}
        }
        let parsedLab: LabCase | undefined = undefined;
        if (c.labCase) {
          try {
            parsedLab = typeof c.labCase === 'string' ? JSON.parse(c.labCase) : c.labCase;
          } catch {}
        }
        casesByPatientId[c.patientAccountId].push({
          id: c.id,
          title: c.title,
          totalCost: Number(c.totalCost || 0),
          status: c.status || 'active',
          payments: paymentsByCaseId[c.id] || [],
          createdAt: Number(c.createdAt || Date.now()),
          treatmentPlan: parsedPlan,
          labCase: parsedLab,
        });
      });

      const imagesByPatientId: { [patientId: string]: PatientImage[] } = {};
      dbImages.forEach((img: any) => {
        if (!imagesByPatientId[img.patientAccountId]) {
          imagesByPatientId[img.patientAccountId] = [];
        }
        imagesByPatientId[img.patientAccountId].push({
          id: img.id,
          uri: resolveLocalUri(img.uri),
          date: img.date,
          note: img.note || '',
        });
      });

      const parsedAccounts: PatientAccount[] = dbAccs.map((row: any) => ({
        id: row.id,
        patientName: row.patientName,
        cases: casesByPatientId[row.id] || [],
        studentUid: row.studentUid,
        updatedAt: Number(row.updatedAt || Date.now()),
        medicalHistory: row.medicalHistory || '',
        images: imagesByPatientId[row.id] || [],
        patientWhatsapp: row.patientWhatsapp || '',
        assignedDoctorId: row.assignedDoctorId || 'main',
      }));

      parsedAccounts.sort((a, b) => b.updatedAt - a.updatedAt);
      setAccounts(parsedAccounts);

      // 2. Fetch Templates
      const tmplResult = await executeSql('SELECT * FROM templates WHERE doctorId = ?', [profile.uid]);
      const dbTmpls = tmplResult.rows || [];
      const parsedTemplates: TreatmentTemplate[] = dbTmpls.map((row: any) => {
        let mats: any[] = [];
        try {
          mats = typeof row.materials === 'string' ? JSON.parse(row.materials) : row.materials;
        } catch {}
        return {
          id: row.id,
          name: row.name,
          basePrice: row.basePrice !== undefined && row.basePrice !== null ? Number(row.basePrice) : undefined,
          expectedSessions: row.expectedSessions !== undefined && row.expectedSessions !== null ? Number(row.expectedSessions) : undefined,
          materials: mats,
          doctorId: row.doctorId,
          createdAt: Number(row.createdAt || Date.now()),
        };
      });
      setTemplates(parsedTemplates);

      // 3. Fetch Assistants
      const astsRes = await loadLocal(ASSISTANTS_FILE);
      setAssistants(astsRes.filter((a: any) => a.doctorId === profile.uid));

      // 4. Fetch Expenses
      const expensesRes = await executeSql('SELECT * FROM expenses WHERE doctorId = ?', [profile.uid]);
      const dbExpenses = expensesRes.rows || [];
      const parsedExpenses: ExpenseEntry[] = dbExpenses.map((row: any) => ({
        id: row.id,
        category: row.category,
        amount: Number(row.amount || 0),
        date: row.date,
        note: row.note || '',
        assistantId: row.assistantId || undefined,
        doctorId: row.doctorId,
        createdAt: Number(row.createdAt || Date.now()),
      }));
      setExpenses(parsedExpenses);
    } catch (err) {
      console.error('[DataContext] refreshAll error:', err);
    } finally {
      setLoading(false);
    }
  }, [profile]);

  useEffect(() => {
    refreshAll(true);
  }, [refreshAll]);

  // --- ACCOUNTS / PATIENTS ACTIONS ---
  const addCase = async (name: string, title: string, cost: number, whatsapp?: string, expectedSessions?: number) => {
    if (!profile) return;
    try {
      await runTransaction(async () => {
        const result = await executeSql(
          'SELECT * FROM accounts_financials WHERE patientName = ? AND studentUid = ?',
          [name, profile.uid]
        );
        const existing = result.rows || [];
        const caseId = Math.random().toString(36).substring(2, 9);
        const newCasePlan = expectedSessions !== undefined && expectedSessions > 0 ? {
          title,
          materials: [],
          details: '',
          expectedSessions,
          completedSessions: 0,
        } : undefined;

        let patientId = '';
        if (existing.length === 0) {
          patientId = Math.random().toString(36).substring(2, 9);
          await executeSql(
            'INSERT INTO accounts_financials (id, patientName, cases, studentUid, updatedAt, medicalHistory, images, patientWhatsapp, assignedDoctorId) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [patientId, name, '[]', profile.uid, Date.now(), '', '[]', whatsapp || '', 'main']
          );
        } else {
          const row = existing[0];
          patientId = row.id;
          await executeSql(
            'UPDATE accounts_financials SET updatedAt = ?, patientWhatsapp = ? WHERE id = ?',
            [Date.now(), whatsapp || row.patientWhatsapp || '', patientId]
          );
        }

        await executeSql(
          'INSERT INTO treatment_cases (id, patientAccountId, title, totalCost, status, createdAt, treatmentPlan, labCase) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
          [caseId, patientId, title, cost, 'active', Date.now(), newCasePlan ? JSON.stringify(newCasePlan) : null, null]
        );
      });

      await refreshAll();
    } catch (err) {
      console.error('[DataContext] addCase error:', err);
    }
  };

  const addPayment = async (accId: string, caseId: string, amount: number, date: string, note?: string) => {
    if (!profile) return;
    try {
      await runTransaction(async () => {
        const pId = Math.random().toString(36).substring(2, 9);
        await executeSql(
          'INSERT INTO payments (id, caseId, amount, date, note) VALUES (?, ?, ?, ?, ?)',
          [pId, caseId, amount, date, note || '']
        );
        await executeSql('UPDATE accounts_financials SET updatedAt = ? WHERE id = ?', [Date.now(), accId]);
      });
      await refreshAll();
    } catch (err) {
      console.error('[DataContext] addPayment error:', err);
    }
  };

  const updatePayment = async (accId: string, caseId: string, pId: string, amount: number, date: string, note?: string) => {
    if (!profile) return;
    try {
      await runTransaction(async () => {
        await executeSql(
          'UPDATE payments SET amount = ?, date = ?, note = ? WHERE id = ?',
          [amount, date, note || '', pId]
        );
        await executeSql('UPDATE accounts_financials SET updatedAt = ? WHERE id = ?', [Date.now(), accId]);
      });
      await refreshAll();
    } catch (err) {
      console.error('[DataContext] updatePayment error:', err);
    }
  };

  const updateCaseStatus = async (accId: string, caseId: string, status: 'active' | 'completed') => {
    if (!profile) return;
    try {
      await runTransaction(async () => {
        await executeSql('UPDATE treatment_cases SET status = ? WHERE id = ?', [status, caseId]);
        await executeSql('UPDATE accounts_financials SET updatedAt = ? WHERE id = ?', [Date.now(), accId]);
      });
      await refreshAll();
    } catch (err) {
      console.error('[DataContext] updateCaseStatus error:', err);
    }
  };

  const deleteCase = async (accId: string, caseId: string) => {
    if (!profile) return;
    try {
      await runTransaction(async () => {
        await executeSql('DELETE FROM treatment_cases WHERE id = ?', [caseId]);
        await executeSql('DELETE FROM payments WHERE caseId = ?', [caseId]);
        await executeSql('UPDATE accounts_financials SET updatedAt = ? WHERE id = ?', [Date.now(), accId]);
      });
      await refreshAll();
    } catch (err) {
      console.error('[DataContext] deleteCase error:', err);
    }
  };

  const updateCase = async (accId: string, caseId: string, title: string, cost: number) => {
    if (!profile) return;
    try {
      await runTransaction(async () => {
        await executeSql('UPDATE treatment_cases SET title = ?, totalCost = ? WHERE id = ?', [title, cost, caseId]);
        await executeSql('UPDATE accounts_financials SET updatedAt = ? WHERE id = ?', [Date.now(), accId]);
      });
      await refreshAll();
    } catch (err) {
      console.error('[DataContext] updateCase error:', err);
    }
  };

  const updateTreatmentPlan = async (accId: string, caseId: string, treatmentPlan?: TreatmentPlan) => {
    if (!profile) return;
    try {
      await runTransaction(async () => {
        await executeSql(
          'UPDATE treatment_cases SET treatmentPlan = ? WHERE id = ?',
          [treatmentPlan ? JSON.stringify(treatmentPlan) : null, caseId]
        );
        await executeSql('UPDATE accounts_financials SET updatedAt = ? WHERE id = ?', [Date.now(), accId]);
      });
      await refreshAll();
    } catch (err) {
      console.error('[DataContext] updateTreatmentPlan error:', err);
    }
  };

  const updateLabCase = async (accId: string, caseId: string, labCase?: LabCase) => {
    if (!profile) return;
    try {
      await runTransaction(async () => {
        await executeSql(
          'UPDATE treatment_cases SET labCase = ? WHERE id = ?',
          [labCase ? JSON.stringify(labCase) : null, caseId]
        );
        await executeSql('UPDATE accounts_financials SET updatedAt = ? WHERE id = ?', [Date.now(), accId]);
      });
      await refreshAll();
    } catch (err) {
      console.error('[DataContext] updateLabCase error:', err);
    }
  };

  const deleteAccount = async (id: string) => {
    if (!profile) return;
    try {
      await runTransaction(async () => {
        await executeSql('DELETE FROM accounts_financials WHERE id = ?', [id]);
        const result = await executeSql('SELECT id FROM treatment_cases WHERE patientAccountId = ?', [id]);
        const cases = result.rows || [];
        for (const c of cases) {
          await executeSql('DELETE FROM payments WHERE caseId = ?', [c.id]);
        }
        await executeSql('DELETE FROM treatment_cases WHERE patientAccountId = ?', [id]);

        try {
          const imagesResult = await executeSql('SELECT uri FROM patient_images WHERE patientAccountId = ?', [id]);
          const imgs = imagesResult.rows || [];
          for (const img of imgs) {
            if (Platform.OS !== 'web' && img.uri) {
              const fileUri = resolveLocalUri(img.uri);
              if (fileUri && fileUri.startsWith('file://')) {
                try {
                  const fileInfo = await FileSystem.getInfoAsync(fileUri);
                  if (fileInfo.exists) {
                    await FileSystem.deleteAsync(fileUri, { idempotent: true });
                  }
                } catch (fileErr) {
                  console.warn('[DataContext] Delete file error:', fileUri, fileErr);
                }
              }
            }
          }
        } catch (imgFetchErr) {
          console.error('[DataContext] Error fetching image URIs for deletion:', imgFetchErr);
        }

        await executeSql('DELETE FROM patient_images WHERE patientAccountId = ?', [id]);
      });
      await refreshAll();
    } catch (err) {
      console.error('[DataContext] deleteAccount error:', err);
    }
  };

  const updateMedicalHistory = async (id: string, hist: string) => {
    if (!profile) return;
    try {
      await executeSql(
        'UPDATE accounts_financials SET medicalHistory = ?, updatedAt = ? WHERE id = ?',
        [hist, Date.now(), id]
      );
      await refreshAll();
    } catch (err) {
      console.error('[DataContext] updateMedicalHistory error:', err);
    }
  };

  const updatePatientWhatsapp = async (id: string, whatsapp: string) => {
    if (!profile) return;
    try {
      await executeSql(
        'UPDATE accounts_financials SET patientWhatsapp = ?, updatedAt = ? WHERE id = ?',
        [whatsapp, Date.now(), id]
      );
      await refreshAll();
    } catch (err) {
      console.error('[DataContext] updatePatientWhatsapp error:', err);
    }
  };

  const addPatientImage = async (accId: string, uri: string, note?: string) => {
    if (!profile) return;
    try {
      let finalUri = uri;

      try {
        const actions: ImageManipulator.Action[] = [{ resize: { width: 1200 } }];
        const manipulated = await ImageManipulator.manipulateAsync(
          uri,
          actions,
          { compress: 0.65, format: ImageManipulator.SaveFormat.JPEG }
        );
        finalUri = manipulated.uri;
      } catch (manipulateError) {
        console.warn('[DataContext] Image manipulation skipped:', manipulateError);
      }

      if (Platform.OS !== 'web') {
        try {
          const dir = `${FileSystem.documentDirectory}patient_images/`;
          const dirInfo = await FileSystem.getInfoAsync(dir);
          if (!dirInfo.exists) {
            await FileSystem.makeDirectoryAsync(dir, { intermediates: true });
          }

          const fileName = `img_${Math.random().toString(36).substring(2, 9)}_${Date.now()}.jpg`;
          const permanentPath = `${dir}${fileName}`;

          await FileSystem.copyAsync({
            from: finalUri,
            to: permanentPath,
          });
          finalUri = permanentPath;
        } catch (storageError) {
          console.error('[DataContext] Failed to save image permanently:', storageError);
        }
      }

      const imgId = Math.random().toString(36).substring(2, 9);
      await executeSql(
        'INSERT INTO patient_images (id, patientAccountId, uri, date, note) VALUES (?, ?, ?, ?, ?)',
        [imgId, accId, finalUri, new Date().toLocaleDateString('en-CA'), note || '']
      );

      await executeSql('UPDATE accounts_financials SET updatedAt = ? WHERE id = ?', [Date.now(), accId]);
      await refreshAll();
    } catch (err) {
      console.error('[DataContext] addPatientImage error:', err);
    }
  };

  const deletePatientImage = async (accId: string, imgId: string) => {
    if (!profile) return;
    try {
      try {
        const result = await executeSql('SELECT uri FROM patient_images WHERE id = ?', [imgId]);
        const rows = result.rows || [];
        if (rows.length > 0) {
          const fileUri = resolveLocalUri(rows[0].uri);
          if (Platform.OS !== 'web' && fileUri && fileUri.startsWith('file://')) {
            const fileInfo = await FileSystem.getInfoAsync(fileUri);
            if (fileInfo.exists) {
              await FileSystem.deleteAsync(fileUri, { idempotent: true });
            }
          }
        }
      } catch (fileErr) {
        console.warn('[DataContext] Error deleting physical patient image file:', fileErr);
      }

      await executeSql('DELETE FROM patient_images WHERE id = ?', [imgId]);
      await executeSql('UPDATE accounts_financials SET updatedAt = ? WHERE id = ?', [Date.now(), accId]);
      await refreshAll();
    } catch (err) {
      console.error('[DataContext] deletePatientImage error:', err);
    }
  };

  const assignPatientDoctor = async (accId: string, doctorId: string) => {
    if (!profile) return;
    try {
      await executeSql(
        'UPDATE accounts_financials SET assignedDoctorId = ?, updatedAt = ? WHERE id = ?',
        [doctorId, Date.now(), accId]
      );
      await refreshAll();
    } catch (err) {
      console.error('[DataContext] assignPatientDoctor error:', err);
    }
  };

  const cleanOrphanImages = async (): Promise<{ cleanedCount: number; freedBytes: number }> => {
    if (Platform.OS === 'web') {
      return { cleanedCount: 0, freedBytes: 0 };
    }
    try {
      const dir = `${FileSystem.documentDirectory}patient_images/`;
      const dirInfo = await FileSystem.getInfoAsync(dir);
      if (!dirInfo.exists) {
        return { cleanedCount: 0, freedBytes: 0 };
      }

      const result = await executeSql('SELECT uri FROM patient_images');
      const rows = result.rows || [];
      const dbFileNames = new Set<string>();

      rows.forEach((r: any) => {
        if (r.uri) {
          if (r.uri.includes('patient_images/')) {
            const parts = r.uri.split('patient_images/');
            dbFileNames.add(parts[parts.length - 1]);
          } else {
            const parts = r.uri.split('/');
            dbFileNames.add(parts[parts.length - 1]);
          }
        }
      });

      const files = await FileSystem.readDirectoryAsync(dir);
      let cleanedCount = 0;
      let freedBytes = 0;

      for (const file of files) {
        if (!dbFileNames.has(file)) {
          const filePath = `${dir}${file}`;
          try {
            const info = await FileSystem.getInfoAsync(filePath);
            if (info.exists) {
              freedBytes += info.size || 0;
              await FileSystem.deleteAsync(filePath, { idempotent: true });
              cleanedCount++;
            }
          } catch (e) {
            console.warn('[DataContext] Error deleting orphan file:', filePath, e);
          }
        }
      }

      return { cleanedCount, freedBytes };
    } catch (err) {
      console.error('[DataContext] cleanOrphanImages error:', err);
      return { cleanedCount: 0, freedBytes: 0 };
    }
  };

  const fetchPatientById = async (id: string): Promise<PatientAccount | null> => {
    if (!profile) return null;
    try {
      const accRes = await executeSql('SELECT * FROM accounts_financials WHERE id = ?', [id]);
      const dbAccs = accRes.rows || [];
      if (dbAccs.length === 0) return null;

      const accRow = dbAccs[0];
      const casesRes = await executeSql('SELECT * FROM treatment_cases WHERE patientAccountId = ?', [id]);
      const dbCases = casesRes.rows || [];

      let dbPayments: any[] = [];
      const caseIds = dbCases.map((c: any) => c.id);
      if (caseIds.length > 0) {
        const placeholders = caseIds.map(() => '?').join(',');
        const paymentsRes = await executeSql(`SELECT * FROM payments WHERE caseId IN (${placeholders})`, caseIds);
        dbPayments = paymentsRes.rows || [];
      }

      const imagesRes = await executeSql('SELECT * FROM patient_images WHERE patientAccountId = ?', [id]);
      const dbImages = imagesRes.rows || [];

      const paymentsByCaseId: { [caseId: string]: PaymentEntry[] } = {};
      dbPayments.forEach((p: any) => {
        if (!paymentsByCaseId[p.caseId]) paymentsByCaseId[p.caseId] = [];
        paymentsByCaseId[p.caseId].push({
          id: p.id,
          amount: Number(p.amount || 0),
          date: p.date,
          note: p.note || '',
        });
      });

      const parsedCases: PatientCase[] = dbCases.map((c: any) => {
        let parsedPlan: TreatmentPlan | undefined = undefined;
        if (c.treatmentPlan) {
          try { parsedPlan = typeof c.treatmentPlan === 'string' ? JSON.parse(c.treatmentPlan) : c.treatmentPlan; } catch {}
        }
        let parsedLab: LabCase | undefined = undefined;
        if (c.labCase) {
          try { parsedLab = typeof c.labCase === 'string' ? JSON.parse(c.labCase) : c.labCase; } catch {}
        }
        return {
          id: c.id,
          title: c.title,
          totalCost: Number(c.totalCost || 0),
          status: c.status || 'active',
          payments: paymentsByCaseId[c.id] || [],
          createdAt: Number(c.createdAt || Date.now()),
          treatmentPlan: parsedPlan,
          labCase: parsedLab,
        };
      });

      const parsedImages: PatientImage[] = dbImages.map((img: any) => ({
        id: img.id,
        uri: resolveLocalUri(img.uri),
        date: img.date,
        note: img.note || '',
      }));

      return {
        id: accRow.id,
        patientName: accRow.patientName,
        cases: parsedCases,
        studentUid: accRow.studentUid,
        updatedAt: Number(accRow.updatedAt || Date.now()),
        medicalHistory: accRow.medicalHistory || '',
        images: parsedImages,
        patientWhatsapp: accRow.patientWhatsapp || '',
        assignedDoctorId: accRow.assignedDoctorId || 'main',
      };
    } catch (err) {
      console.error('[DataContext] fetchPatientById error:', err);
      return null;
    }
  };

  const fetchPatientsPaginated = async (
    query?: string,
    doctorFilter?: string,
    limit = 20,
    offset = 0
  ) => {
    if (!profile) return { patients: [], totalCount: 0, totalOwed: 0 };
    try {
      let whereClause = 'WHERE studentUid = ?';
      const params: any[] = [profile.uid];

      if (query && query.trim() !== '') {
        whereClause += ' AND patientName LIKE ?';
        params.push(`%${query.trim()}%`);
      }

      if (doctorFilter && doctorFilter !== 'all') {
        whereClause += ' AND assignedDoctorId = ?';
        params.push(doctorFilter);
      }

      const countRes = await executeSql(`SELECT COUNT(*) as count FROM accounts_financials ${whereClause}`, params);
      const totalCount = Number(countRes.rows?.[0]?.count || 0);

      const owedRes = await executeSql(`
        SELECT 
          SUM(tc.totalCost) as grandTotalCost,
          (SELECT SUM(p.amount) FROM payments p JOIN treatment_cases tc2 ON p.caseId = tc2.id JOIN accounts_financials af2 ON tc2.patientAccountId = af2.id ${whereClause}) as grandTotalPaid
        FROM treatment_cases tc
        JOIN accounts_financials af ON tc.patientAccountId = af.id
        ${whereClause}
      `, [...params, ...params]);

      const grandTotalCost = Number(owedRes.rows?.[0]?.grandTotalCost || 0);
      const grandTotalPaid = Number(owedRes.rows?.[0]?.grandTotalPaid || 0);
      const totalOwed = Math.max(0, grandTotalCost - grandTotalPaid);

      const sql = `SELECT * FROM accounts_financials ${whereClause} ORDER BY updatedAt DESC LIMIT ? OFFSET ?`;
      const selectParams = [...params, limit, offset];

      const accsResult = await executeSql(sql, selectParams);
      const dbAccs = accsResult.rows || [];

      const patientIds = dbAccs.map((row: any) => row.id);
      let dbCases: any[] = [];
      let dbImages: any[] = [];
      let dbPayments: any[] = [];

      if (patientIds.length > 0) {
        const placeholders = patientIds.map(() => '?').join(',');
        const casesResult = await executeSql(`SELECT * FROM treatment_cases WHERE patientAccountId IN (${placeholders})`, patientIds);
        dbCases = casesResult.rows || [];

        const imagesResult = await executeSql(`SELECT * FROM patient_images WHERE patientAccountId IN (${placeholders})`, patientIds);
        dbImages = imagesResult.rows || [];

        const caseIds = dbCases.map((c: any) => c.id);
        if (caseIds.length > 0) {
          const casePlaceholders = caseIds.map(() => '?').join(',');
          const paymentsResult = await executeSql(`SELECT * FROM payments WHERE caseId IN (${casePlaceholders})`, caseIds);
          dbPayments = paymentsResult.rows || [];
        }
      }

      const paymentsByCaseId: { [caseId: string]: PaymentEntry[] } = {};
      dbPayments.forEach((p: any) => {
        if (!paymentsByCaseId[p.caseId]) paymentsByCaseId[p.caseId] = [];
        paymentsByCaseId[p.caseId].push({
          id: p.id,
          amount: Number(p.amount || 0),
          date: p.date,
          note: p.note || '',
        });
      });

      const casesByPatientId: { [patientId: string]: PatientCase[] } = {};
      dbCases.forEach((c: any) => {
        if (!casesByPatientId[c.patientAccountId]) casesByPatientId[c.patientAccountId] = [];
        let parsedPlan: TreatmentPlan | undefined = undefined;
        if (c.treatmentPlan) {
          try { parsedPlan = typeof c.treatmentPlan === 'string' ? JSON.parse(c.treatmentPlan) : c.treatmentPlan; } catch {}
        }
        let parsedLab: LabCase | undefined = undefined;
        if (c.labCase) {
          try { parsedLab = typeof c.labCase === 'string' ? JSON.parse(c.labCase) : c.labCase; } catch {}
        }
        casesByPatientId[c.patientAccountId].push({
          id: c.id,
          title: c.title,
          totalCost: Number(c.totalCost || 0),
          status: c.status || 'active',
          payments: paymentsByCaseId[c.id] || [],
          createdAt: Number(c.createdAt || Date.now()),
          treatmentPlan: parsedPlan,
          labCase: parsedLab,
        });
      });

      const imagesByPatientId: { [patientId: string]: PatientImage[] } = {};
      dbImages.forEach((img: any) => {
        if (!imagesByPatientId[img.patientAccountId]) imagesByPatientId[img.patientAccountId] = [];
        imagesByPatientId[img.patientAccountId].push({
          id: img.id,
          uri: resolveLocalUri(img.uri),
          date: img.date,
          note: img.note || '',
        });
      });

      const patients: PatientAccount[] = dbAccs.map((row: any) => ({
        id: row.id,
        patientName: row.patientName,
        cases: casesByPatientId[row.id] || [],
        studentUid: row.studentUid,
        updatedAt: Number(row.updatedAt || Date.now()),
        medicalHistory: row.medicalHistory || '',
        images: imagesByPatientId[row.id] || [],
        patientWhatsapp: row.patientWhatsapp || '',
        assignedDoctorId: row.assignedDoctorId || 'main',
      }));

      return { patients, totalCount, totalOwed };
    } catch (err) {
      console.error('[DataContext] fetchPatientsPaginated error:', err);
      return { patients: [], totalCount: 0, totalOwed: 0 };
    }
  };

  const fetchFinancialsForPeriod = async (fromDate: Date, toDate: Date) => {
    if (!profile) return { accounts: [], expenses: [] };
    try {
      const fromTime = fromDate.getTime();
      const toTime = toDate.getTime();
      const fromStr = fromDate.toLocaleDateString('en-CA');
      const toStr = toDate.toLocaleDateString('en-CA');

      const activeIdsQuery = `
        SELECT DISTINCT patientAccountId FROM treatment_cases WHERE status = 'active' OR status = 'completed'
        UNION
        SELECT DISTINCT patientAccountId FROM treatment_cases WHERE createdAt >= ? AND createdAt <= ?
        UNION
        SELECT DISTINCT tc.patientAccountId FROM payments p 
        JOIN treatment_cases tc ON p.caseId = tc.id 
        WHERE p.date >= ? AND p.date <= ?
      `;
      const activeIdsRes = await executeSql(activeIdsQuery, [fromTime, toTime, fromStr, toStr]);
      const activePatientIds = (activeIdsRes.rows || []).map((row: any) => row.patientAccountId);

      if (activePatientIds.length === 0) {
        const expensesQuery = `SELECT * FROM expenses WHERE doctorId = ? AND date >= ? AND date <= ?`;
        const expensesRes = await executeSql(expensesQuery, [profile.uid, fromStr, toStr]);
        const dbExpenses = expensesRes.rows || [];
        const expensesList: ExpenseEntry[] = dbExpenses.map((row: any) => ({
          id: row.id,
          category: row.category,
          amount: Number(row.amount || 0),
          date: row.date,
          note: row.note || '',
          assistantId: row.assistantId || undefined,
          doctorId: row.doctorId,
          createdAt: Number(row.createdAt || Date.now()),
        }));
        return { accounts: [], expenses: expensesList };
      }

      const placeholders = activePatientIds.map(() => '?').join(',');
      const accountsQuery = `SELECT * FROM accounts_financials WHERE studentUid = ? AND id IN (${placeholders})`;
      const accountsResult = await executeSql(accountsQuery, [profile.uid, ...activePatientIds]);
      const dbAccs = accountsResult.rows || [];

      const casesQuery = `SELECT * FROM treatment_cases WHERE patientAccountId IN (${placeholders})`;
      const casesResult = await executeSql(casesQuery, activePatientIds);
      const dbCases = casesResult.rows || [];
      const activeCaseIds = dbCases.map((c: any) => c.id);

      let dbPayments: any[] = [];
      if (activeCaseIds.length > 0) {
        const casePlaceholders = activeCaseIds.map(() => '?').join(',');
        const paymentsQuery = `SELECT * FROM payments WHERE caseId IN (${casePlaceholders})`;
        const paymentsResult = await executeSql(paymentsQuery, activeCaseIds);
        dbPayments = paymentsResult.rows || [];
      }

      const imagesQuery = `SELECT * FROM patient_images WHERE patientAccountId IN (${placeholders})`;
      const imagesResult = await executeSql(imagesQuery, activePatientIds);
      const dbImages = imagesResult.rows || [];

      const paymentsByCaseId: { [caseId: string]: PaymentEntry[] } = {};
      dbPayments.forEach((p: any) => {
        if (!paymentsByCaseId[p.caseId]) paymentsByCaseId[p.caseId] = [];
        paymentsByCaseId[p.caseId].push({
          id: p.id,
          amount: Number(p.amount || 0),
          date: p.date,
          note: p.note || '',
        });
      });

      const casesByPatientId: { [patientId: string]: PatientCase[] } = {};
      dbCases.forEach((c: any) => {
        if (!casesByPatientId[c.patientAccountId]) casesByPatientId[c.patientAccountId] = [];
        let parsedPlan: TreatmentPlan | undefined = undefined;
        if (c.treatmentPlan) {
          try { parsedPlan = typeof c.treatmentPlan === 'string' ? JSON.parse(c.treatmentPlan) : c.treatmentPlan; } catch {}
        }
        let parsedLab: LabCase | undefined = undefined;
        if (c.labCase) {
          try { parsedLab = typeof c.labCase === 'string' ? JSON.parse(c.labCase) : c.labCase; } catch {}
        }
        casesByPatientId[c.patientAccountId].push({
          id: c.id,
          title: c.title,
          totalCost: Number(c.totalCost || 0),
          status: c.status || 'active',
          payments: paymentsByCaseId[c.id] || [],
          createdAt: Number(c.createdAt || Date.now()),
          treatmentPlan: parsedPlan,
          labCase: parsedLab,
        });
      });

      const imagesByPatientId: { [patientId: string]: PatientImage[] } = {};
      dbImages.forEach((img: any) => {
        if (!imagesByPatientId[img.patientAccountId]) imagesByPatientId[img.patientAccountId] = [];
        imagesByPatientId[img.patientAccountId].push({
          id: img.id,
          uri: resolveLocalUri(img.uri),
          date: img.date,
          note: img.note || '',
        });
      });

      const accountsList: PatientAccount[] = dbAccs.map((row: any) => ({
        id: row.id,
        patientName: row.patientName,
        cases: casesByPatientId[row.id] || [],
        studentUid: row.studentUid,
        updatedAt: Number(row.updatedAt || Date.now()),
        medicalHistory: row.medicalHistory || '',
        images: imagesByPatientId[row.id] || [],
        patientWhatsapp: row.patientWhatsapp || '',
        assignedDoctorId: row.assignedDoctorId || 'main',
      }));

      const expensesQuery = `SELECT * FROM expenses WHERE doctorId = ? AND date >= ? AND date <= ?`;
      const expensesRes = await executeSql(expensesQuery, [profile.uid, fromStr, toStr]);
      const dbExpenses = expensesRes.rows || [];
      const expensesList: ExpenseEntry[] = dbExpenses.map((row: any) => ({
        id: row.id,
        category: row.category,
        amount: Number(row.amount || 0),
        date: row.date,
        note: row.note || '',
        assistantId: row.assistantId || undefined,
        doctorId: row.doctorId,
        createdAt: Number(row.createdAt || Date.now()),
      }));

      return { accounts: accountsList, expenses: expensesList };
    } catch (err) {
      console.error('[DataContext] fetchFinancialsForPeriod error:', err);
      return { accounts: [], expenses: [] };
    }
  };

  const fetchAssistantBalances = async (): Promise<AssistantBalanceDetail[]> => {
    if (!profile) return [];
    try {
      const astsRes = await loadLocal(ASSISTANTS_FILE);
      const doctorAssistants = astsRes.filter((a: any) => a.doctorId === profile.uid);
      const balances: AssistantBalanceDetail[] = [];

      for (const ast of doctorAssistants) {
        const earnedRes = await executeSql(`
          SELECT SUM(p.amount) as totalPayments 
          FROM payments p
          JOIN treatment_cases tc ON p.caseId = tc.id
          JOIN accounts_financials af ON tc.patientAccountId = af.id
          WHERE af.assignedDoctorId = ?
        `, [ast.id]);
        const totalPayments = Number(earnedRes.rows?.[0]?.totalPayments || 0);
        const totalEarned = totalPayments * (Number(ast.commission || 0) / 100);

        const withdrawnRes = await executeSql(`
          SELECT SUM(amount) as totalWithdrawn 
          FROM expenses 
          WHERE category = 'assistant_payment' AND assistantId = ?
        `, [ast.id]);
        const totalWithdrawn = Number(withdrawnRes.rows?.[0]?.totalWithdrawn || 0);
        const availableBalance = Math.max(0, totalEarned - totalWithdrawn);

        balances.push({
          id: ast.id,
          name: ast.name,
          commission: Number(ast.commission || 0),
          periodEarned: 0,
          periodWithdrawn: 0,
          totalEarned,
          totalWithdrawn,
          availableBalance,
        });
      }

      return balances;
    } catch (err) {
      console.error('[DataContext] fetchAssistantBalances error:', err);
      return [];
    }
  };

  // --- TEMPLATE ACTIONS ---
  const addTemplate = async (tmpl: Omit<TreatmentTemplate, 'id' | 'createdAt' | 'doctorId'>) => {
    if (!profile) return;
    try {
      const id = Math.random().toString(36).substring(2, 9);
      await executeSql(
        'INSERT INTO templates (id, name, materials, doctorId, createdAt, basePrice, expectedSessions) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [
          id,
          tmpl.name,
          JSON.stringify(tmpl.materials || []),
          profile.uid,
          Date.now(),
          tmpl.basePrice !== undefined ? tmpl.basePrice : null,
          tmpl.expectedSessions !== undefined ? tmpl.expectedSessions : null,
        ]
      );
      await refreshAll();
    } catch (err) {
      console.error('[DataContext] addTemplate error:', err);
    }
  };

  const deleteTemplate = async (id: string) => {
    if (!profile) return;
    try {
      await executeSql('DELETE FROM templates WHERE id = ?', [id]);
      await refreshAll();
    } catch (err) {
      console.error('[DataContext] deleteTemplate error:', err);
    }
  };

  const updateTemplate = async (id: string, tmpl: any) => {
    if (!profile) return;
    try {
      const updates: string[] = [];
      const params: any[] = [];

      if (tmpl.name !== undefined) {
        updates.push('name = ?');
        params.push(tmpl.name);
      }
      if (tmpl.materials !== undefined) {
        updates.push('materials = ?');
        params.push(JSON.stringify(tmpl.materials));
      }
      if (tmpl.basePrice !== undefined) {
        updates.push('basePrice = ?');
        params.push(tmpl.basePrice);
      }
      if (tmpl.expectedSessions !== undefined) {
        updates.push('expectedSessions = ?');
        params.push(tmpl.expectedSessions);
      }

      if (updates.length > 0) {
        params.push(id);
        await executeSql(`UPDATE templates SET ${updates.join(', ')} WHERE id = ?`, params);
      }
      await refreshAll();
    } catch (err) {
      console.error('[DataContext] updateTemplate error:', err);
    }
  };

  // --- ASSISTANT ACTIONS ---
  const addAssistant = async (nameOrObj: string | Omit<AssistantDoctor, 'id' | 'createdAt'>, comm?: number) => {
    if (!profile) return;
    try {
      const current = await loadLocal(ASSISTANTS_FILE);
      const name = typeof nameOrObj === 'string' ? nameOrObj : nameOrObj.name;
      const commission = typeof nameOrObj === 'string' ? comm || 0 : nameOrObj.commission;

      const newAst: AssistantDoctor = {
        id: Math.random().toString(36).substring(2, 9),
        name,
        commission: Number(commission || 0),
        createdAt: Date.now(),
        doctorId: profile.uid,
      } as any;
      const updated = [newAst, ...current];
      await saveLocal(ASSISTANTS_FILE, updated);
      await refreshAll();
    } catch (err) {
      console.error('[DataContext] addAssistant error:', err);
    }
  };

  const deleteAssistant = async (id: string) => {
    if (!profile) return;
    try {
      const current = await loadLocal(ASSISTANTS_FILE);
      const updated = current.filter((a: any) => a.id !== id);
      await saveLocal(ASSISTANTS_FILE, updated);
      await refreshAll();
    } catch (err) {
      console.error('[DataContext] deleteAssistant error:', err);
    }
  };

  const updateAssistant = async (id: string, name: string, commission: number) => {
    if (!profile) return;
    try {
      const current = await loadLocal(ASSISTANTS_FILE);
      const updated = current.map((a: any) => a.id === id ? { ...a, name, commission: Number(commission) } : a);
      await saveLocal(ASSISTANTS_FILE, updated);
      await refreshAll();
    } catch (err) {
      console.error('[DataContext] updateAssistant error:', err);
    }
  };

  // --- EXPENSE ACTIONS ---
  const addExpense = async (expense: Omit<ExpenseEntry, 'id' | 'createdAt' | 'doctorId'>) => {
    if (!profile) return;
    try {
      const id = Math.random().toString(36).substring(2, 9);
      await executeSql(
        'INSERT INTO expenses (id, category, amount, date, note, assistantId, doctorId, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        [
          id,
          expense.category,
          Number(expense.amount || 0),
          expense.date,
          expense.note || '',
          expense.assistantId || null,
          profile.uid,
          Date.now(),
        ]
      );
      await refreshAll();
    } catch (err) {
      console.error('[DataContext] addExpense error:', err);
    }
  };

  const deleteExpense = async (id: string) => {
    if (!profile) return;
    try {
      await executeSql('DELETE FROM expenses WHERE id = ?', [id]);
      await refreshAll();
    } catch (err) {
      console.error('[DataContext] deleteExpense error:', err);
    }
  };

  const updateExpense = async (id: string, updates: Partial<Omit<ExpenseEntry, 'id' | 'createdAt' | 'doctorId'>>) => {
    if (!profile) return;
    try {
      const fields: string[] = [];
      const params: any[] = [];
      if (updates.category !== undefined) {
        fields.push('category = ?');
        params.push(updates.category);
      }
      if (updates.amount !== undefined) {
        fields.push('amount = ?');
        params.push(Number(updates.amount));
      }
      if (updates.date !== undefined) {
        fields.push('date = ?');
        params.push(updates.date);
      }
      if (updates.note !== undefined) {
        fields.push('note = ?');
        params.push(updates.note || '');
      }
      if (updates.assistantId !== undefined) {
        fields.push('assistantId = ?');
        params.push(updates.assistantId || null);
      }

      if (fields.length > 0) {
        params.push(id);
        await executeSql(`UPDATE expenses SET ${fields.join(', ')} WHERE id = ?`, params);
      }
      await refreshAll();
    } catch (err) {
      console.error('[DataContext] updateExpense error:', err);
    }
  };

  const addExpenseCategory = async (category: string) => {
    try {
      const current = await loadLocal(EXPENSE_CATEGORIES_FILE);
      if (!current.includes(category)) {
        await saveLocal(EXPENSE_CATEGORIES_FILE, [...current, category]);
      }
    } catch (err) {
      console.error('[DataContext] addExpenseCategory error:', err);
    }
  };

  const deleteExpenseCategory = async (category: string) => {
    try {
      const current = await loadLocal(EXPENSE_CATEGORIES_FILE);
      await saveLocal(EXPENSE_CATEGORIES_FILE, current.filter((c: string) => c !== category));
    } catch (err) {
      console.error('[DataContext] deleteExpenseCategory error:', err);
    }
  };

  // --- CLINIC INVENTORY STUBS (Clinic inventory concept removed per user request) ---
  const updateInventoryQty = async () => {};
  const addInventoryItem = async () => {};
  const deleteInventoryItem = async () => {};
  const updateInventoryItem = async () => {};
  const addReceivedOrderItemsWithMapping = async () => {};

  return (
    <DataContext.Provider
      value={{
        accounts,
        inventory: [], // Empty clinic inventory stub
        templates,
        assistants,
        expenses,
        loading,
        refreshAll,
        addCase,
        addPayment,
        updatePayment,
        updateCaseStatus,
        deleteCase,
        updateCase,
        updateTreatmentPlan,
        updateLabCase,
        deleteAccount,
        updateMedicalHistory,
        updatePatientWhatsapp,
        addPatientImage,
        deletePatientImage,
        assignPatientDoctor,
        cleanOrphanImages,
        fetchPatientById,
        fetchPatientsPaginated,
        fetchFinancialsForPeriod,
        fetchAssistantBalances,
        updateInventoryQty,
        addInventoryItem,
        deleteInventoryItem,
        updateInventoryItem,
        addReceivedOrderItemsWithMapping,
        addTemplate,
        deleteTemplate,
        updateTemplate,
        addAssistant,
        deleteAssistant,
        updateAssistant,
        addExpense,
        deleteExpense,
        updateExpense,
        addExpenseCategory,
        deleteExpenseCategory,
      }}
    >
      {children}
    </DataContext.Provider>
  );
};

export const useData = () => {
  const context = useContext(DataContext);
  if (!context) throw new Error('useData must be used within a DataProvider');
  return context;
};
