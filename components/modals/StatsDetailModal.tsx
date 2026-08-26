import React from 'react';
import {
  Modal,
  TouchableOpacity,
  View,
  Text,
  FlatList,
  StyleSheet,
} from 'react-native';
import { Card } from '../UI';

interface StatsDetailModalProps {
  showStatsDetail: string | null;
  onClose: () => void;
  profile: any;
  adminStats: any;
  calculatedStats: any;
  whOrders: any[];
  accounts: any[];
  allTimeStats: any;
  assistants: any[];
  language: 'ar' | 'en' | 'tr';
  t: (key: string) => string;
  isRTL: boolean;
}

export const StatsDetailModal: React.FC<StatsDetailModalProps> = ({
  showStatsDetail,
  onClose,
  profile,
  adminStats,
  calculatedStats,
  whOrders,
  accounts,
  allTimeStats,
  assistants,
  language,
  t,
  isRTL,
}) => {
  if (!showStatsDetail) return null;

  const getModalTitle = () => {
    switch (showStatsDetail) {
      case 'collected':
        return profile?.role === 'warehouse'
          ? t('soldMaterials')
          : t('collectedAmounts');
      case 'debtors':
        return profile?.role === 'warehouse'
          ? t('rejectedOrders')
          : t('unpaidDebtsList');
      case 'completedCases':
        return t('completedCasesTitle');
      case 'procedures':
        return profile?.role === 'warehouse'
          ? t('doctorsList')
          : t('proceduresDistribution');
      case 'totalPatients':
        return profile?.role === 'warehouse'
          ? t('salesDetailsTitle')
          : t('patientsRegistry');
      case 'activePatients':
        return t('openCasesTitle');
      case 'total_debts_all_time':
        return language === 'ar'
          ? 'الديون الكلية (كافة الأوقات)'
          : 'Total Debts (All-Time)';
      case 'assistant_patients':
        return language === 'ar'
          ? 'مرضى الأطباء المساعدين'
          : 'Assistant Doctors Patients';
      case 'expense_breakdown':
        return language === 'ar'
          ? 'تحليل هيكل وتوزيع المصاريف'
          : 'Expense Structure Breakdown';
      case 'potential':
        if (profile?.role === 'super_admin')
          return language === 'ar'
            ? 'المستودعات الفعالة'
            : language === 'tr'
              ? 'Aktif Depolar'
              : 'Active Warehouses';
        if (profile?.role === 'admin')
          return language === 'ar'
            ? 'المستودعات النشطة'
            : language === 'tr'
              ? 'Aktif Depolar'
              : 'Active Warehouses';
        return t('ordersPendingConfirmation');
      case 'doctors':
        if (profile?.role === 'super_admin')
          return language === 'ar'
            ? 'الأطباء المفعلين'
            : language === 'tr'
              ? 'Onaylı Doktorlar'
              : 'Approved Doctors';
        if (profile?.role === 'admin')
          return language === 'ar'
            ? 'الأطباء النشطين'
            : language === 'tr'
              ? 'Aktif Doktorlar'
              : 'Active Doctors';
        return t('doctorsList');
      default:
        return t('statisticsDetailsTitle');
    }
  };

  const getData = () => {
    if (profile?.role === 'super_admin') {
      switch (showStatsDetail) {
        case 'collected':
          return (adminStats?.admins || []).map((adm: any) => ({
            name: adm.fullName,
            sub: `${language === 'ar' ? 'تفعيل ' : 'Approvals: '}${adm.approvedTotal}`,
            color: '#4F46E5',
          }));
        case 'doctors':
          return (adminStats?.admins || [])
            .flatMap((a: any) => a.details)
            .filter((u: any) => u.role === 'doctor')
            .map((u: any) => ({
              name: u.fullName,
              sub: `${language === 'ar' ? 'أضيف بواسطة: ' : 'Added by: '}${u.approvedByName || (language === 'ar' ? 'مشرف' : 'Admin')}`,
              color: '#F59E0B',
            }));
        case 'potential':
          return (adminStats?.admins || [])
            .flatMap((a: any) => a.details)
            .filter((u: any) => u.role === 'warehouse')
            .map((u: any) => ({
              name: u.fullName,
              sub: `${language === 'ar' ? 'أضيف بواسطة: ' : 'Added by: '}${u.approvedByName || (language === 'ar' ? 'مشرف' : 'Admin')}`,
              color: '#10B981',
            }));
        default:
          return [];
      }
    }
    if (profile?.role === 'admin') {
      switch (showStatsDetail) {
        case 'collected':
          return (adminStats?.myApprovedList || []).map((u: any) => ({
            name: u.fullName,
            sub:
              u.role === 'doctor'
                ? language === 'ar'
                  ? 'طبيب'
                  : 'Doctor'
                : language === 'ar'
                  ? 'مستودع'
                  : 'Warehouse',
            color: '#10B981',
          }));
        case 'doctors':
          return (adminStats?.myApprovedList || [])
            .filter((u: any) => u.role === 'doctor')
            .map((u: any) => ({
              name: u.fullName,
              sub:
                u.phone ||
                (language === 'ar' ? 'لا يوجد هاتف' : 'No phone'),
              color: '#F59E0B',
            }));
        case 'potential':
          return (adminStats?.myApprovedList || [])
            .filter((u: any) => u.role === 'warehouse')
            .map((u: any) => ({
              name: u.fullName,
              sub:
                u.phone ||
                (language === 'ar' ? 'لا يوجد هاتف' : 'No phone'),
              color: '#4F46E5',
            }));
        default:
          return [];
      }
    }
    if (profile?.role === 'warehouse') {
      switch (showStatsDetail) {
        case 'totalPatients':
          return Object.entries(calculatedStats?.currencySales || {}).map(
            ([cur, val]: any) => ({
              name:
                cur === 'USD'
                  ? t('usdName')
                  : cur === 'TRY'
                    ? t('tryName')
                    : t('sypName'),
              value: `${val.toLocaleString()} ${cur}`,
              color: '#4F46E5',
            })
          );
        case 'procedures':
          return calculatedStats?.doctorOrderList?.map((d: any) => ({
            name: d.name,
            sub: `${d.count} ${t('ordersCountDetail')}`,
            color: '#4F46E5',
          }));
        case 'collected':
          return calculatedStats?.materialSalesList?.map((m: any) => ({
            name: m.name,
            sub: `${m.quantity} ${m.unit || t('unitPiece')}`,
            color: '#059669',
          }));
        case 'debtors':
          return whOrders
            .filter((o) => o.status === 'rejected')
            .map((o) => ({
              name: o.doctorName,
              sub: `${new Date(o.createdAt).toLocaleDateString(language === 'ar' ? 'ar-SY' : 'en-US')} - ${o.rejectReason || t('rejectedOrders')}`,
              color: '#DC2626',
            }));
        case 'potential':
          return whOrders
            .filter((o) => o.status === 'pending')
            .map((o) => ({
              name: o.doctorName,
              sub: `${t('onDatePrefix')}${new Date(o.createdAt).toLocaleDateString(language === 'ar' ? 'ar-SY' : 'en-US')}`,
              color: '#D97706',
            }));
        case 'doctors':
          return calculatedStats?.doctorOrderList?.map((d: any) => ({
            name: d.name,
            sub: `${t('completedOrdersCountPrefix')}${d.count}`,
            color: '#4F46E5',
          }));
        default:
          return [];
      }
    } else {
      switch (showStatsDetail) {
        case 'collected':
          return (calculatedStats?.collectedDetails || []).map((d: any) => ({
            name: d.patient,
            sub: d.case,
            value: `${d.amount.toLocaleString()} ${calculatedStats?.currencySymbol || ''}`,
            color: '#10B981',
          }));
        case 'debtors':
          return (calculatedStats?.debtors || []).map((d: any) => ({
            name: d.patient,
            sub: d.case,
            value: `${d.debt.toLocaleString()} ${calculatedStats?.currencySymbol || ''}`,
            color: '#EF4444',
          }));
        case 'completedCases':
          return (calculatedStats?.completedCasesList || []).map((c: any) => ({
            name: c.patient,
            sub: c.case,
            value:
              c.debt > 0
                ? `${t('remainingPrefix')}${c.debt.toLocaleString()}`
                : t('settledStatus'),
            color: c.debt > 0 ? '#EF4444' : '#10B981',
          }));
        case 'procedures':
          return (calculatedStats?.topProcedures || []).map(
            ([name, count]: any) => ({
              name,
              sub: `${t('repeatsPrefix')}${count} ${t('timesSuffix')}`,
              color: '#4F46E5',
            })
          );
        case 'totalPatients':
          return (accounts || []).map((acc) => ({
            name: acc.patientName,
            sub: `${acc.cases?.length || 0} ${t('registeredCasesSuffix')}`,
            color: '#64748B',
          }));
        case 'activePatients':
          return (calculatedStats?.activePatientsList || []).map((acc: any) => ({
            name: acc.patientName,
            sub: t('openCaseStatus'),
            color: '#D97706',
          }));
        case 'total_debts_all_time':
          return (allTimeStats?.debtors?.patients || []).map((d: any) => ({
            name: d.patientName,
            sub:
              language === 'ar'
                ? 'إجمالي الدين الكلي المعلق'
                : 'Total Outstanding Debt',
            value: `${d.totalDebt.toLocaleString()} ${calculatedStats?.currencySymbol || ''}`,
            color: '#EA580C',
          }));
        case 'assistant_patients': {
          const assistantsList = assistants || [];
          const getAssistantName = (id: string) => {
            const ast = assistantsList.find((a) => a.id === id);
            return (
              ast ? ast.name : language === 'ar' ? 'طبيب مساعد' : 'Assistant Doctor'
            );
          };
          const astPatients = (accounts || []).filter(
            (acc) => acc.assignedDoctorId && acc.assignedDoctorId !== 'main'
          );
          return astPatients.map((acc: any) => ({
            name: acc.patientName,
            sub: `${language === 'ar' ? 'الطبيب المساعد' : 'Assistant Doctor'}: ${getAssistantName(acc.assignedDoctorId)}`,
            value: `${acc.cases?.length || 0} ${language === 'ar' ? 'حالات مسجلة' : 'registered cases'}`,
            color: '#3B82F6',
          }));
        }
        case 'expense_breakdown': {
          const categoriesList = [
            { key: 'rent', labelAr: 'إيجار العيادة', labelEn: 'Clinic Rent', color: '#1D4ED8' },
            { key: 'salary', labelAr: 'رواتب موظفين', labelEn: 'Employee Salaries', color: '#6D28D9' },
            { key: 'daily', labelAr: 'مصاريف يومية', labelEn: 'Daily Expenses', color: '#B45309' },
            { key: 'assistant_payment', labelAr: 'دفعة لطبيب مساعد', labelEn: 'Assistant Doctor Payment', color: '#047857' },
            { key: 'materials', labelAr: 'فاتورة مشتريات مواد', labelEn: 'Material Purchase Invoice', color: '#BE123C' },
            { key: 'other', labelAr: 'مصاريف أخرى', labelEn: 'Other Expenses', color: '#475569' },
          ];
          const breakdown = calculatedStats?.categoryBreakdown || {};
          const totalExp = calculatedStats?.expensesPeriod || 0;
          return categoriesList
            .filter((cat) => (breakdown[cat.key] || 0) > 0)
            .map((cat) => {
              const amount = breakdown[cat.key] || 0;
              const pct =
                totalExp > 0 ? Math.round((amount / totalExp) * 100) : 0;
              return {
                name: language === 'ar' ? cat.labelAr : cat.labelEn,
                sub: `${pct}% ${language === 'ar' ? 'من إجمالي المصاريف' : 'of total expenses'}`,
                value: `${amount.toLocaleString()} ${calculatedStats?.currencySymbol || ''}`,
                color: cat.color,
              };
            });
        }
        default:
          return [];
      }
    }
  };

  return (
    <Modal visible={true} transparent animationType="fade">
      <TouchableOpacity
        style={styles.overlay}
        activeOpacity={1}
        onPress={onClose}
      >
        <TouchableOpacity activeOpacity={1} style={styles.contentContainer}>
          <Card style={styles.card}>
            <View
              style={[
                styles.header,
                { flexDirection: isRTL ? 'row-reverse' : 'row' },
              ]}
            >
              <Text style={styles.headerTitle}>{getModalTitle()}</Text>
            </View>

            <FlatList
              data={getData()}
              keyExtractor={(item, index) => index.toString()}
              renderItem={({ item }) => (
                <View
                  style={[
                    styles.drillDownItem,
                    { flexDirection: isRTL ? 'row-reverse' : 'row' },
                  ]}
                >
                  <View
                    style={[
                      styles.drillInfo,
                      {
                        flex: 1,
                        alignItems: isRTL ? 'flex-end' : 'flex-start',
                      },
                    ]}
                  >
                    <Text style={styles.drillName}>{item.name}</Text>
                    {item.sub ? (
                      <Text style={styles.drillSub}>{item.sub}</Text>
                    ) : null}
                  </View>
                  {item.value ? (
                    <Text
                      style={[styles.drillValue, { color: item.color }]}
                    >
                      {item.value}
                    </Text>
                  ) : null}
                </View>
              )}
              style={{ maxHeight: 400 }}
              ListEmptyComponent={
                <Text style={[styles.emptyText, { textAlign: 'center' }]}>
                  {t('noDataAvailable')}
                </Text>
              }
            />
          </Card>
        </TouchableOpacity>
      </TouchableOpacity>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  contentContainer: {
    width: '100%',
    maxWidth: 500,
  },
  card: {
    padding: 20,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
  },
  header: {
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#0F172A',
  },
  drillDownItem: {
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F8FAFC',
    alignItems: 'center',
  },
  drillInfo: {
    justifyContent: 'center',
  },
  drillName: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#1E293B',
  },
  drillSub: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
  },
  drillValue: {
    fontSize: 13,
    fontWeight: '900',
  },
  emptyText: {
    fontSize: 13,
    color: '#94A3B8',
    paddingVertical: 20,
  },
});
