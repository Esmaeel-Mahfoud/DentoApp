export interface InventoryItem {
  id: string;
  name: string;
  category: string;
  quantity: number;
  unit: string;
  minQuantity: number;
  userId: string;
  company?: string;
  color?: string;
  size?: string;
}

export interface TreatmentTemplate {
  id: string;
  name: string;
  basePrice?: number;
  expectedSessions?: number;
  materials: {
    id: string;
    name: string;
    unit: string;
    defaultQty: number;
  }[];
  doctorId: string;
  createdAt: number;
}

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
  completedSessions?: number;
}

export interface LabCase {
  id: string;
  labName: string;
  status: 'contacted' | 'sent' | 'received' | 'not_needed';
  expectedDate?: string;
  notes?: string;
  updatedAt: number;
}

export interface PatientCase {
  id: string;
  title: string;
  totalCost: number;
  status: 'active' | 'completed';
  payments: PaymentEntry[];
  createdAt: number;
  treatmentPlan?: TreatmentPlan;
  labCase?: LabCase;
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
  assignedDoctorId?: string; // empty or 'main' means default clinic doctor (owner)
}

export interface AssistantDoctor {
  id: string;
  name: string;
  commission: number; // percentage, e.g. 30 for 30%
  createdAt: number;
}

export interface ExpenseEntry {
  id: string;
  category: 'rent' | 'salary' | 'daily' | 'assistant_payment' | 'materials' | 'other';
  amount: number;
  date: string;
  note?: string;
  assistantId?: string; // only if category is 'assistant_payment'
  doctorId: string; // creator doctor's uid
  createdAt: number;
}

export interface DataContextType {
  accounts: PatientAccount[];
  inventory: InventoryItem[];
  templates: TreatmentTemplate[];
  assistants: AssistantDoctor[];
  expenses: ExpenseEntry[];
  loading: boolean;
  refreshAll: (showSpinner?: boolean) => Promise<void>;
  
  // Accounts Actions
  addCase: (name: string, title: string, cost: number, whatsapp?: string, expectedSessions?: number) => Promise<void>;
  addPayment: (accId: string, caseId: string, amount: number, date: string, note?: string) => Promise<void>;
  updatePayment: (accId: string, caseId: string, pId: string, amount: number, date: string, note?: string) => Promise<void>;
  updateCaseStatus: (accId: string, caseId: string, status: 'active'|'completed') => Promise<void>;
  deleteCase: (accId: string, caseId: string) => Promise<void>;
  updateCase: (accId: string, caseId: string, title: string, cost: number) => Promise<void>;
  updateTreatmentPlan: (accId: string, caseId: string, treatmentPlan?: TreatmentPlan) => Promise<void>;
  updateLabCase: (accId: string, caseId: string, labCase?: LabCase) => Promise<void>;
  deleteAccount: (id: string) => Promise<void>;
  updateMedicalHistory: (id: string, hist: string) => Promise<void>;
  updatePatientWhatsapp: (id: string, whatsapp: string) => Promise<void>;
  addPatientImage: (accId: string, uri: string, note?: string) => Promise<void>;
  deletePatientImage: (accId: string, imgId: string) => Promise<void>;
  assignPatientDoctor: (accId: string, doctorId: string) => Promise<void>;
  cleanOrphanImages: () => Promise<{ cleanedCount: number; freedBytes: number }>;
  fetchPatientById: (id: string) => Promise<PatientAccount | null>;
  fetchPatientsPaginated: (query?: string, doctorFilter?: string, limit?: number, offset?: number) => Promise<{ patients: PatientAccount[], totalCount: number, totalOwed: number }>;
  fetchFinancialsForPeriod: (fromDate: Date, toDate: Date) => Promise<{ accounts: PatientAccount[], expenses: ExpenseEntry[] }>;
  fetchAssistantBalances: () => Promise<any[]>;
  
  // Inventory Actions
  updateInventoryQty: (id: string, delta: number) => Promise<void>;
  addInventoryItem: (item: Omit<InventoryItem, 'id' | 'userId'>) => Promise<void>;
  deleteInventoryItem: (id: string) => Promise<void>;
  updateInventoryItem: (id: string, item: any) => Promise<void>;
  addReceivedOrderItemsWithMapping: (items: any[], mapping: { [key: number]: { type: 'new' | 'merge'; targetId?: string; conversionFactor?: number } }) => Promise<void>;
  
  // Template Actions
  addTemplate: (tmpl: Omit<TreatmentTemplate, 'id' | 'createdAt' | 'doctorId'>) => Promise<void>;
  deleteTemplate: (id: string) => Promise<void>;
  updateTemplate: (id: string, tmpl: any) => Promise<void>;

  // Assistant Actions
  addAssistant: (nameOrObj: string | Omit<AssistantDoctor, 'id' | 'createdAt'>, commission?: number) => Promise<void>;
  deleteAssistant: (id: string) => Promise<void>;
  updateAssistant: (id: string, name: string, commission: number) => Promise<void>;

  // Expense Actions
  addExpense: (expense: Omit<ExpenseEntry, 'id' | 'createdAt' | 'doctorId'>) => Promise<void>;
  deleteExpense: (id: string) => Promise<void>;
  updateExpense: (id: string, expense: Partial<Omit<ExpenseEntry, 'id' | 'createdAt' | 'doctorId'>>) => Promise<void>;
  addExpenseCategory: (category: string) => Promise<void>;
  deleteExpenseCategory: (category: string) => Promise<void>;
}
