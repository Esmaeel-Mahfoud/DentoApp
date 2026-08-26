import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';
import JSZip from 'jszip';
import { Buffer } from 'buffer';
import CryptoJS from 'crypto-js';

// Polyfill global crypto.getRandomValues if missing or non-functional in React Native / Web environment
if (typeof globalThis !== 'undefined') {
  if (!globalThis.crypto) {
    (globalThis as any).crypto = {} as any;
  }
  if (typeof globalThis.crypto.getRandomValues !== 'function') {
    globalThis.crypto.getRandomValues = function <T extends ArrayBufferView>(array: T): T {
      const uint8 = new Uint8Array(array.buffer, array.byteOffset, array.byteLength);
      for (let i = 0; i < uint8.length; i++) {
        uint8[i] = Math.floor(Math.random() * 256);
      }
      return array;
    };
  }
}

// Safely ensure CryptoJS WordArray.random does not throw "Native crypto module could not be used"
try {
  CryptoJS.lib.WordArray.random(4);
} catch (err) {
  (CryptoJS.lib.WordArray as any).random = function (nBytes: number) {
    const words: number[] = [];
    for (let i = 0; i < nBytes; i += 4) {
      const randomValue = Math.floor(Math.random() * 0x100000000);
      words.push(randomValue);
    }
    return (CryptoJS.lib.WordArray as any).create(words, nBytes);
  };
}
import { executeSql, webDB, saveWebDBTable } from './sqlite';
import { isNative, isElectron, isWeb, PlatformFileSystem, PlatformSharing, PlatformDocumentPicker } from '../utils/PlatformAdapter';

export const IMAGE_DIR = !isNative ? 'patient_images/' : (FileSystem.documentDirectory || '') + 'patient_images/';
export const ACCOUNTS_FILE = !isNative ? 'dento_accounts_v3' : (FileSystem.documentDirectory || '') + 'dento_accounts_v3.json';
export const INVENTORY_FILE = !isNative ? 'dento_inventory_v3' : (FileSystem.documentDirectory || '') + 'dento_inventory_v3.json';
export const TEMPLATES_FILE = !isNative ? 'dento_templates_v3' : (FileSystem.documentDirectory || '') + 'dento_templates_v3.json';

function mapRowOwnership(table: string, row: any, uid: string) {
  const updated = { ...row };
  if (table === 'appointments') {
    updated.studentUid = uid;
  } else if (table === 'accounts_financials') {
    updated.studentUid = uid;
    if (updated.assignedDoctorId) {
      updated.assignedDoctorId = uid;
    }
  } else if (table === 'inventory') {
    updated.userId = uid;
  } else if (table === 'templates') {
    updated.doctorId = uid;
  } else if (table === 'expenses') {
    updated.doctorId = uid;
  }
  return updated;
}

