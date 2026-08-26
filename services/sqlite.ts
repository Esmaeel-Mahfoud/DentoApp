import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { isNative, isElectron, isWeb } from '../utils/PlatformAdapter';

// Dynamically require expo-sqlite only on Native to prevent compilation crashes on Web
let SQLite: any = null;
if (isNative) {
  try {
    SQLite = require('expo-sqlite');
  } catch (e) {
    console.warn('[SQLite] Failed to load native expo-sqlite:', e);
  }
}

// In-memory web database cache
export const webDB: { [table: string]: any[] } = {};
let dbInstance: any = null;

// Initialize Web Database table cache from AsyncStorage
async function initWebDBTable(tableName: string) {
  try {
    const saved = await AsyncStorage.getItem(`sqlite_web_table_${tableName}`);
    webDB[tableName] = saved ? JSON.parse(saved) : [];
  } catch (e) {
    webDB[tableName] = [];
    console.error(`[SQLite] Error loading table ${tableName} on Web:`, e);
  }
}

// Save Web Database table to AsyncStorage
export async function saveWebDBTable(tableName: string) {
  try {
    await AsyncStorage.setItem(`sqlite_web_table_${tableName}`, JSON.stringify(webDB[tableName] || []));
  } catch (e) {
    console.error(`[SQLite] Error saving table ${tableName} on Web:`, e);
  }
}

/**
 * Execute a SQL query (INSERT, UPDATE, DELETE, SELECT)
 * Supports Promise-based async/await. Works seamlessly on both Web and Native platforms.
 */
