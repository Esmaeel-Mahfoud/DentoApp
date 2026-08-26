import React, { useState } from 'react';
import {
  Modal,
  SafeAreaView,
  View,
  Text,
  TouchableOpacity,
  TextInput,
  FlatList,
  Alert,
  Linking,
  StyleSheet,
} from 'react-native';
import { X, Search, Users } from 'lucide-react-native';
import { Card } from '../UI';
import { useTheme } from '../../context/ThemeContext';

interface AllTimeDebtorsModalProps {
  visible: boolean;
  onClose: () => void;
  allTimeStats: any;
  currencySymbol: string;
  language: 'ar' | 'en' | 'tr';
  isRTL: boolean;
}

export const AllTimeDebtorsModal: React.FC<AllTimeDebtorsModalProps> = ({
  visible,
  onClose,
  allTimeStats,
  currencySymbol,
  language,
  isRTL,
}) => {
  const { colors, isDark } = useTheme();
  const [debtorsSearch, setDebtorsSearch] = useState('');

  const patientsList: any[] = allTimeStats?.debtors?.patients || [];

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={[styles.modalBg, { backgroundColor: colors.background }]}>
        {/* Header */}
        <View style={[styles.modalHeader, { backgroundColor: colors.cardBackground, borderBottomColor: colors.border }]}>
          <TouchableOpacity onPress={onClose} style={[styles.closeBtn, { backgroundColor: isDark ? 'rgba(255,255,255,0.1)' : '#F1F5F9' }]}>
            <X size={20} color={colors.text} />
          </TouchableOpacity>
          <View style={{ flex: 1 }} />
          <View style={{ alignItems: isRTL ? 'flex-end' : 'flex-start' }}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>
              {language === 'ar'
                ? 'تفاصيل الديون والذمم المترتبة'
                : 'Patient Debts Directory'}
            </Text>
            <Text style={[styles.modalSubTitle, { color: colors.textSecondary }]}>
              {language === 'ar'
                ? 'قائمة بالمرضى الذين لديهم ديون متبقية مع خيار التواصل الفوري'
                : 'All debtors list with direct WhatsApp messaging'}
            </Text>
          </View>
        </View>

        {/* Search bar */}
        <View style={[styles.searchContainer, { backgroundColor: colors.background, borderBottomColor: colors.border }]}>
          <View
            style={[
              styles.searchBox,
              {
                flexDirection: isRTL ? 'row-reverse' : 'row',
                backgroundColor: colors.cardBackground,
                borderColor: colors.border,
              },
            ]}
          >
            <Search size={18} color={colors.textSecondary} />
            <TextInput
              placeholder={
                language === 'ar'
                  ? 'ابحث عن مريض بالاسم...'
                  : 'Search patient name...'
              }
              placeholderTextColor={colors.textSecondary}
              value={debtorsSearch}
              onChangeText={setDebtorsSearch}
              style={[
                styles.searchInput,
                { textAlign: isRTL ? 'right' : 'left', color: colors.text },
              ]}
            />
            {debtorsSearch.length > 0 && (
              <TouchableOpacity onPress={() => setDebtorsSearch('')}>
                <X size={16} color={colors.textSecondary} />
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Debtors List */}
        <FlatList
          data={patientsList.filter((p) =>
            (p.patientName || '')
              .toLowerCase()
              .includes(debtorsSearch.toLowerCase())
          )}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ padding: 16 }}
          renderItem={({ item }) => {
            const handleMessageDebtor = () => {
              if (
                !item.patientWhatsapp ||
                item.patientWhatsapp.trim() === ''
              ) {
                Alert.alert(
                  language === 'ar'
                    ? 'رقم الهاتف غير متوفر'
                    : 'No Whatsapp Number',
                  language === 'ar'
                    ? 'هذا المريض لا يملك رقم واتساب مسجل.'
                    : 'This patient does not have a registered Whatsapp number.'
                );
                return;
              }
              const msg =
                language === 'ar'
                  ? `مرحباً ${item.patientName}، نود تذكيركم بلطف بوجود ديون مستحقة متبقية بقيمة ${item.totalDebt.toLocaleString()} ${currencySymbol} لعيادتنا. شكراً جزيلاً لتعاونكم.`
                  : `Hello ${item.patientName}, this is a gentle reminder of your outstanding balance of ${item.totalDebt.toLocaleString()} ${currencySymbol} at our clinic. Thank you very much.`;
              const cleanPhone = item.patientWhatsapp.replace(/[^0-9]/g, '');
              const url = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(msg)}`;
              Linking.canOpenURL(url).then((supported) => {
                if (supported) {
                  Linking.openURL(url);
                } else {
                  Linking.openURL(
                    `https://api.whatsapp.com/send?phone=${cleanPhone}&text=${encodeURIComponent(msg)}`
                  );
                }
              });
            };

            return (
              <Card style={[styles.debtorCard, { borderColor: isDark ? '#7F1D1D' : '#FFE4E6' }]}>
                <View
                  style={{
                    flexDirection: isRTL ? 'row-reverse' : 'row',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <View
                    style={{
                      alignItems: isRTL ? 'flex-end' : 'flex-start',
                      flex: 1,
                    }}
                  >
                    <Text style={[styles.patientName, { color: colors.text }]}>{item.patientName}</Text>
                    <Text style={[styles.patientPhone, { color: colors.textSecondary }]}>
                      {language === 'ar' ? 'رقم الهاتف: ' : 'Phone: '}
                      {item.patientWhatsapp ||
                        (language === 'ar' ? 'غير مسجل' : 'Not registered')}
                    </Text>
                  </View>

                  <View
                    style={{
                      alignItems: 'center',
                      flexDirection: isRTL ? 'row-reverse' : 'row',
                      gap: 12,
                    }}
                  >
                    <View
                      style={{ alignItems: isRTL ? 'flex-start' : 'flex-end' }}
                    >
                      <Text style={[styles.debtLabel, { color: colors.textSecondary }]}>
                        {language === 'ar' ? 'الديون المتراكمة' : 'Total Debt'}
                      </Text>
                      <Text style={[styles.debtValue, { color: '#EF4444' }]}>
                        {item.totalDebt.toLocaleString()} {currencySymbol}
                      </Text>
                    </View>

                    {item.patientWhatsapp ? (
                      <TouchableOpacity
                        onPress={handleMessageDebtor}
                        style={styles.waBtn}
                      >
                        <Text style={styles.waBtnText}>
                          {language === 'ar' ? 'مراسلة' : 'Text'}
                        </Text>
                      </TouchableOpacity>
                    ) : null}
                  </View>
                </View>
              </Card>
            );
          }}
          ListEmptyComponent={() => (
            <View style={{ padding: 40, alignItems: 'center' }}>
              <Users size={32} color={colors.textSecondary} style={{ marginBottom: 8 }} />
              <Text
                style={{ fontSize: 14, color: colors.textSecondary, textAlign: 'center' }}
              >
                {language === 'ar'
                  ? 'لا يوجد مرضى مدينين يطابقون البحث.'
                  : 'No debtor patients match your search.'}
              </Text>
            </View>
          )}
        />
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalBg: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    backgroundColor: '#FFFFFF',
  },
  closeBtn: {
    padding: 8,
    borderRadius: 20,
    backgroundColor: '#F1F5F9',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: '#1E293B',
  },
  modalSubTitle: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
  },
  searchContainer: {
    padding: 16,
    backgroundColor: '#F8FAFC',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  searchBox: {
    alignItems: 'center',
    backgroundColor: 'white',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    paddingHorizontal: 12,
    height: 46,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: '#1E293B',
    paddingHorizontal: 8,
  },
  debtorCard: {
    padding: 14,
    marginBottom: 10,
    borderColor: '#FFE4E6',
    borderWidth: 1,
  },
  patientName: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#1E293B',
  },
  patientPhone: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 4,
  },
  debtLabel: {
    fontSize: 10,
    color: '#94A3B8',
  },
  debtValue: {
    fontSize: 15,
    fontWeight: '900',
    color: '#E11D48',
    marginTop: 2,
  },
  waBtn: {
    backgroundColor: '#25D366',
    padding: 10,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  waBtnText: {
    color: 'white',
    fontSize: 11,
    fontWeight: '900',
  },
});
