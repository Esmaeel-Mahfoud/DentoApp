import React, { useState, useMemo } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Alert,
  StyleSheet,
  SafeAreaView,
  Platform,
} from 'react-native';
import {
  X,
  Plus,
  Edit2,
  Trash2,
  User,
  Percent,
  TrendingUp,
  Users,
  Calendar,
} from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import { useData } from '../../context/DataContext';
import { Button, Input, Card } from '../UI';
import DateTimePicker from '../SafeDateTimePicker';

interface AssistantDoctorModalProps {
  visible: boolean;
  onClose: () => void;
  language: 'ar' | 'en' | 'tr';
  currencySymbol: string;
  allTimeStats: any;
  customFinancials?: any;
  assistantDates?: { from: Date; to: Date };
  setAssistantDates?: React.Dispatch<React.SetStateAction<{ from: Date; to: Date }>>;
  onOpenDebtorsModal: () => void;
  onOpenAssistantDuesModal: () => void;
}

export const AssistantDoctorModal: React.FC<AssistantDoctorModalProps> = ({
  visible,
  onClose,
  language,
  currencySymbol,
  allTimeStats,
  customFinancials,
  assistantDates: externalAssistantDates,
  setAssistantDates: externalSetAssistantDates,
  onOpenDebtorsModal,
  onOpenAssistantDuesModal,
}) => {
  const { colors, isDark } = useTheme();
  const { assistants, accounts, expenses, addAssistant, updateAssistant, deleteAssistant } = useData();

  const isRTL = language === 'ar';

  // Internal date filter state fallback if external not passed
  const [internalDates, setInternalDates] = useState({
    from: new Date(new Date().setMonth(new Date().getMonth() - 1)),
    to: new Date(new Date().setHours(23, 59, 59, 999)),
  });

  const dates = externalAssistantDates || internalDates;
  const setDates = externalSetAssistantDates || setInternalDates;

  const [showFromPicker, setShowFromPicker] = useState(false);
  const [showToPicker, setShowToPicker] = useState(false);

  // Doctor Form Modal State
  const [showDoctorFormModal, setShowDoctorFormModal] = useState(false);
  const [editingAssistantId, setEditingAssistantId] = useState<string | null>(null);
  const [assistantForm, setAssistantForm] = useState({ name: '', commission: '' });

  // Calculate local financials if customFinancials not passed
  const financials = useMemo(() => {
    if (customFinancials) return customFinancials;

    const fromTime = new Date(dates.from).setHours(0, 0, 0, 0);
    const toTime = new Date(dates.to).setHours(23, 59, 59, 999);

    let clinicNetCash = 0;
    let mainDoctorDebts = 0;

    const periodWithdrawalsByAssistant: Record<string, number> = {};
    (expenses || []).forEach((e) => {
      if (e.category === 'assistant_payment' && e.assistantId) {
        const expTime = new Date(e.date).getTime();
        if (expTime >= fromTime && expTime <= toTime) {
          periodWithdrawalsByAssistant[e.assistantId] =
            (periodWithdrawalsByAssistant[e.assistantId] || 0) + Number(e.amount || 0);
        }
      }
    });

    const assistantMap: Record<string, any> = {};
    (assistants || []).forEach((ast) => {
      assistantMap[ast.id] = ast;
    });

    const assistantDebtsInPeriod: Record<string, number> = {};

    (accounts || []).forEach((acc) => {
      const docId = acc.assignedDoctorId;
      const isMain = !docId || docId === 'main';

      (acc.cases || []).forEach((c) => {
        const caseCreatedTime = new Date(c.createdAt || Date.now()).getTime();
        const isCreatedInPeriod = caseCreatedTime >= fromTime && caseCreatedTime <= toTime;

        let totalPaidOnCase = 0;
        let paidInPeriodOnCase = 0;

        (c.payments || []).forEach((p) => {
          const payTime = new Date(p.date).getTime();
          const amt = Number(p.amount || 0);
          totalPaidOnCase += amt;
          if (payTime >= fromTime && payTime <= toTime) {
            paidInPeriodOnCase += amt;
          }
        });

        if (paidInPeriodOnCase > 0) {
          clinicNetCash += paidInPeriodOnCase;
        }

        if ((c.status === 'active' || c.status === 'completed') && isCreatedInPeriod) {
          const remainingDebt = Math.max(0, Number(c.totalCost || 0) - totalPaidOnCase);
          if (remainingDebt > 0) {
            if (isMain) {
              mainDoctorDebts += remainingDebt;
            } else if (docId) {
              assistantDebtsInPeriod[docId] = (assistantDebtsInPeriod[docId] || 0) + remainingDebt;
            }
          }
        }
      });
    });

    const assistantDetails = (assistants || []).map((ast) => {
      const commRate = Number(ast.commission || 0);
      const periodWithdrawn = periodWithdrawalsByAssistant[ast.id] || 0;
      const debts = assistantDebtsInPeriod[ast.id] || 0;

      const allTimeInfo = allTimeStats?.assistantDues?.details?.find((d: any) => d.id === ast.id);
      const remainingBalance = allTimeInfo ? allTimeInfo.balance : 0;

      return {
        id: ast.id,
        name: ast.name,
        commission: commRate,
        periodWithdrawn,
        debts,
        remainingBalance,
      };
    });

    return {
      clinicOwner: {
        netCash: clinicNetCash,
        debts: mainDoctorDebts,
        totalExpected: clinicNetCash + mainDoctorDebts,
      },
      assistants: assistantDetails,
    };
  }, [customFinancials, dates, expenses, accounts, assistants, allTimeStats]);

  const handleOpenAdd = () => {
    setEditingAssistantId(null);
    setAssistantForm({ name: '', commission: '' });
    setShowDoctorFormModal(true);
  };

  const handleOpenEdit = (ast: any) => {
    setEditingAssistantId(ast.id);
    setAssistantForm({ name: ast.name, commission: String(ast.commission || 0) });
    setShowDoctorFormModal(true);
  };

  const handleSave = async () => {
    if (!assistantForm.name.trim()) {
      Alert.alert(
        language === 'ar' ? 'تنبيه' : 'Alert',
        language === 'ar' ? 'يرجى إدخال اسم الطبيب المساعد' : 'Please enter assistant doctor name'
      );
      return;
    }
    const comm = parseFloat(assistantForm.commission) || 0;
    try {
      if (editingAssistantId) {
        await updateAssistant(editingAssistantId, assistantForm.name.trim(), comm);
      } else {
        await addAssistant(assistantForm.name.trim(), comm);
      }
      setShowDoctorFormModal(false);
      setEditingAssistantId(null);
      setAssistantForm({ name: '', commission: '' });
    } catch (e) {
      console.error('Error saving assistant:', e);
    }
  };

  const handleDelete = (id: string, name: string) => {
    Alert.alert(
      language === 'ar' ? 'تأكيد الحذف' : 'Confirm Delete',
      language === 'ar'
        ? `هل أنت أكتأد من حذف الطبيب المساعد (${name})؟`
        : `Are you sure you want to delete assistant (${name})?`,
      [
        { text: language === 'ar' ? 'إلغاء' : 'Cancel', style: 'cancel' },
        {
          text: language === 'ar' ? 'حذف' : 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteAssistant(id);
            } catch (e) {
              console.error('Error deleting assistant:', e);
            }
          },
        },
      ]
    );
  };

  const formatDateString = (d: Date) => {
    return `${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()}`;
  };

  return (
    <>
      <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
        <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
          {/* Header */}
          <View style={[styles.header, { borderBottomColor: colors.border, flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
            <View style={{ flex: 1, alignItems: isRTL ? 'flex-end' : 'flex-start' }}>
              <Text style={[styles.headerTitle, { color: colors.text }]}>
                {language === 'ar' ? 'إدارة الأطباء والمالية' : 'Doctor & Financial Management'}
              </Text>
              <Text style={[styles.headerSub, { color: colors.textSecondary, textAlign: isRTL ? 'right' : 'left' }]}>
                {language === 'ar'
                  ? 'شاشة شاملة لإدارة حسابات الأطباء المساعدين وصاحب العيادة'
                  : 'Comprehensive management for assistant doctors and clinic owner accounts'}
              </Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <X size={20} color={colors.text} />
            </TouchableOpacity>
          </View>

          <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
            {/* Top Stat Cards (Patient Debts & Assistant Dues) */}
            <View style={[styles.topStatsRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
              {/* Patient Debts Card */}
              <TouchableOpacity
                onPress={onOpenDebtorsModal}
                activeOpacity={0.8}
                style={[
                  styles.topStatCard,
                  {
                    backgroundColor: isDark ? '#450a0a' : '#FEF2F2',
                    borderColor: '#FECDD3',
                  },
                ]}
              >
                <View style={[styles.topStatHeaderRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
                  <View style={[styles.iconCircle, { backgroundColor: '#FEE2E2' }]}>
                    <Users size={18} color="#EF4444" />
                  </View>
                  <Text style={[styles.topStatTitle, { color: '#991B1B', textAlign: isRTL ? 'right' : 'left' }]}>
                    {language === 'ar' ? 'ديون المرضى (كل الأوقات)' : 'Patient Debts (All Time)'}
                  </Text>
                </View>
                <Text style={[styles.topStatValue, { color: '#991B1B', textAlign: isRTL ? 'right' : 'left' }]}>
                  {allTimeStats?.debtors?.total?.toLocaleString() || 0} {currencySymbol}
                </Text>
                <Text style={[styles.topStatHint, { color: '#B91C1C', textAlign: isRTL ? 'right' : 'left' }]}>
                  {language === 'ar' ? '⚠️ اضغط لعرض التفاصيل والتواصل' : '⚠️ Click to view details'}
                </Text>
              </TouchableOpacity>

              {/* Assistant Dues Card */}
              <TouchableOpacity
                onPress={onOpenAssistantDuesModal}
                activeOpacity={0.8}
                style={[
                  styles.topStatCard,
                  {
                    backgroundColor: isDark ? '#064e3b' : '#ECFDF5',
                    borderColor: '#A7F3D0',
                  },
                ]}
              >
                <View style={[styles.topStatHeaderRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
                  <View style={[styles.iconCircle, { backgroundColor: '#D1FAE5' }]}>
                    <TrendingUp size={18} color="#10B981" />
                  </View>
                  <Text style={[styles.topStatTitle, { color: '#065F46', textAlign: isRTL ? 'right' : 'left' }]}>
                    {language === 'ar' ? 'مستحقات المساعدين' : 'Assistant Dues'}
                  </Text>
                </View>
                <Text style={[styles.topStatValue, { color: '#065F46', textAlign: isRTL ? 'right' : 'left' }]}>
                  {allTimeStats?.assistantDues?.total?.toLocaleString() || 0} {currencySymbol}
                </Text>
                <Text style={[styles.topStatHint, { color: '#047857', textAlign: isRTL ? 'right' : 'left' }]}>
                  {language === 'ar' ? '📈 اضغط لعرض كشف حساب كل طبيب' : '📈 Click to view account statements'}
                </Text>
              </TouchableOpacity>
            </View>

            {/* Date Filter Card */}
            <Card style={styles.dateFilterCard}>
              <Text style={[styles.dateFilterTitle, { color: colors.text, textAlign: isRTL ? 'right' : 'left' }]}>
                {language === 'ar' ? 'تصفية الحسابات والنسب حسب الفترة الزمنية:' : 'Filter accounts & splits by date range:'}
              </Text>

              <View style={[styles.datePickerRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
                <TouchableOpacity
                  onPress={() => setShowFromPicker(true)}
                  style={[styles.datePickerBtn, { borderColor: colors.border, backgroundColor: isDark ? '#1E293B' : '#FAFAFA' }]}
                >
                  <Text style={[styles.datePickerLabel, { color: colors.textSecondary }]}>
                    {language === 'ar' ? 'من تاريخ' : 'From Date'}
                  </Text>
                  <Text style={[styles.datePickerValue, { color: colors.text }]}>
                    {formatDateString(dates.from)}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => setShowToPicker(true)}
                  style={[styles.datePickerBtn, { borderColor: colors.border, backgroundColor: isDark ? '#1E293B' : '#FAFAFA' }]}
                >
                  <Text style={[styles.datePickerLabel, { color: colors.textSecondary }]}>
                    {language === 'ar' ? 'إلى تاريخ' : 'To Date'}
                  </Text>
                  <Text style={[styles.datePickerValue, { color: colors.text }]}>
                    {formatDateString(dates.to)}
                  </Text>
                </TouchableOpacity>
              </View>

              {showFromPicker && (
                <DateTimePicker
                  value={dates.from}
                  mode="date"
                  display="spinner"
                  onChange={(e: any, d?: Date) => {
                    setShowFromPicker(Platform.OS === 'ios');
                    if (d) setDates((prev: any) => ({ ...prev, from: d }));
                  }}
                />
              )}

              {showToPicker && (
                <DateTimePicker
                  value={dates.to}
                  mode="date"
                  display="spinner"
                  onChange={(e: any, d?: Date) => {
                    setShowToPicker(Platform.OS === 'ios');
                    if (d) setDates((prev: any) => ({ ...prev, to: d }));
                  }}
                />
              )}
            </Card>

            {/* Owner Doctor Card ("صاحب العيادة (الطبيب الرئيسي)") */}
            <Card style={[styles.ownerCard, { borderColor: '#818CF8', backgroundColor: isDark ? '#1E1B4B' : '#FFFFFF' }]}>
              <View style={[styles.ownerHeader, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
                <View style={[styles.iconCircle, { backgroundColor: '#EEF2FF' }]}>
                  <User size={20} color="#4F46E5" />
                </View>
                <View style={{ flex: 1, alignItems: isRTL ? 'flex-end' : 'flex-start' }}>
                  <Text style={[styles.ownerTitle, { color: colors.text }]}>
                    {language === 'ar' ? 'صاحب العيادة (الطبيب الرئيسي)' : 'Clinic Owner (Main Doctor)'}
                  </Text>
                  <Text style={[styles.ownerSubtitle, { color: colors.textSecondary }]}>
                    {language === 'ar'
                      ? 'النسبة الكاملة من الحالات الخاصة وعائدات العيادة الصافية'
                      : 'Full percentage from private cases & net clinic revenue'}
                  </Text>
                </View>
              </View>

              <View style={styles.ownerDivider} />

              <View style={[styles.ownerMetricsRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
                <View style={styles.ownerMetricCol}>
                  <Text style={[styles.metricLabel, { color: colors.textSecondary }]}>
                    {language === 'ar' ? 'المبالغ الداخلة للعيادة فعلياً' : 'Actual Cash In'}
                  </Text>
                  <Text style={[styles.metricValue, { color: '#059669' }]}>
                    {financials.clinicOwner.netCash.toLocaleString()} {currencySymbol}
                  </Text>
                </View>

                <View style={styles.ownerMetricCol}>
                  <Text style={[styles.metricLabel, { color: colors.textSecondary }]}>
                    {language === 'ar' ? 'الديون المترتبة على المرضى' : 'Patient Debts'}
                  </Text>
                  <Text style={[styles.metricValue, { color: '#DC2626' }]}>
                    {financials.clinicOwner.debts.toLocaleString()} {currencySymbol}
                  </Text>
                </View>

                <View style={styles.ownerMetricCol}>
                  <Text style={[styles.metricLabel, { color: colors.textSecondary }]}>
                    {language === 'ar' ? 'المبلغ الكلي المستحق' : 'Total Expected Amount'}
                  </Text>
                  <Text style={[styles.metricValue, { color: colors.text }]}>
                    {financials.clinicOwner.totalExpected.toLocaleString()} {currencySymbol}
                  </Text>
                </View>
              </View>
            </Card>

            {/* Assistant Doctors Section */}
            <View style={[styles.sectionHeaderRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                {language === 'ar' ? 'الأطباء المساعدين' : 'Assistant Doctors'}
              </Text>
              <Button
                title={language === 'ar' ? '+ إضافة طبيب مساعد' : '+ Add Assistant'}
                size="small"
                onPress={handleOpenAdd}
              />
            </View>

            {assistants.length === 0 ? (
              <Card style={styles.emptyCard}>
                <User size={32} color={colors.textSecondary} />
                <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                  {language === 'ar'
                    ? 'لا يوجد أطباء مساعدين حالياً. انقر على "+ إضافة طبيب مساعد" للبدء.'
                    : 'No assistant doctors added yet.'}
                </Text>
              </Card>
            ) : (
              <View style={styles.assistantsList}>
                {assistants.map((ast) => {
                  const astFin = financials.assistants.find((a: any) => a.id === ast.id) || {
                    periodWithdrawn: 0,
                    debts: 0,
                    remainingBalance: 0,
                  };

                  return (
                    <Card key={ast.id} style={[styles.assistantCard, { borderColor: '#A7F3D0' }]}>
                      {/* Doctor Top Row */}
                      <View style={[styles.astHeader, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
                        <View style={{ flex: 1, alignItems: isRTL ? 'flex-end' : 'flex-start' }}>
                          <Text style={[styles.astName, { color: colors.text }]}>{ast.name}</Text>
                          <View style={styles.commissionBadge}>
                            <Text style={styles.commissionBadgeText}>
                              {language === 'ar'
                                ? `النسبة المستحقة: ${ast.commission}%`
                                : `Earned Split: ${ast.commission}%`}
                            </Text>
                          </View>
                        </View>

                        <View style={[styles.actionsRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
                          <TouchableOpacity
                            onPress={() => handleOpenEdit(ast)}
                            style={[styles.editBtn, { backgroundColor: isDark ? '#334155' : '#F1F5F9' }]}
                          >
                            <Text style={[styles.editBtnText, { color: colors.text }]}>
                              {language === 'ar' ? 'تعديل' : 'Edit'}
                            </Text>
                          </TouchableOpacity>

                          <TouchableOpacity
                            onPress={() => handleDelete(ast.id, ast.name)}
                            style={[styles.deleteBtn, { backgroundColor: '#FEE2E2' }]}
                          >
                            <Trash2 size={16} color="#EF4444" />
                          </TouchableOpacity>
                        </View>
                      </View>

                      {/* Doctor Metrics Row */}
                      <View style={[styles.astMetricsRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
                        <View style={styles.astMetricCol}>
                          <Text style={[styles.metricLabel, { color: colors.textSecondary }]}>
                            {language === 'ar' ? 'المبلغ المقبوض من العيادة' : 'Amount Received'}
                          </Text>
                          <Text style={[styles.metricValue, { color: '#059669' }]}>
                            {astFin.periodWithdrawn.toLocaleString()} {currencySymbol}
                          </Text>
                        </View>

                        <View style={styles.astMetricCol}>
                          <Text style={[styles.metricLabel, { color: colors.textSecondary }]}>
                            {language === 'ar' ? 'ديون مرضى الطبيب' : 'Doctor Patient Debts'}
                          </Text>
                          <Text style={[styles.metricValue, { color: '#DC2626' }]}>
                            {astFin.debts.toLocaleString()} {currencySymbol}
                          </Text>
                        </View>

                        <View style={styles.astMetricCol}>
                          <Text style={[styles.metricLabel, { color: colors.textSecondary }]}>
                            {language === 'ar' ? 'الرصيد المتبقي له بالعيادة' : 'Remaining Balance'}
                          </Text>
                          <Text style={[styles.metricValue, { color: '#059669' }]}>
                            {astFin.remainingBalance.toLocaleString()} {currencySymbol}
                          </Text>
                        </View>
                      </View>
                    </Card>
                  );
                })}
              </View>
            )}
          </ScrollView>
        </SafeAreaView>
      </Modal>

      {/* Doctor Add/Edit Modal */}
      <Modal visible={showDoctorFormModal} transparent animationType="fade" onRequestClose={() => setShowDoctorFormModal(false)}>
        <View style={styles.modalOverlay}>
          <Card style={[styles.formModalCard, { backgroundColor: colors.cardBackground }]}>
            <Text style={[styles.formTitle, { color: colors.text }]}>
              {editingAssistantId
                ? language === 'ar' ? 'تعديل بيانات الطبيب المساعد' : 'Edit Assistant Doctor'
                : language === 'ar' ? 'إضافة طبيب مساعد جديد' : 'Add New Assistant Doctor'}
            </Text>

            <Input
              label={language === 'ar' ? 'اسم الطبيب المساعد' : 'Assistant Name'}
              value={assistantForm.name}
              onChangeText={(txt) => setAssistantForm((prev) => ({ ...prev, name: txt }))}
              placeholder={language === 'ar' ? 'د. علي أحمد' : 'Dr. Alex'}
              icon={User}
            />

            <Input
              label={language === 'ar' ? 'نسبة الطبيب المساعد من المقبوضات (%)' : 'Commission Rate (%)'}
              value={assistantForm.commission}
              onChangeText={(txt) => setAssistantForm((prev) => ({ ...prev, commission: txt }))}
              keyboardType="numeric"
              placeholder="30"
              icon={Percent}
            />

            <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', gap: 10, marginTop: 12 }}>
              <Button
                title={language === 'ar' ? 'حفظ البيانات' : 'Save'}
                onPress={handleSave}
                style={{ flex: 1 }}
              />
              <Button
                title={language === 'ar' ? 'إلغاء' : 'Cancel'}
                variant="outline"
                onPress={() => setShowDoctorFormModal(false)}
                style={{ flex: 1 }}
              />
            </View>
          </Card>
        </View>
      </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  closeBtn: {
    padding: 8,
    borderRadius: 20,
    backgroundColor: 'rgba(150, 150, 150, 0.15)',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
  },
  headerSub: {
    fontSize: 12,
    marginTop: 2,
  },
  scrollContent: {
    padding: 16,
    gap: 16,
  },
  topStatsRow: {
    gap: 12,
  },
  topStatCard: {
    flex: 1,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    gap: 6,
  },
  topStatHeaderRow: {
    alignItems: 'center',
    gap: 8,
  },
  iconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  topStatTitle: {
    fontSize: 12,
    fontWeight: '700',
    flex: 1,
  },
  topStatValue: {
    fontSize: 18,
    fontWeight: '900',
    marginVertical: 2,
  },
  topStatHint: {
    fontSize: 11,
    fontWeight: '600',
  },
  dateFilterCard: {
    padding: 14,
    borderRadius: 14,
    gap: 10,
  },
  dateFilterTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  datePickerRow: {
    gap: 10,
  },
  datePickerBtn: {
    flex: 1,
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  datePickerLabel: {
    fontSize: 11,
    fontWeight: '600',
    marginBottom: 2,
  },
  datePickerValue: {
    fontSize: 14,
    fontWeight: '800',
  },
  ownerCard: {
    padding: 16,
    borderRadius: 16,
    borderWidth: 1.5,
  },
  ownerHeader: {
    alignItems: 'center',
    gap: 12,
  },
  ownerTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  ownerSubtitle: {
    fontSize: 11,
    marginTop: 2,
  },
  ownerDivider: {
    height: 1,
    backgroundColor: 'rgba(150, 150, 150, 0.15)',
    marginVertical: 12,
  },
  ownerMetricsRow: {
    justifyContent: 'space-between',
    gap: 8,
  },
  ownerMetricCol: {
    flex: 1,
    alignItems: 'center',
  },
  metricLabel: {
    fontSize: 11,
    fontWeight: '600',
    marginBottom: 4,
    textAlign: 'center',
  },
  metricValue: {
    fontSize: 15,
    fontWeight: '800',
    textAlign: 'center',
  },
  sectionHeaderRow: {
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  assistantsList: {
    gap: 12,
  },
  assistantCard: {
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
  },
  astHeader: {
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  astName: {
    fontSize: 16,
    fontWeight: '800',
  },
  commissionBadge: {
    backgroundColor: '#D1FAE5',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
    marginTop: 4,
  },
  commissionBadgeText: {
    color: '#047857',
    fontSize: 11,
    fontWeight: '700',
  },
  actionsRow: {
    alignItems: 'center',
    gap: 8,
  },
  editBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  editBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  deleteBtn: {
    padding: 6,
    borderRadius: 8,
  },
  astMetricsRow: {
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: 'rgba(150, 150, 150, 0.15)',
    justifyContent: 'space-between',
    gap: 8,
  },
  astMetricCol: {
    flex: 1,
    alignItems: 'center',
  },
  emptyCard: {
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
  },
  emptyText: {
    marginTop: 8,
    fontSize: 13,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  formModalCard: {
    width: '100%',
    maxWidth: 400,
    padding: 20,
    borderRadius: 16,
  },
  formTitle: {
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 16,
  },
});