export async function executeSql(
  sql: string,
  params: any[] = []
): Promise<{ rows: any[]; insertId?: number; rowsAffected: number }> {
  // --- NATIVE PLATFORM EXECUTION ---
  if (isNative && SQLite) {
    try {
      if (!dbInstance) {
        dbInstance = SQLite.openDatabaseSync('dento_sqlite.db');
      }

      const trimmedSql = sql.trim().toLowerCase();
      if (trimmedSql.startsWith('select') || trimmedSql.startsWith('pragma')) {
        const rows = await dbInstance.getAllAsync(sql, params);
        return { rows: rows || [], rowsAffected: 0 };
      } else {
        const result = await dbInstance.runAsync(sql, params);
        return {
          rows: [],
          insertId: result.lastInsertRowId,
          rowsAffected: result.changes,
        };
      }
    } catch (err) {
      console.error('[SQLite] Native query execution failed:', err);
      throw err;
    }
  }

  // --- ELECTRON DESKTOP EXECUTION (IPC BRIDGE) ---
  if (isElectron) {
    try {
      const globalWindow = typeof window !== 'undefined' ? (window as any) : null;
      const electron = globalWindow?.electron || globalWindow?.ipcRenderer;
      if (electron && typeof electron.invoke === 'function') {
        const result = await electron.invoke('sqlite:execute', { sql, params });
        if (result) {
          return {
            rows: result.rows || [],
            insertId: result.insertId,
            rowsAffected: result.rowsAffected || 0,
          };
        }
      }
    } catch (err) {
      console.warn('[SQLite] Electron IPC execution failed, falling back to Web storage:', err);
    }
  }

  // --- WEB PLATFORM EXECUTION (SIMULATOR FALLBACK) ---
  const trimmed = sql.trim();
  const lower = trimmed.toLowerCase();

  // Handle SQL Transactions and PRAGMA safely on Web
  if (lower.startsWith('begin') || lower.startsWith('commit') || lower.startsWith('rollback') || lower.startsWith('pragma')) {
    return { rows: [], rowsAffected: 0 };
  }

  // Handle CREATE TABLE
  if (lower.startsWith('create table')) {
    const match = trimmed.match(/create\s+table\s+if\s+not\s+exists\s+(\w+)/i) || trimmed.match(/create\s+table\s+(\w+)/i);
    if (match) {
      const tableName = match[1];
      if (!webDB[tableName]) {
        await initWebDBTable(tableName);
      }
    }
    return { rows: [], rowsAffected: 0 };
  }

  // Handle INSERT INTO table (col1, col2) VALUES (?, ?)
  if (lower.startsWith('insert into')) {
    const match = trimmed.match(/insert\s+into\s+(\w+)\s*\(([^)]+)\)\s*values\s*\(([^)]+)\)/i);
    if (match) {
      const tableName = match[1];
      const cols = match[2].split(',').map(s => s.trim());
      
      const row: any = {};
      cols.forEach((col, idx) => {
        row[col] = params[idx];
      });

      if (!webDB[tableName]) {
        await initWebDBTable(tableName);
      }
      webDB[tableName].push(row);
      await saveWebDBTable(tableName);
      return { rows: [], insertId: Date.now(), rowsAffected: 1 };
    }
  }

  // Handle UPDATE table SET col1 = ?, col2 = ? WHERE id = ?
  if (lower.startsWith('update')) {
    const match = trimmed.match(/update\s+(\w+)\s+set\s+(.+?)(?:\s+where\s+(.+))?$/i);
    if (match) {
      const tableName = match[1];
      const setClause = match[2];
      const whereClause = match[3];

      if (!webDB[tableName]) {
        await initWebDBTable(tableName);
      }

      let paramIndex = 0;
      const sets = setClause.split(',').map(s => {
        const parts = s.split('=');
        const col = parts[0].trim();
        const valStr = parts[1].trim();
        let value: any;
        if (valStr === '?') {
          value = params[paramIndex++];
        } else {
          value = valStr.replace(/['"]/g, '');
        }
        return { col, value };
      });

      let whereCol = '';
      let whereVal: any = null;
      if (whereClause) {
        const whereParts = whereClause.split('=');
        if (whereParts.length === 2) {
          whereCol = whereParts[0].trim();
          const whereValStr = whereParts[1].trim();
          if (whereValStr === '?') {
            whereVal = params[paramIndex++];
          } else {
            whereVal = whereValStr.replace(/['"]/g, '');
          }
        }
      }

      let rowsAffected = 0;
      webDB[tableName] = webDB[tableName].map(row => {
        if (!whereCol || row[whereCol] === whereVal) {
          rowsAffected++;
          const updatedRow = { ...row };
          sets.forEach(({ col, value }) => {
            updatedRow[col] = value;
          });
          return updatedRow;
        }
        return row;
      });

      if (rowsAffected > 0) {
        await saveWebDBTable(tableName);
      }
      return { rows: [], rowsAffected };
    }
  }

  // Handle DELETE FROM table WHERE id = ?
  if (lower.startsWith('delete')) {
    const match = trimmed.match(/delete\s+from\s+(\w+)(?:\s+where\s+(.+))?$/i);
    if (match) {
      const tableName = match[1];
      const whereClause = match[2];

      if (!webDB[tableName]) {
        await initWebDBTable(tableName);
      }

      let whereCol = '';
      let whereVal: any = null;
      if (whereClause) {
        const whereParts = whereClause.split('=');
        if (whereParts.length === 2) {
          whereCol = whereParts[0].trim();
          const whereValStr = whereParts[1].trim();
          if (whereValStr === '?') {
            whereVal = params[0];
          } else {
            whereVal = whereValStr.replace(/['"]/g, '');
          }
        }
      }

      const initialLength = webDB[tableName].length;
      if (whereCol) {
        webDB[tableName] = webDB[tableName].filter(row => row[whereCol] !== whereVal);
      } else {
        webDB[tableName] = [];
      }
      const rowsAffected = initialLength - webDB[tableName].length;
      if (rowsAffected > 0) {
        await saveWebDBTable(tableName);
      }
      return { rows: [], rowsAffected };
    }
  }

  // Handle SELECT * FROM table WHERE studentUid = ? ORDER BY updatedAt DESC
  if (lower.startsWith('select')) {
    const match = trimmed.match(/select\s+(.+?)\s+from\s+(\w+)(?:\s+where\s+(.+?))?(?:\s+order\s+by\s+(.+))?$/i);
    if (match) {
      const tableName = match[2].trim();
      const whereClause = match[3] ? match[3].trim() : '';
      const orderByClause = match[4] ? match[4].trim() : '';

      if (!webDB[tableName]) {
        await initWebDBTable(tableName);
      }

      let filtered = [...webDB[tableName]];

      // Filter
      if (whereClause) {
        const whereParts = whereClause.split('=');
        if (whereParts.length === 2) {
          const col = whereParts[0].trim();
          const valStr = whereParts[1].trim();
          let val: any;
          if (valStr === '?') {
            val = params[0];
          } else {
            val = valStr.replace(/['"]/g, '');
          }
          filtered = filtered.filter(row => row[col] === val);
        }
      }

      // Order
      if (orderByClause) {
        const orderParts = orderByClause.split(/\s+/);
        const col = orderParts[0];
        const dir = orderParts[1] ? orderParts[1].toLowerCase() : 'asc';
        filtered.sort((a, b) => {
          const valA = a[col];
          const valB = b[col];
          if (valA === valB) return 0;
          if (dir === 'desc') {
            return valA < valB ? 1 : -1;
          } else {
            return valA > valB ? 1 : -1;
          }
        });
      }

      return { rows: filtered, rowsAffected: 0 };
    }
  }

  return { rows: [], rowsAffected: 0 };
}

let isDbInitialized = false;

async function columnExists(table: string, column: string): Promise<boolean> {
  try {
    const res = await executeSql(`PRAGMA table_info(${table})`);
    return res.rows.some((row: any) => row.name === column);
  } catch (e) {
    return false;
  }
}

/**
 * Execute a batch or sequence of queries inside an atomic transaction.
 * Automatically handles BEGIN TRANSACTION, COMMIT, and ROLLBACK on error.
 */
export async function runTransaction<T>(
  callback: (tx: { executeSql: typeof executeSql }) => Promise<T>
): Promise<T> {
  // --- NATIVE PLATFORM EXECUTION ---
  if (isNative && SQLite) {
    if (!dbInstance) {
      dbInstance = SQLite.openDatabaseSync('dento_sqlite.db');
    }
    if (typeof dbInstance.withTransactionAsync === 'function') {
      let result: T;
      await dbInstance.withTransactionAsync(async () => {
        result = await callback({ executeSql });
      });
      return result!;
    }
  }

  // --- STANDARD TRANSACTION FALLBACK (Native fallback, Electron & Web) ---
  const backupWebSnapshot = isWeb ? JSON.parse(JSON.stringify(webDB)) : null;
  try {
    await executeSql('BEGIN TRANSACTION;');
    const result = await callback({ executeSql });
    await executeSql('COMMIT;');
    return result;
  } catch (err) {
    console.error('[SQLite Transaction Error] Rolling back changes:', err);
    try {
      await executeSql('ROLLBACK;');
    } catch (rbErr) {
      // ignore rollback errors
    }
    if (isWeb && backupWebSnapshot) {
      Object.keys(backupWebSnapshot).forEach(tableName => {
        webDB[tableName] = backupWebSnapshot[tableName];
        saveWebDBTable(tableName);
      });
    }
    throw err;
  }
}

/**
 * Convenience helper to execute a list of queries in a single transaction.
 */
export async function executeTransaction(
  queries: Array<{ sql: string; params?: any[] }>
): Promise<void> {
  return runTransaction(async ({ executeSql }) => {
    for (const q of queries) {
      await executeSql(q.sql, q.params || []);
    }
  });
}

// Current DB Schema Target Version
interface Migration {
  version: number;
  description: string;
  up: () => Promise<void>;
}

const migrations: Migration[] = [
  {
    version: 1,
    description: 'Initial schema tables creation',
    up: async () => {
      await executeSql(`
        CREATE TABLE IF NOT EXISTS appointments (
          id TEXT PRIMARY KEY,
          patientName TEXT NOT NULL,
          date TEXT NOT NULL,
          time TEXT NOT NULL,
          status TEXT NOT NULL,
          studentUid TEXT NOT NULL,
          createdAt INTEGER NOT NULL
        );
      `);

      await executeSql(`
        CREATE TABLE IF NOT EXISTS accounts_financials (
          id TEXT PRIMARY KEY,
          patientName TEXT NOT NULL,
          cases TEXT,
          studentUid TEXT NOT NULL,
          updatedAt INTEGER NOT NULL,
          medicalHistory TEXT,
          images TEXT,
          patientWhatsapp TEXT,
          assignedDoctorId TEXT
        );
      `);

      await executeSql(`
        CREATE TABLE IF NOT EXISTS treatment_cases (
          id TEXT PRIMARY KEY,
          patientAccountId TEXT NOT NULL,
          title TEXT NOT NULL,
          totalCost REAL NOT NULL,
          status TEXT NOT NULL,
          createdAt INTEGER NOT NULL,
          treatmentPlan TEXT,
          labCase TEXT
        );
      `);

      await executeSql(`
        CREATE TABLE IF NOT EXISTS payments (
          id TEXT PRIMARY KEY,
          caseId TEXT NOT NULL,
          amount REAL NOT NULL,
          date TEXT NOT NULL,
          note TEXT
        );
      `);

      await executeSql(`
        CREATE TABLE IF NOT EXISTS patient_images (
          id TEXT PRIMARY KEY,
          patientAccountId TEXT NOT NULL,
          uri TEXT NOT NULL,
          date TEXT NOT NULL,
          note TEXT
        );
      `);

      await executeSql(`
        CREATE TABLE IF NOT EXISTS inventory (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          category TEXT NOT NULL,
          quantity REAL NOT NULL,
          unit TEXT NOT NULL,
          minQuantity REAL NOT NULL,
          userId TEXT NOT NULL,
          company TEXT,
          color TEXT,
          size TEXT
        );
      `);

      await executeSql(`
        CREATE TABLE IF NOT EXISTS materials (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          category TEXT NOT NULL,
          price REAL NOT NULL,
          description TEXT,
          imageUrl TEXT,
          stock REAL NOT NULL,
          warehouseId TEXT
        );
      `);

      await executeSql(`
        CREATE TABLE IF NOT EXISTS templates (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          materials TEXT NOT NULL,
          doctorId TEXT NOT NULL,
          createdAt INTEGER NOT NULL,
          basePrice REAL,
          expectedSessions INTEGER
        );
      `);

      await executeSql(`
        CREATE TABLE IF NOT EXISTS expenses (
          id TEXT PRIMARY KEY,
          category TEXT NOT NULL,
          amount REAL NOT NULL,
          date TEXT NOT NULL,
          note TEXT,
          assistantId TEXT,
          doctorId TEXT NOT NULL,
          createdAt INTEGER NOT NULL
        );
      `);
    }
  },
  {
    version: 2,
    description: 'Add missing columns safely if upgrading from legacy DBs',
    up: async () => {
      if (!(await columnExists('accounts_financials', 'patientWhatsapp'))) {
        try { await executeSql('ALTER TABLE accounts_financials ADD COLUMN patientWhatsapp TEXT;'); } catch (e) {}
      }
      if (!(await columnExists('accounts_financials', 'assignedDoctorId'))) {
        try { await executeSql('ALTER TABLE accounts_financials ADD COLUMN assignedDoctorId TEXT;'); } catch (e) {}
      }
      if (!(await columnExists('inventory', 'company'))) {
        try { await executeSql('ALTER TABLE inventory ADD COLUMN company TEXT;'); } catch (e) {}
      }
      if (!(await columnExists('inventory', 'color'))) {
        try { await executeSql('ALTER TABLE inventory ADD COLUMN color TEXT;'); } catch (e) {}
      }
      if (!(await columnExists('inventory', 'size'))) {
        try { await executeSql('ALTER TABLE inventory ADD COLUMN size TEXT;'); } catch (e) {}
      }
      if (!(await columnExists('materials', 'warehouseId'))) {
        try { await executeSql('ALTER TABLE materials ADD COLUMN warehouseId TEXT;'); } catch (e) {}
      }
      if (!(await columnExists('templates', 'basePrice'))) {
        try { await executeSql('ALTER TABLE templates ADD COLUMN basePrice REAL;'); } catch (e) {}
      }
      if (!(await columnExists('templates', 'expectedSessions'))) {
        try { await executeSql('ALTER TABLE templates ADD COLUMN expectedSessions INTEGER;'); } catch (e) {}
      }
    }
  },
  {
    version: 3,
    description: 'Add database performance & search indexes',
    up: async () => {
      try {
        await executeSql('CREATE INDEX IF NOT EXISTS idx_accounts_financials_studentUid ON accounts_financials (studentUid);');
        await executeSql('CREATE INDEX IF NOT EXISTS idx_accounts_financials_assignedDoctorId ON accounts_financials (assignedDoctorId);');
        await executeSql('CREATE INDEX IF NOT EXISTS idx_accounts_financials_patientName ON accounts_financials (patientName);');
        await executeSql('CREATE INDEX IF NOT EXISTS idx_treatment_cases_patientAccountId ON treatment_cases (patientAccountId);');
        await executeSql('CREATE INDEX IF NOT EXISTS idx_payments_caseId ON payments (caseId);');
        await executeSql('CREATE INDEX IF NOT EXISTS idx_patient_images_patientAccountId ON patient_images (patientAccountId);');
        await executeSql('CREATE INDEX IF NOT EXISTS idx_expenses_doctorId ON expenses (doctorId);');
        await executeSql('CREATE INDEX IF NOT EXISTS idx_expenses_date ON expenses (date);');
      } catch (e) {
        console.error('[SQLite Migration v3] Index creation error:', e);
      }
    }
  }
];

export async function runMigrations(): Promise<void> {
  await executeSql(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version INTEGER PRIMARY KEY,
      description TEXT,
      appliedAt INTEGER NOT NULL
    );
  `);

  const appliedRes = await executeSql('SELECT version FROM schema_migrations');
  const appliedVersions = new Set((appliedRes.rows || []).map((r: any) => Number(r.version)));

  for (const migration of migrations) {
    if (!appliedVersions.has(migration.version)) {
      console.log(`[SQLite Migration] Applying version ${migration.version}: ${migration.description}`);
      await runTransaction(async () => {
        await migration.up();
        await executeSql(
          'INSERT INTO schema_migrations (version, description, appliedAt) VALUES (?, ?, ?)',
          [migration.version, migration.description, Date.now()]
        );
      });
      console.log(`[SQLite Migration] Version ${migration.version} applied successfully.`);
    }
  }
}

/**
 * Initializes the database tables & applies versioned schema migrations.
 */
export async function initDatabase(): Promise<void> {
  if (isDbInitialized) {
    return;
  }
  isDbInitialized = true;
  console.log('[SQLite] Initializing Database and running schema migrations...');
  await runMigrations();
  console.log('[SQLite] Database schema is up to date!');
}
