import React, { useState } from 'react';
import {
  Modal,
  SafeAreaView,
  View,
  Text,
  TouchableOpacity,
  TextInput,
  FlatList,
  StyleSheet,
} from 'react-native';
import { X, Search, Users } from 'lucide-react-native';
import { Card } from '../UI';
import { useTheme } from '../../context/ThemeContext';

interface AllTimeAssistantsDuesModalProps {
  visible: boolean;
  onClose: () => void;
  allTimeStats: any;
  currencySymbol: string;
  language: 'ar' | 'en' | 'tr';
  isRTL: boolean;
}

export const AllTimeAssistantsDuesModal: React.FC<
  AllTimeAssistantsDuesModalProps
> = ({
  visible,
  onClose,
  allTimeStats,
  currencySymbol,
  language,
  isRTL,
}) => {
  const { colors, isDark } = useTheme();
  const [assistantDuesSearch, setAssistantDuesSearch] = useState('');

  const detailsList: any[] = allTimeStats?.assistantDues?.details || [];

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
                ? 'أرصدة ومستحقات المساعدين'
                : 'Assistant Balances'}
            </Text>
            <Text style={[styles.modalSubTitle, { color: colors.textSecondary }]}>
              {language === 'ar'
                ? 'كشف الحساب الكلي المستحق لكل طبيب مساعد بناء على المقبوضات الفعلية'
                : 'All-time accumulated earnings, payments, and balances'}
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
                  ? 'ابحث عن طبيب مساعد بالاسم...'
                  : 'Search doctor name...'
              }
              placeholderTextColor={colors.textSecondary}
              value={assistantDuesSearch}
              onChangeText={setAssistantDuesSearch}
              style={[
                styles.searchInput,
                { textAlign: isRTL ? 'right' : 'left', color: colors.text },
              ]}
            />
            {assistantDuesSearch.length > 0 && (
              <TouchableOpacity onPress={() => setAssistantDuesSearch('')}>
                <X size={16} color={colors.textSecondary} />
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Assistant Dues List */}
        <FlatList
          data={detailsList.filter((d) =>
            (d.name || '')
              .toLowerCase()
              .includes(assistantDuesSearch.toLowerCase())
          )}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ padding: 16 }}
          renderItem={({ item }) => {
            return (
              <Card
                style={[
                  styles.card,
                  {
                    borderColor: item.balance > 0 ? (isDark ? '#059669' : '#A7F3D0') : colors.border,
                  },
                ]}
              >
                <View
                  style={{
                    flexDirection: isRTL ? 'row-reverse' : 'row',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: 12,
                  }}
                >
                  <View
                    style={{ alignItems: isRTL ? 'flex-end' : 'flex-start' }}
                  >
                    <Text style={[styles.assistantName, { color: colors.text }]}>{item.name}</Text>
                    <Text style={[styles.commissionText, { color: colors.textSecondary }]}>
                      {language === 'ar'
                        ? `العمولة الافتراضية: ${item.commission}%`
                        : `Default split: ${item.commission}%`}
                    </Text>
                  </View>

                  <View
                    style={[
                      styles.statusBadge,
                      {
                        backgroundColor:
                          item.balance > 0
                            ? (isDark ? 'rgba(16, 185, 129, 0.2)' : '#D1FAE5')
                            : (isDark ? 'rgba(148, 163, 184, 0.15)' : '#F1F5F9'),
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.statusBadgeText,
                        {
                          color:
                            item.balance > 0
                              ? (isDark ? '#34D399' : '#065F46')
                              : colors.textSecondary,
                        },
                      ]}
                    >
                      {item.balance > 0
                        ? language === 'ar'
                          ? 'له مستحقات معلقة'
                          : 'Has Balance'
                        : language === 'ar'
                          ? 'مكتمل الحساب'
                          : 'Fully Settled'}
                    </Text>
                  </View>
                </View>

                {/* Financial Breakdown Grid */}
                <View
                  style={[
                    styles.gridRow,
                    {
                      flexDirection: isRTL ? 'row-reverse' : 'row',
                      borderTopColor: colors.border,
                    },
                  ]}
                >
                  {/* Earned */}
                  <View style={{ flex: 1, alignItems: 'center' }}>
                    <Text style={[styles.gridLabel, { color: colors.textSecondary }]}>
                      {language === 'ar'
                        ? 'إجمالي الأرباح المستحقة'
                        : 'Total Earned'}
                    </Text>
                    <Text style={[styles.gridValue, { color: colors.text }]}>
                      {item.earned.toLocaleString()} {currencySymbol}
                    </Text>
                  </View>

                  <View style={[styles.divider, { backgroundColor: colors.border }]} />

                  {/* Withdrawn */}
                  <View style={{ flex: 1, alignItems: 'center' }}>
                    <Text style={[styles.gridLabel, { color: colors.textSecondary }]}>
                      {language === 'ar' ? 'المبالغ المقبوضة' : 'Paid/Withdrawn'}
                    </Text>
                    <Text style={[styles.gridValueSub, { color: colors.textSecondary }]}>
                      {item.withdrawn.toLocaleString()} {currencySymbol}
                    </Text>
                  </View>

                  <View style={[styles.divider, { backgroundColor: colors.border }]} />

                  {/* Remaining */}
                  <View style={{ flex: 1, alignItems: 'center' }}>
                    <Text style={[styles.gridLabel, { color: colors.textSecondary }]}>
                      {language === 'ar' ? 'الرصيد المتبقي له' : 'Owed Balance'}
                    </Text>
                    <Text
                      style={[
                        styles.gridValueHighlight,
                        {
                          color: item.balance > 0 ? '#10B981' : colors.textSecondary,
                        },
                      ]}
                    >
                      {item.balance.toLocaleString()} {currencySymbol}
                    </Text>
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
                  ? 'لا يوجد أطباء مساعدون يطابقون البحث.'
                  : 'No assistant doctors match your search.'}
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
  card: {
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
  },
  assistantName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1E293B',
  },
  commissionText: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
  },
  statusBadge: {
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 12,
  },
  statusBadgeText: {
    fontSize: 11,
    fontWeight: 'bold',
  },
  gridRow: {
    justifyContent: 'space-between',
    gap: 8,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    paddingTop: 12,
  },
  gridLabel: {
    fontSize: 10,
    color: '#64748B',
    marginBottom: 2,
  },
  gridValue: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#1E293B',
  },
  gridValueSub: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#475569',
  },
  gridValueHighlight: {
    fontSize: 13,
    fontWeight: '900',
  },
  divider: {
    width: 1,
    backgroundColor: '#E2E8F0',
  },
});
