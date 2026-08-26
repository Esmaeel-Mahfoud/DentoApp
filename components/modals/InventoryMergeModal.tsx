import React, { useState } from 'react';
import {
  Modal,
  SafeAreaView,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  TextInput,
  FlatList,
  StyleSheet,
} from 'react-native';
import { X, Plus, RefreshCw, Search, Database } from 'lucide-react-native';
import { Card, Button } from '../UI';

export interface MergeMapping {
  type: 'new' | 'merge';
  targetId?: string;
  conversionFactor?: number;
}

interface InventoryMergeModalProps {
  activeOrderForMerge: any | null;
  onClose: () => void;
  inventoryItems: any[];
  mergeMappings: { [index: number]: MergeMapping };
  setMergeMappings: React.Dispatch<
    React.SetStateAction<{ [index: number]: MergeMapping }>
  >;
  onConfirmReceiveAndMerge: () => void;
  orderActionLoading: string | null;
  t: (key: string) => string;
  isRTL: boolean;
}

export const InventoryMergeModal: React.FC<InventoryMergeModalProps> = ({
  activeOrderForMerge,
  onClose,
  inventoryItems,
  mergeMappings,
  setMergeMappings,
  onConfirmReceiveAndMerge,
  orderActionLoading,
  t,
  isRTL,
}) => {
  const [activeItemIndexForPicker, setActiveItemIndexForPicker] = useState<
    number | null
  >(null);
  const [pickerSearchText, setPickerSearchText] = useState('');

  if (!activeOrderForMerge) return null;

  return (
    <Modal visible={true} animationType="slide" transparent={false}>
      <SafeAreaView style={styles.modalBg}>
        <View style={styles.modalHeader}>
          <TouchableOpacity onPress={onClose}>
            <X size={20} color="#64748B" />
          </TouchableOpacity>
          <Text style={styles.modalTitle}>{t('تنزيل المواد في المخزن')}</Text>
        </View>

        <View style={styles.infoBanner}>
          <Text
            style={[
              styles.infoBannerText,
              { textAlign: isRTL ? 'right' : 'left' },
            ]}
          >
            {t('المستودع المورد')}:{' '}
            <Text style={styles.infoBannerHighlight}>
              {activeOrderForMerge?.warehouseName}
            </Text>
          </Text>
          <Text
            style={[
              styles.infoBannerText,
              { textAlign: isRTL ? 'right' : 'left', marginTop: 4 },
            ]}
          >
            {t('رقم الطلبية')}:{' '}
            <Text style={styles.infoBannerHighlight}>
              #{activeOrderForMerge?.id?.substring(0, 6)}
            </Text>
          </Text>
        </View>

        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ padding: 24, paddingBottom: 60 }}
          showsVerticalScrollIndicator={false}
        >
          <Text
            style={[
              styles.instructionText,
              { textAlign: isRTL ? 'right' : 'left' },
            ]}
          >
            {t(
              'يرجى تحديد كيفية إضافة وتنزيل مواد هذه الطلبية في مخزنك لتفادي تكرار المواد بأسماء مختلفة:'
            )}
          </Text>

          {activeOrderForMerge?.items?.map((item: any, idx: number) => {
            const currentMap = mergeMappings[idx] || { type: 'new' };
            const selectedTargetItem =
              currentMap.type === 'merge'
                ? inventoryItems.find((i) => i.id === currentMap.targetId)
                : null;

            const sizeMatch = item.size ? item.size.match(/(\d+)/) : null;
            const packSize = sizeMatch ? parseInt(sizeMatch[1], 10) : 1;
            const totalPieces = Number(item.quantity || 0) * packSize;
            const pieceUnit = item.size
              ? item.size.replace(/\d+/g, '').trim()
              : item.unit || t('unitPiece');

            return (
              <Card
                key={idx}
                style={[
                  styles.itemCard,
                  {
                    borderLeftColor:
                      currentMap.type === 'merge' ? '#3B82F6' : '#10B981',
                  },
                ]}
              >
                <View
                  style={{
                    flexDirection: isRTL ? 'row-reverse' : 'row',
                    justifyContent: 'space-between',
                    marginBottom: 12,
                  }}
                >
                  <View
                    style={{
                      flex: 1,
                      alignItems: isRTL ? 'flex-end' : 'flex-start',
                    }}
                  >
                    <Text
                      style={[
                        styles.itemName,
                        { textAlign: isRTL ? 'right' : 'left' },
                      ]}
                    >
                      {item.name}
                    </Text>
                    {item.company ? (
                      <Text
                        style={[
                          styles.itemSub,
                          { textAlign: isRTL ? 'right' : 'left' },
                        ]}
                      >
                        {t('الشركة')}: {item.company}
                      </Text>
                    ) : null}
                    {item.size ? (
                      <View
                        style={[
                          styles.sizeBadge,
                          { alignSelf: isRTL ? 'flex-end' : 'flex-start' },
                        ]}
                      >
                        <Text
                          style={[
                            styles.sizeBadgeText,
                            { textAlign: isRTL ? 'right' : 'left' },
                          ]}
                        >
                          📦 {t('حجم العبوة') || 'حجم العبوة'}: {item.size} •{' '}
                          {t('الكمية التي ستضاف') || 'الكمية التي ستضاف'}:{' '}
                          {totalPieces} {pieceUnit}
                        </Text>
                      </View>
                    ) : null}
                  </View>
                  <View style={styles.qtyBadge}>
                    <Text style={styles.qtyBadgeText}>
                      {item.quantity} {item.unit || t('unitPiece')}
                    </Text>
                  </View>
                </View>

                {/* Mode Selector */}
                <View
                  style={{
                    flexDirection: isRTL ? 'row-reverse' : 'row',
                    gap: 8,
                    marginTop: 12,
                  }}
                >
                  <TouchableOpacity
                    onPress={() =>
                      setMergeMappings((prev) => ({
                        ...prev,
                        [idx]: { type: 'new' },
                      }))
                    }
                    style={[
                      styles.segmentBtn,
                      {
                        backgroundColor:
                          currentMap.type === 'new' ? '#E6F4EA' : '#F8FAFC',
                        borderColor:
                          currentMap.type === 'new' ? '#34A853' : '#E2E8F0',
                      },
                    ]}
                  >
                    <Plus
                      size={14}
                      color={currentMap.type === 'new' ? '#137333' : '#64748B'}
                    />
                    <Text
                      style={[
                        styles.segmentBtnText,
                        {
                          color:
                            currentMap.type === 'new' ? '#137333' : '#64748B',
                        },
                      ]}
                    >
                      {t('إضافة كمادة جديدة')}
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={() => {
                      const currentMapping = mergeMappings[idx];
                      if (
                        currentMapping?.type === 'merge' &&
                        currentMapping.targetId
                      ) {
                        // Keep current
                      } else {
                        const defaultTarget = inventoryItems[0];
                        setMergeMappings((prev) => ({
                          ...prev,
                          [idx]: {
                            type: 'merge',
                            targetId: defaultTarget?.id,
                          },
                        }));
                      }
                    }}
                    style={[
                      styles.segmentBtn,
                      {
                        backgroundColor:
                          currentMap.type === 'merge' ? '#E8F0FE' : '#F8FAFC',
                        borderColor:
                          currentMap.type === 'merge' ? '#1A73E8' : '#E2E8F0',
                      },
                    ]}
                  >
                    <RefreshCw
                      size={14}
                      color={
                        currentMap.type === 'merge' ? '#1A73E8' : '#64748B'
                      }
                    />
                    <Text
                      style={[
                        styles.segmentBtnText,
                        {
                          color:
                            currentMap.type === 'merge' ? '#1A73E8' : '#64748B',
                        },
                      ]}
                    >
                      {t('دمج مع مادة مسبقة')}
                    </Text>
                  </TouchableOpacity>
                </View>

                {/* Merge Choice Details */}
                {currentMap.type === 'merge' ? (
                  <View style={styles.mergeBox}>
                    <Text
                      style={[
                        styles.mergeBoxHint,
                        { textAlign: isRTL ? 'right' : 'left' },
                      ]}
                    >
                      {t('سيتم إضافة الكمية إلى المادة التالية بمخزنك:')}
                    </Text>

                    <View
                      style={{
                        flexDirection: isRTL ? 'row-reverse' : 'row',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                      }}
                    >
                      <View
                        style={{
                          flex: 1,
                          alignItems: isRTL ? 'flex-end' : 'flex-start',
                        }}
                      >
                        {selectedTargetItem ? (
                          <>
                            <Text style={styles.targetName}>
                              {selectedTargetItem.name}
                            </Text>
                            <Text style={styles.targetSub}>
                              {t('الكمية الحالية بمخزنك')}:{' '}
                              {selectedTargetItem.quantity}{' '}
                              {selectedTargetItem.unit || t('unitPiece')}
                            </Text>

                            {selectedTargetItem &&
                              (pieceUnit || '').trim().toLowerCase() !==
                                (selectedTargetItem.unit || '')
                                  .trim()
                                  .toLowerCase() && (
                                <View
                                  style={[
                                    styles.conversionWarning,
                                    {
                                      alignItems: isRTL
                                        ? 'flex-end'
                                        : 'flex-start',
                                    },
                                  ]}
                                >
                                  <Text
                                    style={[
                                      styles.warningText,
                                      { textAlign: isRTL ? 'right' : 'left' },
                                    ]}
                                  >
                                    ⚠️{' '}
                                    {t(
                                      'تنبيه اختلاف الوحدات / تحويل الكمية ليتناسب مع مخزنك:'
                                    )}{' '}
                                    {pieceUnit} ➔ {selectedTargetItem.unit}
                                  </Text>
                                  <Text
                                    style={[
                                      styles.warningSubText,
                                      { textAlign: isRTL ? 'right' : 'left' },
                                    ]}
                                  >
                                    {t(
                                      'حدد معامل التحويل لإضافة المادة بمقدار صحيح بمخزنك:'
                                    )}
                                  </Text>

                                  <View
                                    style={{
                                      flexDirection: isRTL
                                        ? 'row-reverse'
                                        : 'row',
                                      alignItems: 'center',
                                      gap: 6,
                                      width: '100%',
                                      justifyContent: isRTL
                                        ? 'flex-end'
                                        : 'flex-start',
                                    }}
                                  >
                                    <Text style={styles.factorLabel}>
                                      1 {pieceUnit} =
                                    </Text>
                                    <TextInput
                                      style={styles.factorInput}
                                      keyboardType="numeric"
                                      value={
                                        currentMap.conversionFactor !==
                                        undefined
                                          ? String(currentMap.conversionFactor)
                                          : '1'
                                      }
                                      onChangeText={(txt) => {
                                        const factor = parseFloat(txt);
                                        setMergeMappings((prev) => ({
                                          ...prev,
                                          [idx]: {
                                            ...prev[idx],
                                            conversionFactor: isNaN(factor)
                                              ? undefined
                                              : factor,
                                          },
                                        }));
                                      }}
                                    />
                                    <Text style={styles.factorLabel}>
                                      {selectedTargetItem.unit}
                                    </Text>
                                  </View>

                                  {!isNaN(currentMap.conversionFactor || 1) && (
                                    <Text
                                      style={[
                                        styles.effectiveText,
                                        { textAlign: isRTL ? 'right' : 'left' },
                                      ]}
                                    >
                                      💡{' '}
                                      {t(
                                        'سيتم تحويل وإضافة الكمية الفعالة بقيمة:'
                                      )}{' '}
                                      {totalPieces *
                                        (currentMap.conversionFactor || 1)}{' '}
                                      {selectedTargetItem.unit}
                                    </Text>
                                  )}
                                </View>
                              )}
                          </>
                        ) : (
                          <Text style={styles.noTargetText}>
                            {t('الرجاء اختيار مادة من مخزنك')}
                          </Text>
                        )}
                      </View>

                      <TouchableOpacity
                        onPress={() => {
                          setActiveItemIndexForPicker(idx);
                          setPickerSearchText('');
                        }}
                        style={styles.changeBtn}
                      >
                        <Text style={styles.changeBtnText}>
                          {t('تغيير 🔍')}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                ) : null}
              </Card>
            );
          })}
        </ScrollView>

        <View style={styles.footerBar}>
          <Button
            title={t('تأكيد تنزيل المواد بالكامل وتحديث المخزن')}
            onPress={onConfirmReceiveAndMerge}
            style={{ height: 50, borderRadius: 14 }}
            loading={orderActionLoading === activeOrderForMerge?.id}
          />
        </View>

        {/* Searchable Picker Modal */}
        <Modal
          visible={activeItemIndexForPicker !== null}
          transparent
          animationType="fade"
        >
          <View style={styles.pickerOverlay}>
            <Card style={styles.pickerContent}>
              <View style={styles.pickerHeader}>
                <TouchableOpacity
                  onPress={() => setActiveItemIndexForPicker(null)}
                >
                  <X size={20} color="#64748B" />
                </TouchableOpacity>
                <Text style={styles.pickerTitle}>
                  {t('اختر مادة من مخزنك الحالي للدمج')}
                </Text>
              </View>

              <View style={styles.pickerSearch}>
                <Search size={18} color="#94A3B8" />
                <TextInput
                  placeholder={t('ابحث في مخزنك...')}
                  value={pickerSearchText}
                  onChangeText={setPickerSearchText}
                  style={[
                    styles.pickerSearchInput,
                    { textAlign: isRTL ? 'right' : 'left' },
                  ]}
                />
              </View>

              <FlatList
                data={inventoryItems.filter(
                  (item) =>
                    (item.name || '')
                      .toLowerCase()
                      .includes(pickerSearchText.toLowerCase()) ||
                    (item.company || '')
                      .toLowerCase()
                      .includes(pickerSearchText.toLowerCase())
                )}
                keyExtractor={(item) => item.id}
                renderItem={({ item }) => (
                  <TouchableOpacity
                    onPress={() => {
                      if (activeItemIndexForPicker !== null) {
                        setMergeMappings((prev) => ({
                          ...prev,
                          [activeItemIndexForPicker]: {
                            type: 'merge',
                            targetId: item.id,
                          },
                        }));
                        setActiveItemIndexForPicker(null);
                        setPickerSearchText('');
                      }
                    }}
                    style={styles.pickerItem}
                  >
                    <View
                      style={{
                        flex: 1,
                        alignItems: isRTL ? 'flex-end' : 'flex-start',
                      }}
                    >
                      <Text style={styles.pickerItemName}>{item.name}</Text>
                      <Text style={styles.pickerItemSub}>
                        {t('الكمية بمخزنك')}: {item.quantity} {item.unit}{' '}
                        {item.company ? ` • ${item.company}` : ''}
                      </Text>
                    </View>
                  </TouchableOpacity>
                )}
                ListEmptyComponent={
                  <View style={{ padding: 32, alignItems: 'center' }}>
                    <Database size={32} color="#CBD5E1" />
                    <Text style={styles.emptyText}>
                      {t('لا توجد نتائج مطابقة')}
                    </Text>
                  </View>
                }
                style={{ maxHeight: 300 }}
              />
            </Card>
          </View>
        </Modal>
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
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    backgroundColor: '#FFFFFF',
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#0F172A',
  },
  infoBanner: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    backgroundColor: '#F8FAFC',
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  infoBannerText: {
    fontSize: 13,
    color: '#64748B',
    fontWeight: '700',
  },
  infoBannerHighlight: {
    color: '#0F172A',
    fontWeight: '900',
  },
  instructionText: {
    fontSize: 13,
    color: '#475569',
    fontWeight: '700',
    marginBottom: 16,
    lineHeight: 20,
  },
  itemCard: {
    padding: 16,
    marginBottom: 16,
    borderLeftWidth: 4,
    backgroundColor: '#FFFFFF',
  },
  itemName: {
    fontSize: 14,
    fontWeight: '900',
    color: '#1E293B',
  },
  itemSub: {
    fontSize: 11,
    color: '#64748B',
    fontWeight: '700',
    marginTop: 2,
  },
  sizeBadge: {
    marginTop: 4,
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  sizeBadgeText: {
    fontSize: 11,
    color: '#047857',
    fontWeight: '800',
  },
  qtyBadge: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    alignSelf: 'flex-start',
  },
  qtyBadgeText: {
    fontSize: 12,
    fontWeight: '900',
    color: '#4F46E5',
  },
  segmentBtn: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 10,
  },
  segmentBtnText: {
    fontSize: 11,
    fontWeight: '900',
  },
  mergeBox: {
    marginTop: 12,
    backgroundColor: '#F8FAFC',
    borderStyle: 'dashed',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 12,
    padding: 12,
  },
  mergeBoxHint: {
    fontSize: 10,
    color: '#94A3B8',
    fontWeight: '800',
    marginBottom: 6,
  },
  targetName: {
    fontSize: 13,
    fontWeight: '900',
    color: '#1F2937',
  },
  targetSub: {
    fontSize: 10,
    color: '#64748B',
    fontWeight: '700',
    marginTop: 2,
  },
  conversionWarning: {
    marginTop: 8,
    padding: 8,
    backgroundColor: '#FFFBEB',
    borderColor: '#FDE68A',
    borderWidth: 1,
    borderRadius: 8,
  },
  warningText: {
    fontSize: 10,
    color: '#92400E',
    fontWeight: '800',
    marginBottom: 2,
  },
  warningSubText: {
    fontSize: 9,
    color: '#B45309',
    fontWeight: '700',
    marginBottom: 4,
  },
  factorLabel: {
    fontSize: 10,
    color: '#78350F',
    fontWeight: '800',
  },
  factorInput: {
    backgroundColor: 'white',
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 4,
    width: 50,
    height: 24,
    textAlign: 'center',
    fontSize: 11,
    fontWeight: 'bold',
    color: '#1E293B',
    padding: 0,
  },
  effectiveText: {
    fontSize: 9,
    color: '#047857',
    fontWeight: '800',
    marginTop: 4,
  },
  noTargetText: {
    fontSize: 12,
    color: '#EF4444',
    fontWeight: '800',
  },
  changeBtn: {
    backgroundColor: '#E0F2FE',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  changeBtnText: {
    fontSize: 11,
    fontWeight: '900',
    color: '#0369A1',
  },
  footerBar: {
    padding: 24,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    backgroundColor: 'white',
  },
  pickerOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  pickerContent: {
    width: '100%',
    maxWidth: 480,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
  },
  pickerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  pickerTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#0F172A',
  },
  pickerSearch: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F1F5F9',
    borderRadius: 10,
    paddingHorizontal: 12,
    marginBottom: 12,
    height: 40,
  },
  pickerSearchInput: {
    flex: 1,
    fontSize: 13,
    color: '#0F172A',
    marginLeft: 8,
  },
  pickerItem: {
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  pickerItemName: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#1E293B',
  },
  pickerItemSub: {
    fontSize: 11,
    color: '#64748B',
    fontWeight: '700',
    marginTop: 2,
  },
  emptyText: {
    fontSize: 12,
    color: '#94A3B8',
    fontWeight: '700',
    marginTop: 8,
  },
});
