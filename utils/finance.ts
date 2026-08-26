import { PatientAccount, ExpenseEntry, AssistantDoctor } from '../context/DataContext';

export interface AssistantBalanceDetail {
  id: string;
  name: string;
  commission: number; // percentage, e.g. 30 for 30%
  periodEarned: number; // commission from payments made in this period
  periodWithdrawn: number; // withdrawals/expenses in this period
  totalEarned: number; // commission across all time
  totalWithdrawn: number; // withdrawals across all time
  availableBalance: number; // totalEarned - totalWithdrawn
}

export interface PatientDebtDetail {
  patientId: string;
  patientName: string;
  previousDebt: number; // debt from active cases before fromDate
  periodDebt: number; // debt from active cases during this period
  totalDebt: number; // previousDebt + periodDebt
}

export interface DoctorFinancialDetail {
  id: string;
  name: string;
  commission: number;
  isMain: boolean;
  totalCost: number;
  actualPaid: number;
  totalOwed: number;
  assistantCut: number;
  ownerCut: number;
  totalEarnedOverall: number;
  totalWithdrawnOverall: number;
  remainingBalance: number;
  withdrawalsInPeriod: number;
  detailedCases: any[];
}

export interface FinancialSummary {
  // General Period Metrics (strictly between fromDate and toDate)
  periodRevenue: number;         // Total payments received in this period
  periodExpenses: number;        // Total expenses recorded in this period
  periodNewCasesValue: number;   // Total cost of new treatment cases started in this period
  periodNetProfit: number;       // periodRevenue - periodExpenses

  // Debts and Carry-over metrics
  previousOwedDebt: number;      // Outstanding debt from cases created BEFORE fromDate (carried forward)
  periodOwedDebt: number;        // Outstanding debt from cases created DURING this period
  totalOwedDebt: number;         // previousOwedDebt + periodOwedDebt (matching total active case debts across all time)

  // Doctor/Clinic Split (Primary Doctor is treated as The Clinic itself)
  clinicDetails: {
    revenue: number;             // Total payments received in period for clinic-assigned patients
    commissionOwed: number;      // Share of payments in period owed to assistant doctors (deducted from clinic revenue)
    netRevenue: number;          // revenue - commissionOwed - periodExpenses
  };

  // Assistant Doctors breakdown (both for period and overall)
  assistantBalances: AssistantBalanceDetail[];

  // List of active patients with outstanding debts, with a breakdown of pre-period and in-period debt
  patientDebts: PatientDebtDetail[];

  // Detailed per-doctor breakdowns for all-doctors reports
  doctorsFinancials: DoctorFinancialDetail[];
}

/**
 * Safe parser to turn any timestamp, ISO string, or date string into a clean Date object.
 */
export function parseToDate(input: any): Date {
  if (!input) return new Date(0);
  if (input instanceof Date) return input;
  if (typeof input === 'number') return new Date(input);
  if (typeof input === 'string') {
    if (/^\d+$/.test(input)) {
      return new Date(parseInt(input, 10));
    }
    return new Date(input);
  }
  return new Date(0);
}

/**
 * Calculates a comprehensive financial summary based on local collections and date ranges.
 * This function acts as the Single Source of Truth for accounts, expenses, stats, and clinic dashboards.
 */