export const BackupService = {
  async sharePatient(patient: any) {
    try {
      const zip = new JSZip();
      
      const metadata = {
        app: 'ClinicManager',
        type: 'single_patient',
        version: '1.0',
        timestamp: Date.now()
      };
      
      // Sanitize patient data: Exclude clinical cases, appointments, costs, and payments.
      // Share only: Medical History, Phone Number (WhatsApp), and X-Ray Images with their notes.
      const sanitizedPatient = {
        id: patient.id,
        patientName: patient.patientName,
        medicalHistory: patient.medicalHistory,
        studentUid: patient.studentUid,
        updatedAt: patient.updatedAt,
        patientWhatsapp: patient.patientWhatsapp || '',
        images: patient.images || [],
        appointments: [],
        cases: []
      };

      zip.file('patient.json', JSON.stringify({ metadata, patient: sanitizedPatient }));
      
      // Add patient's images
      if (patient.images && patient.images.length > 0) {
        const imgFolder = zip.folder('images');
        for (const img of patient.images) {
          if (!img.uri) continue;
          const fileName = img.uri.split('/').pop();
          if (fileName) {
            if (!isNative) {
              // On web, if it is already base64, we can store it directly
              if (img.uri.startsWith('data:')) {
                const rawBase64 = img.uri.split(',')[1];
                imgFolder?.file(fileName, rawBase64, { base64: true });
              }
            } else {
              const fileUri = IMAGE_DIR + fileName;
              const info = await FileSystem.getInfoAsync(fileUri);
              if (info.exists) {
                const content = await FileSystem.readAsStringAsync(fileUri, { encoding: FileSystem.EncodingType.Base64 });
                imgFolder?.file(fileName, content, { base64: true });
              }
            }
          }
        }
      }
      
      const base64 = await zip.generateAsync({ type: 'base64' });
      const ptName = patient.patientName || 'patient';
      const sanitizedName = ptName.replace(/[^a-z0-9]/gi, '_').toLowerCase();
      const filename = `patient_${sanitizedName}.dento`;
      
      if (!isNative) {
        const uri = 'data:application/octet-stream;base64,' + base64;
        const link = document.createElement('a');
        link.href = uri;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        return true;
      } else {
        const zipUri = (FileSystem.cacheDirectory || '') + filename;
        await FileSystem.writeAsStringAsync(zipUri, base64, { encoding: FileSystem.EncodingType.Base64 });
        
        if (await Sharing.isAvailableAsync()) {
          await Sharing.shareAsync(zipUri, {
            mimeType: 'application/x-dento',
            dialogTitle: `مشاركة سجل ${ptName}`,
          });
        }
      }
      return true;
    } catch (error) {
      console.error('Share Patient Error:', error);
      throw error;
    }
  },

  async importPatientFromFile(fileUri: string, currentUid: string) {
    try {
      let base64;
      if (!isNative) {
        const response = await fetch(fileUri);
        const blob = await response.blob();
        base64 = await new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onloadend = () => {
            const raw = reader.result as string;
            resolve(raw.split(',')[1]);
          };
          reader.readAsDataURL(blob);
        });
      } else {
        base64 = await FileSystem.readAsStringAsync(fileUri, { encoding: FileSystem.EncodingType.Base64 });
      }

      const zip = await JSZip.loadAsync(base64, { base64: true });
      
      const patientJsonStr = await zip.file('patient.json')?.async('string');
      if (!patientJsonStr) throw new Error('الملف غير صالح: بيانات المريض مفقودة');
      
      const { metadata, patient } = JSON.parse(patientJsonStr);
      if (metadata?.type !== 'single_patient') throw new Error('الملف غير صالح: ليس ملف مريض واحد');

      // Update studentUid to match current user
      patient.studentUid = currentUid;

      // 1. Restore Images (On native only, on web they reside base64 inside metadata/JSON)
      if (isNative) {
        const imgFolder = zip.folder('images');
        if (imgFolder) {
          await FileSystem.makeDirectoryAsync(IMAGE_DIR, { intermediates: true });
          const files = Object.keys(imgFolder.files);
          for (const fileName of files) {
            if (fileName.endsWith('/')) continue;
            const shortName = fileName.replace('images/', '');
            const content = await imgFolder.file(fileName)?.async('base64');
            if (content) {
              await FileSystem.writeAsStringAsync(IMAGE_DIR + shortName, content, { encoding: FileSystem.EncodingType.Base64 });
            }
          }
        }
      }

      // 1b. Restore incoming patient appointments
      if (patient.appointments && patient.appointments.length > 0) {
        try {
          const localApptsStr = await AsyncStorage.getItem(`appts_v4_${currentUid}`);
          let localAppts = localApptsStr ? JSON.parse(localApptsStr) : [];
          
          patient.appointments.forEach((incomingAppt: any) => {
            if (!localAppts.some((a: any) => a.id === incomingAppt.id)) {
              localAppts.push({
                ...incomingAppt,
                studentUid: currentUid
              });
            }
          });
          
          await AsyncStorage.setItem(`appts_v4_${currentUid}`, JSON.stringify(localAppts));
        } catch (apptErr) {
          console.error('[importPatientFromFile] Failed to merge patient appointments:', apptErr);
        }
      }

      // 2. Merge directly into SQLite accounts_financials
      const dbResult = await executeSql(
        'SELECT * FROM accounts_financials WHERE patientName = ? AND studentUid = ?',
        [patient.patientName, currentUid]
      );
      const existingInDb = dbResult.rows || [];
      if (existingInDb.length === 0) {
        await executeSql(
          'INSERT INTO accounts_financials (id, patientName, cases, studentUid, updatedAt, medicalHistory, images, patientWhatsapp) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
          [
            patient.id || Math.random().toString(36).substring(2, 9),
            patient.patientName,
            JSON.stringify(patient.cases || []),
            currentUid,
            Date.now(),
            patient.medicalHistory || '',
            JSON.stringify(patient.images || []),
            patient.patientWhatsapp || ''
          ]
        );
      } else {
        const row = existingInDb[0];
        let existingCases: any[] = [];
        let existingImages: any[] = [];
        try {
          existingCases = typeof row.cases === 'string' ? JSON.parse(row.cases) : (row.cases || []);
        } catch {
          existingCases = [];
        }
        try {
          existingImages = typeof row.images === 'string' ? JSON.parse(row.images) : (row.images || []);
        } catch {
          existingImages = [];
        }

        const incomingCases = patient.cases || [];
        incomingCases.forEach((ic: any) => {
          if (!existingCases.some((ec: any) => ec.id === ic.id)) {
            existingCases.push(ic);
          }
        });

        const incomingImages = patient.images || [];
        incomingImages.forEach((ii: any) => {
          if (!existingImages.some((ei: any) => ei.id === ii.id)) {
            existingImages.push(ii);
          }
        });

        await executeSql(
          'UPDATE accounts_financials SET cases = ?, images = ?, medicalHistory = ?, patientWhatsapp = ?, updatedAt = ? WHERE id = ?',
          [
            JSON.stringify(existingCases),
            JSON.stringify(existingImages),
            patient.medicalHistory || row.medicalHistory || '',
            patient.patientWhatsapp || row.patientWhatsapp || '',
            Date.now(),
            row.id
          ]
        );
      }

      // 3. Fallback/Local File Sync for accounts
      let accounts = [];
      if (!isNative) {
        const content = await AsyncStorage.getItem(ACCOUNTS_FILE);
        if (content) accounts = JSON.parse(content);
      } else {
        const info = await FileSystem.getInfoAsync(ACCOUNTS_FILE);
        if (info.exists) {
          const content = await FileSystem.readAsStringAsync(ACCOUNTS_FILE);
          accounts = JSON.parse(content);
        }
      }
      
      const idx = accounts.findIndex((a: any) => a.id === patient.id || (a.patientName === patient.patientName));
      if (idx === -1) {
        accounts.push(patient);
      } else {
        accounts[idx].studentUid = currentUid;
        accounts[idx].updatedAt = Date.now();
        
        const existingCases = accounts[idx].cases || [];
        const incomingCases = patient.cases || [];
        incomingCases.forEach((ic: any) => {
          if (!existingCases.some((ec: any) => ec.id === ic.id)) existingCases.push(ic);
        });
        accounts[idx].cases = existingCases;
        
        const existingImgs = accounts[idx].images || [];
        const incomingImgs = patient.images || [];
        incomingImgs.forEach((ii: any) => {
          if (!existingImgs.some((ei: any) => ei.id === ii.id)) existingImgs.push(ii);
        });
        accounts[idx].images = existingImgs;
      }
      
      if (!isNative) {
        await AsyncStorage.setItem(ACCOUNTS_FILE, JSON.stringify(accounts));
      } else {
        await FileSystem.writeAsStringAsync(ACCOUNTS_FILE, JSON.stringify(accounts));
      }

      return { success: true, patientName: patient.patientName };
    } catch (error) {
      console.error('Import Patient Error:', error);
      throw error;
    }
  },

  async createBackup(uid: string, deleteAfter: boolean, secretPassword?: string) {
    try {
      const zip = new JSZip();
      
      // 1. Gather all AsyncStorage data (Profile, Appts, Local Settings)
      const asyncKeys = [
        `user_profile_${uid}`,
        `appts_v4_${uid}`,
        `orders_${uid}`,
        'local_currency_pref',
        'local_language_pref'
      ];
      
      const dbData: Record<string, string | null> = {};
      for (const key of asyncKeys) {
        dbData[key] = await AsyncStorage.getItem(key);
      }

      // 2. Gather SQLite data
      const tables = [
        'appointments',
        'accounts_financials',
        'treatment_cases',
        'payments',
        'patient_images',
        'inventory',
        'materials',
        'templates',
        'expenses'
      ];
      const sqliteData: Record<string, any[]> = {};
      for (const table of tables) {
        try {
          const res = await executeSql(`SELECT * FROM ${table}`);
          sqliteData[table] = res.rows || [];
        } catch (e) {
          console.error(`[Backup] Failed to fetch SQLite table ${table}:`, e);
          sqliteData[table] = [];
        }
      }

      // 3. Gather FileSystem backup data (as fallback / safety copy)
      const fileData: Record<string, string | null> = {};
      if (!isNative) {
        fileData['accounts'] = await AsyncStorage.getItem(ACCOUNTS_FILE);
        fileData['inventory'] = await AsyncStorage.getItem(INVENTORY_FILE);
        fileData['templates'] = await AsyncStorage.getItem(TEMPLATES_FILE);
      } else {
        const fsFiles = [
          { key: 'accounts', path: ACCOUNTS_FILE },
          { key: 'inventory', path: INVENTORY_FILE },
          { key: 'templates', path: TEMPLATES_FILE }
        ];

        for (const item of fsFiles) {
          const info = await FileSystem.getInfoAsync(item.path);
          if (info.exists) {
            fileData[item.key] = await FileSystem.readAsStringAsync(item.path);
          }
        }
      }
      
      // Add metadata/signature
      let activePassword = secretPassword;
      if (!activePassword) {
        try {
          activePassword = (await AsyncStorage.getItem(`backup_secret_password_${uid}`)) || undefined;
        } catch {}
      }
      const isEncrypted = Boolean(activePassword && activePassword.trim().length > 0);
      const metadata = {
        app: 'ClinicManager',
        version: '1.0',
        timestamp: Date.now(),
        uid: uid,
        encrypted: isEncrypted,
      };
      
      if (isEncrypted) {
        const payloadString = JSON.stringify({ dbData, fileData, sqliteData });
        const encryptedPayload = CryptoJS.AES.encrypt(payloadString, activePassword!.trim()).toString();
        zip.file('data.json', JSON.stringify({ metadata, payload: encryptedPayload }));
      } else {
        zip.file('data.json', JSON.stringify({ metadata, dbData, fileData, sqliteData }));
      }
      
      // 4. Gather Images (On native only, on web they are embedded as strings in the JSON itself)
      if (isNative) {
        const dirInfo = await FileSystem.getInfoAsync(IMAGE_DIR);
        if (dirInfo.exists && dirInfo.isDirectory) {
          const files = await FileSystem.readDirectoryAsync(IMAGE_DIR);
          const imgFolder = zip.folder('images');
          
          for (const fileName of files) {
            const fileUri = IMAGE_DIR + fileName;
            const content = await FileSystem.readAsStringAsync(fileUri, { encoding: FileSystem.EncodingType.Base64 });
            imgFolder?.file(fileName, content, { base64: true });
          }
        }
      }
      
      // 5. Generate Zip
      const base64 = await zip.generateAsync({ type: 'base64' });
      const filename = `backup_clinic_${new Date().toISOString().split('T')[0]}.dentobackup.zip`;
      
      if (!isNative) {
        const uri = 'data:application/zip;base64,' + base64;
        const link = document.createElement('a');
        link.href = uri;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        
        if (deleteAfter) {
          await AsyncStorage.multiRemove(asyncKeys.filter(k => k !== `user_profile_${uid}`));
          await AsyncStorage.removeItem(ACCOUNTS_FILE);
          await AsyncStorage.removeItem(INVENTORY_FILE);
          await AsyncStorage.removeItem(TEMPLATES_FILE);
          // Delete SQLite tables
          for (const table of tables) {
            await executeSql(`DELETE FROM ${table}`);
          }
        }
        return true;
      } else {
        const zipUri = (FileSystem.cacheDirectory || '') + filename;
        await FileSystem.writeAsStringAsync(zipUri, base64, { encoding: FileSystem.EncodingType.Base64 });
        
        // Share
        if (await Sharing.isAvailableAsync()) {
          await Sharing.shareAsync(zipUri, {
            mimeType: 'application/zip',
            dialogTitle: 'حفظ النسخة الاحتياطية',
            UTI: 'public.zip-archive'
          });
        }

        // Delete if requested
        if (deleteAfter) {
          await AsyncStorage.multiRemove(asyncKeys.filter(k => k !== `user_profile_${uid}`));
          const fsFiles = [
            { path: ACCOUNTS_FILE },
            { path: INVENTORY_FILE },
            { path: TEMPLATES_FILE }
          ];
          for (const item of fsFiles) {
            await FileSystem.deleteAsync(item.path, { idempotent: true });
          }
          // Delete SQLite tables
          for (const table of tables) {
            await executeSql(`DELETE FROM ${table}`);
          }
          const dirInfo = await FileSystem.getInfoAsync(IMAGE_DIR);
          if (dirInfo.exists) {
            await FileSystem.deleteAsync(IMAGE_DIR, { idempotent: true });
            await FileSystem.makeDirectoryAsync(IMAGE_DIR, { intermediates: true });
          }
        }
      }
      
      return true;
    } catch (error) {
      console.error('Backup Error:', error);
      throw error;
    }
  },

  async restoreBackupFromFileUri(fileUri: string, uid: string, secretPassword?: string) {
    // 1. Backups for Rollback (Atomic protection)
    const backupAsyncStorage: Record<string, string | null> = {};
    const backupWebDB: Record<string, any[]> = {};
    const backupFileSystem: Record<string, string | null> = {};
    let sqliteTxActive = false;

    try {
      // Gather current state for rollback
      if (!isNative) {
        for (const tbl in webDB) {
          backupWebDB[tbl] = JSON.parse(JSON.stringify(webDB[tbl]));
        }
      }

      const keysToBackup = [
        `appts_v4_${uid}`,
        `orders_${uid}`,
        'local_currency_pref',
        'local_language_pref',
        'accounts',
        'inventory',
        'templates'
      ];
      for (const k of keysToBackup) {
        try {
          backupAsyncStorage[k] = await AsyncStorage.getItem(k);
        } catch {}
      }

      if (isNative) {
        const fsFiles = [
          { key: 'accounts', path: ACCOUNTS_FILE },
          { key: 'inventory', path: INVENTORY_FILE },
          { key: 'templates', path: TEMPLATES_FILE }
        ];
        for (const item of fsFiles) {
          try {
            const info = await FileSystem.getInfoAsync(item.path);
            if (info.exists) {
              backupFileSystem[item.key] = await FileSystem.readAsStringAsync(item.path);
            }
          } catch {}
        }
      }

      let base64;
      if (!isNative) {
        const response = await fetch(fileUri);
        const blob = await response.blob();
        base64 = await new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onloadend = () => {
            const raw = reader.result as string;
            resolve(raw.split(',')[1]);
          };
          reader.readAsDataURL(blob);
        });
      } else {
        base64 = await FileSystem.readAsStringAsync(fileUri, { encoding: FileSystem.EncodingType.Base64 });
      }
      
      const zip = await JSZip.loadAsync(base64, { base64: true });
      
      // 1. Verify data.json
      const dataJson = await zip.file('data.json')?.async('string');
      if (!dataJson) throw new Error('الملف غير صالح: لا يحتوي على بيانات');
      
      const parsedRaw = JSON.parse(dataJson);
      const metadata = parsedRaw.metadata;
      
      // Signature Check
      if (metadata?.app !== 'ClinicManager') throw new Error('الملف غير صالح: غير متوافق مع تطبيق مدير العيادة');
      
      let dbData: any;
      let fileData: any;
      let sqliteData: any;

      if (metadata?.encrypted) {
        let pwdToTry = secretPassword?.trim();
        if (!pwdToTry) {
          try {
            const stored = await AsyncStorage.getItem(`backup_secret_password_${uid}`);
            if (stored?.trim()) pwdToTry = stored.trim();
          } catch {}
        }

        if (!pwdToTry) {
          throw new Error('PASSWORD_REQUIRED');
        }

        try {
          const decryptedBytes = CryptoJS.AES.decrypt(parsedRaw.payload, pwdToTry);
          const decryptedText = decryptedBytes.toString(CryptoJS.enc.Utf8);
          if (!decryptedText) {
            throw new Error('INVALID_PASSWORD');
          }
          const decryptedJson = JSON.parse(decryptedText);
          dbData = decryptedJson.dbData;
          fileData = decryptedJson.fileData;
          sqliteData = decryptedJson.sqliteData;
        } catch (e: any) {
          if (e.message === 'INVALID_PASSWORD' || e.message === 'PASSWORD_REQUIRED') {
            throw e;
          }
          throw new Error('INVALID_PASSWORD');
        }
      } else {
        dbData = parsedRaw.dbData;
        fileData = parsedRaw.fileData;
        sqliteData = parsedRaw.sqliteData;
      }
      
      // Start SQLite Transaction on Native for absolute safety
      if (isNative) {
        await executeSql('BEGIN TRANSACTION;');
        sqliteTxActive = true;
      }

      // 2. Overwrite Images (Native only) - Delete old image directory first
      if (isNative) {
        const dirInfo = await FileSystem.getInfoAsync(IMAGE_DIR);
        if (dirInfo.exists) {
          await FileSystem.deleteAsync(IMAGE_DIR, { idempotent: true });
        }
        await FileSystem.makeDirectoryAsync(IMAGE_DIR, { intermediates: true });

        const imgFolder = zip.folder('images');
        if (imgFolder) {
          const files = Object.keys(imgFolder.files);
          for (const fileName of files) {
            if (fileName.endsWith('/')) continue;
            const shortName = fileName.replace('images/', '');
            const content = await imgFolder.file(fileName)?.async('base64');
            if (content) {
              await FileSystem.writeAsStringAsync(IMAGE_DIR + shortName, content, { encoding: FileSystem.EncodingType.Base64 });
            }
          }
        }
      }
      
      // 3. Overwrite AsyncStorage Data (Appts, Orders, Prefs)
      // Any doctor must be able to load this file and translate data ownership to their own UID!
      if (dbData) {
        for (const originalKey in dbData) {
          const incomingValue = dbData[originalKey];
          if (!incomingValue) continue;
          
          if (originalKey.includes('appts_v4') || originalKey.includes('orders')) {
            // Re-map the key to the current restoring user ID
            const targetKey = originalKey.includes('appts_v4') ? `appts_v4_${uid}` : `orders_${uid}`;
            
            let parsedIncoming = JSON.parse(incomingValue);
            if (Array.isArray(parsedIncoming)) {
              // Ownership mapping: change appointments studentUid to restoring doctor
              parsedIncoming = parsedIncoming.map(a => ({ ...a, studentUid: uid }));
            }
            // Overwrite cleanly
            await AsyncStorage.setItem(targetKey, JSON.stringify(parsedIncoming));
          } else if (originalKey === 'local_currency_pref' || originalKey === 'local_language_pref') {
            await AsyncStorage.setItem(originalKey, incomingValue);
          }
        }
      }

      // 4. Populate SQLite tables
      if (sqliteData) {
        console.log('[Restore] Found sqliteData in backup. Loading tables...');
        const tables = Object.keys(sqliteData);
        for (const table of tables) {
          try {
            // Clear current records
            await executeSql(`DELETE FROM ${table}`);
            
            const rows = sqliteData[table];
            if (Array.isArray(rows)) {
              for (const row of rows) {
                const mappedRow = mapRowOwnership(table, row, uid);
                const keys = Object.keys(mappedRow);
                if (keys.length === 0) continue;
                
                const placeholders = keys.map(() => '?').join(', ');
                const sql = `INSERT INTO ${table} (${keys.join(', ')}) VALUES (${placeholders})`;
                const params = keys.map(k => {
                  const val = mappedRow[k];
                  if (typeof val === 'object' && val !== null) {
                    return JSON.stringify(val);
                  }
                  return val;
                });
                await executeSql(sql, params);
              }
            }
          } catch (tableErr) {
            console.error(`[Restore] Failed to restore table ${table}:`, tableErr);
            throw tableErr; // Propagate to trigger atomic rollback!
          }
        }
      } else if (fileData) {
        // Fallback for older backups
        console.log('[Restore] sqliteData not found in backup. Running fallback SQLite population from fileData and dbData...');
        // Clear tables
        await executeSql('DELETE FROM appointments');
        await executeSql('DELETE FROM accounts_financials');
        await executeSql('DELETE FROM inventory');
        await executeSql('DELETE FROM templates');

        // Populate appointments
        if (dbData && dbData[`appts_v4_${uid}`]) {
          try {
            const appts = JSON.parse(dbData[`appts_v4_${uid}`]);
            if (Array.isArray(appts)) {
              for (const appt of appts) {
                await executeSql(
                  'INSERT INTO appointments (id, patientName, date, time, status, studentUid, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?)',
                  [appt.id, appt.patientName, appt.date, appt.time, appt.status, uid, appt.createdAt || Date.now()]
                );
              }
            }
          } catch (e) {
            console.error('[Restore Fallback] Failed to restore appointments:', e);
            throw e;
          }
        }

        // Populate accounts_financials
        if (fileData && fileData['accounts']) {
          try {
            const accounts = JSON.parse(fileData['accounts']);
            if (Array.isArray(accounts)) {
              for (const acc of accounts) {
                await executeSql(
                  'INSERT INTO accounts_financials (id, patientName, cases, studentUid, updatedAt, medicalHistory, images, patientWhatsapp) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
                  [
                    acc.id,
                    acc.patientName,
                    JSON.stringify(acc.cases || []),
                    uid,
                    acc.updatedAt || Date.now(),
                    acc.medicalHistory || '',
                    JSON.stringify(acc.images || []),
                    acc.patientWhatsapp || ''
                  ]
                );
              }
            }
          } catch (e) {
            console.error('[Restore Fallback] Failed to restore accounts:', e);
            throw e;
          }
        }

        // Populate inventory
        if (fileData && fileData['inventory']) {
          try {
            const items = JSON.parse(fileData['inventory']);
            if (Array.isArray(items)) {
              for (const item of items) {
                await executeSql(
                  'INSERT INTO inventory (id, name, category, quantity, unit, minQuantity, userId, company, color, size) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
                  [
                    item.id,
                    item.name,
                    item.category,
                    item.quantity,
                    item.unit,
                    item.minQuantity,
                    uid,
                    item.company || '',
                    item.color || '',
                    item.size || ''
                  ]
                );
              }
            }
          } catch (e) {
            console.error('[Restore Fallback] Failed to restore inventory:', e);
            throw e;
          }
        }

        // Populate templates
        if (fileData && fileData['templates']) {
          try {
            const tmpls = JSON.parse(fileData['templates']);
            if (Array.isArray(tmpls)) {
              for (const tmpl of tmpls) {
                await executeSql(
                  'INSERT INTO templates (id, name, materials, doctorId, createdAt) VALUES (?, ?, ?, ?, ?)',
                  [
                    tmpl.id,
                    tmpl.name,
                    JSON.stringify(tmpl.materials || []),
                    uid,
                    tmpl.createdAt || Date.now()
                  ]
                );
              }
            }
          } catch (e) {
            console.error('[Restore Fallback] Failed to restore templates:', e);
            throw e;
          }
        }
      }
  
      // 5. Overwrite FileSystem / Local Storage Backup Data
      if (fileData) {
        const fsFiles = [
          { key: 'accounts', path: ACCOUNTS_FILE },
          { key: 'inventory', path: INVENTORY_FILE },
          { key: 'templates', path: TEMPLATES_FILE }
        ];
  
        for (const item of fsFiles) {
          const incomingValue = fileData[item.key];
          if (!incomingValue) {
            if (!isNative) {
              await AsyncStorage.removeItem(item.path);
            } else {
              await FileSystem.deleteAsync(item.path, { idempotent: true });
            }
            continue;
          }
  
          let parsed = JSON.parse(incomingValue);
          if (Array.isArray(parsed)) {
            parsed = parsed.map((it: any) => {
              const updated = { ...it };
              if (item.key === 'accounts') {
                updated.studentUid = uid;
              } else if (item.key === 'inventory') {
                updated.userId = uid;
              } else if (item.key === 'templates') {
                updated.doctorId = uid;
              }
              return updated;
            });
          }
  
          const finalData = JSON.stringify(parsed);
          if (!isNative) {
            await AsyncStorage.setItem(item.path, finalData);
          } else {
            await FileSystem.writeAsStringAsync(item.path, finalData);
          }
        }
      }
      
      // Commit SQLite Transaction on Native
      if (isNative && sqliteTxActive) {
        await executeSql('COMMIT;');
        sqliteTxActive = false;
      }

      return true;
    } catch (error) {
      console.error('restoreBackupFromFileUri Error:', error);

      // --- ATOMIC ROLLBACK IN ACTION ---

      // 1. Rollback SQLite Transaction on Native
      if (isNative && sqliteTxActive) {
        try {
          await executeSql('ROLLBACK;');
        } catch (rollbackErr) {
          console.error('[Rollback] Failed to execute SQLite ROLLBACK:', rollbackErr);
        }
      }

      // 2. Rollback Web DB Memory Cache
      if (!isNative) {
        for (const tbl in backupWebDB) {
          try {
            webDB[tbl] = backupWebDB[tbl];
            await saveWebDBTable(tbl);
          } catch (webRollbackErr) {
            console.error('[Rollback] Failed to restore web table ' + tbl, webRollbackErr);
          }
        }
      }

      // 3. Rollback AsyncStorage Data
      for (const k in backupAsyncStorage) {
        try {
          const val = backupAsyncStorage[k];
          if (val === null) {
            await AsyncStorage.removeItem(k);
          } else {
            await AsyncStorage.setItem(k, val);
          }
        } catch (asRollbackErr) {
          console.error('[Rollback] Failed to restore AsyncStorage key ' + k, asRollbackErr);
        }
      }

      // 4. Rollback FileSystem Fallback Files on Native
      if (isNative) {
        const fsFiles = [
          { key: 'accounts', path: ACCOUNTS_FILE },
          { key: 'inventory', path: INVENTORY_FILE },
          { key: 'templates', path: TEMPLATES_FILE }
        ];
        for (const item of fsFiles) {
          try {
            const val = backupFileSystem[item.key];
            if (val === undefined || val === null) {
              await FileSystem.deleteAsync(item.path, { idempotent: true });
            } else {
              await FileSystem.writeAsStringAsync(item.path, val);
            }
          } catch (fsRollbackErr) {
            console.error('[Rollback] Failed to restore FileSystem file ' + item.path, fsRollbackErr);
          }
        }
      }

      throw error;
    }
  },

  async restoreBackup(uid: string) {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['application/octet-stream', 'application/zip'],
        copyToCacheDirectory: true
      });
      
      if (result.canceled) return false;
      
      const fileUri = result.assets[0].uri;
      return await this.restoreBackupFromFileUri(fileUri, uid);
    } catch (error) {
      console.error('Restore Error:', error);
      throw error;
    }
  }
};