export function calculateFinancials(
  accounts: PatientAccount[],
  expenses: ExpenseEntry[],
  assistants: AssistantDoctor[],
  fromDate: Date,
  toDate: Date
): FinancialSummary {
  const fromTime = new Date(fromDate).setHours(0, 0, 0, 0);
  const toTime = new Date(toDate).setHours(23, 59, 59, 999);

  let periodRevenue = 0;
  let periodNewCasesValue = 0;
  let previousOwedDebt = 0;
  let periodOwedDebt = 0;

  const patientDebtsMap: { [patientId: string]: PatientDebtDetail } = {};

  // 1. Calculate Patient Revenue and Debts
  (accounts || []).forEach((acc) => {
    let patientPreviousDebt = 0;
    let patientPeriodDebt = 0;

    (acc.cases || []).forEach((c) => {
      const caseCreatedTime = parseToDate(c.createdAt).getTime();
      const isCaseBeforePeriod = caseCreatedTime < fromTime;
      const isCaseInPeriod = caseCreatedTime >= fromTime && caseCreatedTime <= toTime;

      // Calculate total paid across all time for this case
      const paymentsAllTime = c.payments || [];
      const totalCost = Number(c.totalCost || 0);

      // Payments specifically in this period
      paymentsAllTime.forEach((p) => {
        const payTime = parseToDate(p.date).getTime();
        if (payTime >= fromTime && payTime <= toTime) {
          periodRevenue += Number(p.amount || 0);
        }
      });

      if (c.status === 'active' || c.status === 'completed') {
        // Find how much was paid BEFORE the period
        const paidBeforePeriod = paymentsAllTime
          .filter((p) => parseToDate(p.date).getTime() < fromTime)
          .reduce((sum, p) => sum + Number(p.amount || 0), 0);

        // Find how much was paid DURING the period
        const paidInPeriod = paymentsAllTime
          .filter((p) => {
            const t = parseToDate(p.date).getTime();
            return t >= fromTime && t <= toTime;
          })
          .reduce((sum, p) => sum + Number(p.amount || 0), 0);

        // Find how much was paid AFTER the period
        const paidAfterPeriod = paymentsAllTime
          .filter((p) => parseToDate(p.date).getTime() > toTime)
          .reduce((sum, p) => sum + Number(p.amount || 0), 0);

        const totalPaid = paidBeforePeriod + paidInPeriod + paidAfterPeriod;
        const totalOwedOnCase = Math.max(0, totalCost - totalPaid);

        if (isCaseBeforePeriod) {
          // If case was created before the start date, the remaining debt counts as previous carry-over debt.
          previousOwedDebt += totalOwedOnCase;
          patientPreviousDebt += totalOwedOnCase;
        } else if (isCaseInPeriod) {
          // If created in the period, it is period debt
          periodOwedDebt += totalOwedOnCase;
          patientPeriodDebt += totalOwedOnCase;
        } else {
          // Future case, can also count as future debt but we keep it general or ignore
        }
      }

      // Record new case value started in the period
      if (isCaseInPeriod) {
        periodNewCasesValue += totalCost;
      }
    });

    if (patientPreviousDebt > 0 || patientPeriodDebt > 0) {
      patientDebtsMap[acc.id] = {
        patientId: acc.id,
        patientName: acc.patientName,
        previousDebt: patientPreviousDebt,
        periodDebt: patientPeriodDebt,
        totalDebt: patientPreviousDebt + patientPeriodDebt,
      };
    }
  });

  // 2. Calculate Period Expenses
  let periodExpenses = 0;
  (expenses || []).forEach((exp) => {
    const expTime = parseToDate(exp.date).getTime();
    if (expTime >= fromTime && expTime <= toTime) {
      periodExpenses += Number(exp.amount || 0);
    }
  });

  // 3. Calculate Assistant Balance Breakdowns (No difference between Primary Doctor and Clinic)
  const assistantBalances: AssistantBalanceDetail[] = (assistants || []).map((ast) => {
    // Find patients assigned to this assistant doctor
    const doctorPatients = accounts.filter((acc) => acc.assignedDoctorId === ast.id);

    let periodEarned = 0;
    let totalEarned = 0;

    doctorPatients.forEach((acc) => {
      (acc.cases || []).forEach((c) => {
        (c.payments || []).forEach((p) => {
          const payTime = parseToDate(p.date).getTime();
          const pAmount = Number(p.amount || 0);
          const commissionShare = pAmount * (Number(ast.commission || 0) / 100);

          totalEarned += commissionShare;
          if (payTime >= fromTime && payTime <= toTime) {
            periodEarned += commissionShare;
          }
        });
      });
    });

    // Withdrawals (expenses of category 'assistant_payment' for this doctor)
    let periodWithdrawn = 0;
    let totalWithdrawn = 0;

    expenses.forEach((e) => {
      if (e.category === 'assistant_payment' && e.assistantId === ast.id) {
        const expTime = parseToDate(e.date).getTime();
        const amt = Number(e.amount || 0);
        totalWithdrawn += amt;
        if (expTime >= fromTime && expTime <= toTime) {
          periodWithdrawn += amt;
        }
      }
    });

    const availableBalance = Math.max(0, totalEarned - totalWithdrawn);

    return {
      id: ast.id,
      name: ast.name,
      commission: ast.commission,
      periodEarned,
      periodWithdrawn,
      totalEarned,
      totalWithdrawn,
      availableBalance,
    };
  });

  // 4. Doctor / Clinic Split Details
  // Under our design, "Primary Doctor" is the clinic itself.
  // The clinic's total revenue from patient payments in the period
  const totalAssistantPeriodEarned = assistantBalances.reduce((sum, ast) => sum + ast.periodEarned, 0);

  // Clinic net revenue is: periodRevenue - totalAssistantPeriodEarned - periodExpenses
  const clinicNetRevenue = periodRevenue - totalAssistantPeriodEarned - periodExpenses;

  // 5. Calculate Detailed Doctor splits for reports (including both the Clinic/Main Doctor and Assistants)
  const doctorsList = [
    { id: 'main', name: 'العيادة (الطبيب الرئيسي)', commission: 0, isMain: true },
    ...(assistants || []).map((ast) => ({ id: ast.id, name: ast.name, commission: Number(ast.commission || 0), isMain: false }))
  ];

  const doctorsFinancials: DoctorFinancialDetail[] = doctorsList.map((doc) => {
    let totalCost = 0;
    let actualPaid = 0;
    const detailedCasesList: any[] = [];

    // Filter patients assigned to this doctor
    const doctorPatients = (accounts || []).filter((acc) => {
      if (doc.isMain) {
        return !acc.assignedDoctorId || acc.assignedDoctorId === 'main';
      }
      return acc.assignedDoctorId === doc.id;
    });

    doctorPatients.forEach((acc) => {
      (acc.cases || []).forEach((c) => {
        const caseCost = Number(c.totalCost || 0);
        const caseCreatedTime = parseToDate(c.createdAt).getTime();

        // Check if case was created in period
        const isCaseInPeriod = caseCreatedTime >= fromTime && caseCreatedTime <= toTime;

        // Payments for this case in the selected period
        const casePaymentsInPeriod = (c.payments || []).filter((p) => {
          const pTime = parseToDate(p.date).getTime();
          return pTime >= fromTime && pTime <= toTime;
        });

        const paidInPeriod = casePaymentsInPeriod.reduce((sum, p) => sum + Number(p.amount || 0), 0);
        const totalPaidOverall = (c.payments || []).reduce((sum, p) => sum + Number(p.amount || 0), 0);

        if (isCaseInPeriod) {
          totalCost += caseCost;
        }
        actualPaid += paidInPeriod;

        // If there is any activity (case created in period, OR payment made in period)
        if (isCaseInPeriod || paidInPeriod > 0) {
          detailedCasesList.push({
            patientName: acc.patientName,
            caseId: c.id,
            title: c.title,
            totalCost: caseCost,
            paidOverall: totalPaidOverall,
            owedOverall: Math.max(0, caseCost - totalPaidOverall),
            paidInPeriod: paidInPeriod,
            isCreatedInPeriod: isCaseInPeriod,
            status: c.status,
            createdAt: caseCreatedTime,
          });
        }
      });
    });

    const totalOwed = Math.max(0, totalCost - actualPaid);
    const assistantCut = doc.isMain ? 0 : actualPaid * (doc.commission / 100);
    const ownerCut = doc.isMain ? actualPaid : actualPaid * (1 - doc.commission / 100);

    // Cumulative overall totals
    let actualPaidOverall = 0;
    doctorPatients.forEach((acc) => {
      (acc.cases || []).forEach((c) => {
        const paidOverall = (c.payments || []).reduce((sum, p) => sum + Number(p.amount || 0), 0);
        actualPaidOverall += paidOverall;
      });
    });

    const totalEarnedOverall = doc.isMain ? 0 : actualPaidOverall * (doc.commission / 100);

    const totalWithdrawnOverall = doc.isMain ? 0 : (expenses || [])
      .filter((e: any) => e.category === 'assistant_payment' && e.assistantId === doc.id)
      .reduce((sum: number, e: any) => sum + Number(e.amount || 0), 0);

    const remainingBalance = doc.isMain ? 0 : Math.max(0, totalEarnedOverall - totalWithdrawnOverall);

    const withdrawalsInPeriod = doc.isMain ? 0 : (expenses || [])
      .filter((e: any) => e.category === 'assistant_payment' && e.assistantId === doc.id && parseToDate(e.date).getTime() >= fromTime && parseToDate(e.date).getTime() <= toTime)
      .reduce((sum: number, e: any) => sum + Number(e.amount || 0), 0);

    return {
      id: doc.id,
      name: doc.name,
      commission: doc.commission,
      isMain: doc.isMain,
      totalCost,
      actualPaid,
      totalOwed,
      assistantCut,
      ownerCut,
      totalEarnedOverall,
      totalWithdrawnOverall,
      remainingBalance,
      withdrawalsInPeriod,
      detailedCases: detailedCasesList.sort((a, b) => b.createdAt - a.createdAt),
    };
  });

  return {
    periodRevenue,
    periodExpenses,
    periodNewCasesValue,
    periodNetProfit: periodRevenue - periodExpenses,
    previousOwedDebt,
    periodOwedDebt,
    totalOwedDebt: previousOwedDebt + periodOwedDebt,
    clinicDetails: {
      revenue: periodRevenue,
      commissionOwed: totalAssistantPeriodEarned,
      netRevenue: clinicNetRevenue,
    },
    assistantBalances,
    patientDebts: Object.values(patientDebtsMap).sort((a, b) => b.totalDebt - a.totalDebt),
    doctorsFinancials,
  };
}
