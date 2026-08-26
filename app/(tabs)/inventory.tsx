import React, { useState, useMemo, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, SafeAreaView, StyleSheet, ActivityIndicator, Modal, Alert, BackHandler, Platform, TextInput, KeyboardAvoidingView, StatusBar, useWindowDimensions } from 'react-native';
import { Package, Plus, Search, Trash2, Edit2, AlertTriangle, ChevronRight, PackageCheck, BarChart3, X, MinusCircle, PlusCircle, CheckSquare, Square, ArrowLeft } from 'lucide-react-native';
import { Card, Input, Button } from '../../components/UI';
import { Redirect, useRouter } from 'expo-router';
import { useIsFocused } from '@react-navigation/native';
import { useData, InventoryItem } from '../../context/DataContext';
import { useAuth } from '../../context/AuthContext';
import { useTranslation } from '../../utils/translations';
import { useTheme } from '../../context/ThemeContext';

export default function InventoryScreen() {
  const router = useRouter();
  const isFocused = useIsFocused();
  const { profile, language } = useAuth();
  const { t, isRTL, flexRow, flexRowRev, textAlign, textAlignRev, flexStart, flexEnd } = useTranslation(language);
  const { colors, isDark } = useTheme();

  const { width } = useWindowDimensions();
  const isWide = width >= 768;

  // Safely apply dynamic theme colors to the styles object inside InventoryScreen
  if ((styles as any).container) (styles as any).container = { ...(styles as any).container, backgroundColor: colors.background };
  if ((styles as any).appBar) {
    (styles as any).appBar = {
      ...(styles as any).appBar,
      backgroundColor: colors.surface,
      borderBottomColor: colors.border
    };
  }
  if ((styles as any).headerTitle) (styles as any).headerTitle = { ...(styles as any).headerTitle, color: colors.text };
  if ((styles as any).headerSubtitle) (styles as any).headerSubtitle = { ...(styles as any).headerSubtitle, color: colors.textSecondary };
  if ((styles as any).backButton) {
    (styles as any).backButton = {
      ...(styles as any).backButton,
      backgroundColor: colors.inputBackground,
      borderColor: colors.border
    };
  }
  if ((styles as any).addButton) (styles as any).addButton = { ...(styles as any).addButton, backgroundColor: colors.primary };
  if ((styles as any).statCard) {
    (styles as any).statCard = {
      ...(styles as any).statCard,
      backgroundColor: colors.surface,
      borderColor: colors.border
    };
  }
  if ((styles as any).activeFilterCard) {
    (styles as any).activeFilterCard = {
      ...(styles as any).activeFilterCard,
      borderColor: colors.primary,
      backgroundColor: colors.primaryLight
    };
  }
  if ((styles as any).activeAlertFilterCard) {
    (styles as any).activeAlertFilterCard = {
      ...(styles as any).activeAlertFilterCard,
      borderColor: colors.error,
      backgroundColor: isDark ? '#450a0a' : '#FFF1F2'
    };
  }
  if ((styles as any).statValue) (styles as any).statValue = { ...(styles as any).statValue, color: colors.text };
  if ((styles as any).statLabel) (styles as any).statLabel = { ...(styles as any).statLabel, color: colors.textSecondary };
  if ((styles as any).alertCard) {
    (styles as any).alertCard = {
      ...(styles as any).alertCard,
      backgroundColor: isDark ? '#450a0a' : '#FFF1F2',
      borderColor: isDark ? '#f87171' : '#FECDD3'
    };
  }
  if ((styles as any).alertText) (styles as any).alertText = { ...(styles as any).alertText, color: colors.error };
  if ((styles as any).searchBar) (styles as any).searchBar = { ...(styles as any).searchBar, backgroundColor: colors.inputBackground };
  if ((styles as any).searchInputField) (styles as any).searchInputField = { ...(styles as any).searchInputField, color: colors.text };
  if ((styles as any).itemCard) {
    (styles as any).itemCard = {
      ...(styles as any).itemCard,
      backgroundColor: colors.surface,
      borderColor: colors.border,
      borderWidth: 1
    };
  }
  if ((styles as any).selectedItemCard) {
    (styles as any).selectedItemCard = {
      ...(styles as any).selectedItemCard,
      borderColor: colors.primary,
      backgroundColor: colors.primaryLight
    };
  }
  if ((styles as any).lowStockBorder) (styles as any).lowStockBorder = { ...(styles as any).lowStockBorder, borderColor: colors.error };
  if ((styles as any).itemName) (styles as any).itemName = { ...(styles as any).itemName, color: colors.text };
  if ((styles as any).itemCategory) (styles as any).itemCategory = { ...(styles as any).itemCategory, color: colors.textSecondary };
  if ((styles as any).alertBadge) (styles as any).alertBadge = { ...(styles as any).alertBadge, backgroundColor: isDark ? '#450a0a' : '#FFE4E6' };
  if ((styles as any).alertBadgeText) (styles as any).alertBadgeText = { ...(styles as any).alertBadgeText, color: colors.error };
  if ((styles as any).quantityValue) (styles as any).quantityValue = { ...(styles as any).quantityValue, color: colors.text };
  if ((styles as any).unitText) (styles as any).unitText = { ...(styles as any).unitText, color: colors.textSecondary };
  if ((styles as any).minText) (styles as any).minText = { ...(styles as any).minText, color: colors.textSecondary };
  if ((styles as any).progressBg) (styles as any).progressBg = { ...(styles as any).progressBg, backgroundColor: colors.border };
  if ((styles as any).progressOk) (styles as any).progressOk = { ...(styles as any).progressOk, backgroundColor: colors.success };
  if ((styles as any).progressLow) (styles as any).progressLow = { ...(styles as any).progressLow, backgroundColor: colors.error };
  if ((styles as any).emptyText) (styles as any).emptyText = { ...(styles as any).emptyText, color: colors.textSecondary };
  if ((styles as any).modalContentCard) (styles as any).modalContentCard = { ...(styles as any).modalContentCard, backgroundColor: colors.surface };
  if ((styles as any).modalTitle) (styles as any).modalTitle = { ...(styles as any).modalTitle, color: colors.text };
  if ((styles as any).inputLabel) (styles as any).inputLabel = { ...(styles as any).inputLabel, color: colors.textSecondary };
  if ((styles as any).fab) (styles as any).fab = { ...(styles as any).fab, backgroundColor: colors.primary, borderColor: colors.surface };

  if (isWide) {
    (styles as any).modalOverlay = {
      ...(styles as any).modalOverlay,
      justifyContent: 'center',
      alignItems: 'center',
      padding: 40,
    };
    (styles as any).modalContentCard = {
      ...(styles as any).modalContentCard,
      width: '100%',
      maxWidth: 600,
      borderRadius: 24,
      borderTopLeftRadius: 24,
      borderTopRightRadius: 24,
      minHeight: 0,
      elevation: 20,
    };
  }

  const { 
    inventory: items, 
    loading, 
    addInventoryItem, 
    updateInventoryQty, 
    deleteInventoryItem,
    updateInventoryItem,
    refreshAll 
  } = useData();
  
  const [searchQuery, setSearchQuery] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'low'>('all');
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingItem, setEditingItem] = useState<any>(null);
  
  // Selection state
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const [form, setForm] = useState({
    name: '',
    category: '',
    quantity: '',
    unit: '',
    minQuantity: '5',
    company: '',
    color: '',
    size: ''
  });

  // Automatically update dynamic default unit depending on language
  useEffect(() => {
    if (!form.unit) {
      setForm(prev => ({ ...prev, unit: t('قطعة') }));
    }
  }, [language]);

  // Actions wrapped to match old hook names
  const addItem = (data: any) => addInventoryItem(data);
  const updateQuantity = (id: string, delta: number) => updateInventoryQty(id, delta);
  const deleteItem = (id: string) => deleteInventoryItem(id);
  const updateItem = (id: string, updates: any) => updateInventoryItem(id, updates);

  // Handle Android Back Button
  useEffect(() => {
    const backAction = () => {
      if (!isFocused) return false;

      if (selectedIds.length > 0) {
        setSelectedIds([]);
        return true;
      }
      if (showAddModal) {
        setShowAddModal(false);
        setEditingItem(null);
        return true;
      }
      if (Platform.OS !== 'web') {
        const mainScreen = (profile?.role === 'admin' || profile?.role === 'super_admin') ? '/(tabs)/approvals' : '/(tabs)';
        router.replace(mainScreen);
        return true;
      }
      return false;
    };

    const backHandler = BackHandler.addEventListener(
      'hardwareBackPress',
      backAction
    );

    return () => backHandler.remove();
  }, [showAddModal, selectedIds, isFocused, profile?.role]);

  if (profile?.role !== 'doctor') {
    return <Redirect href="/" />;
  }

  const stats = useMemo(() => {
    const lowStock = items.filter(i => i.quantity <= i.minQuantity).length;
    return {
      total: items.length,
      lowStock
    };
  }, [items]);

  const filteredItems = useMemo(() => {
    return items.filter(i => {
      const matchesSearch = i.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                            i.category.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesFilter = filterMode === 'all' || (i.quantity <= i.minQuantity);
      return matchesSearch && matchesFilter;
    }).sort((a,b) => (a.quantity <= a.minQuantity ? -1 : 1));
  }, [items, searchQuery, filterMode]);

  const handleSave = async () => {
    if (!form.name || !form.quantity) {
      Alert.alert(t('خطأ'), t('يرجى إدخال اسم المادة والكمية'));
      return;
    }

    const itemData = {
      name: form.name,
      category: form.category || t('عام'),
      quantity: parseFloat(form.quantity),
      unit: form.unit,
      minQuantity: parseFloat(form.minQuantity || '0'),
      company: form.company || '',
      color: form.color || '',
      size: form.size || '',
    };

    try {
      if (editingItem) {
        await updateItem(editingItem.id, itemData);
      } else {
        await addItem(itemData);
      }
      setShowAddModal(false);
      setEditingItem(null);
      setForm({ name: '', category: '', quantity: '', unit: t('قطعة'), minQuantity: '5', company: '', color: '', size: '' });
    } catch (e) {
      Alert.alert(t('خطأ'), t('فشل في حفظ المادة'));
    }
  };

  const startEdit = (item: InventoryItem) => {
    setEditingItem(item);
    setForm({
      name: item.name,
      category: item.category,
      quantity: item.quantity.toString(),
      unit: item.unit,
      minQuantity: item.minQuantity.toString(),
      company: item.company || '',
      color: item.color || '',
      size: item.size || ''
    });
    setShowAddModal(true);
  };

  const confirmDelete = (id: string) => {
    Alert.alert(t('حذف مادة'), t('هل أنت متأكد من حذف هذه المادة من المخزن؟'), [
      { text: t('إلغاء'), style: 'cancel' },
      { text: t('حذف'), style: 'destructive', onPress: () => deleteItem(id) }
    ]);
  };

  const toggleSelection = (id: string) => {
    setSelectedIds(prev => 
         prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  const bulkDelete = () => {
    Alert.alert(
      t('حذف بالجملة'),
      `${t('هل أنت متأكد من حذف')} ${selectedIds.length} ${t('مواد مختارة من المخزن؟')}`,
      [
        { text: t('إلغاء'), style: 'cancel' },
        { 
          text: t('حذف الكل'), 
          style: 'destructive',
          onPress: async () => {
             try {
                for (const id of selectedIds) {
                  await deleteItem(id);
                }
                setSelectedIds([]);
                Alert.alert(t('تم الحذف'), t('تم حذف المواد المحددة بنجاح'));
             } catch (e) {
                Alert.alert(t('خطأ'), t('حدث خطأ أثناء الحذف الجماعي'));
             }
          }
        }
      ]
    );
  };

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} backgroundColor={colors.background} />
      <SafeAreaView style={styles.appBar}>
        {selectedIds.length > 0 ? (
          <View style={[styles.header, { backgroundColor: colors.primaryLight, flexDirection: isRTL ? 'row' : 'row-reverse' }]}>
            <TouchableOpacity onPress={() => setSelectedIds([])} style={[styles.backButton, { marginLeft: isRTL ? 0 : 16, marginRight: isRTL ? 16 : 0, backgroundColor: colors.inputBackground, borderColor: colors.border }]}>
              <X size={20} color={colors.primary} />
            </TouchableOpacity>
            <TouchableOpacity onPress={bulkDelete} style={[styles.backButton, { backgroundColor: isDark ? '#450a0a' : '#FFF1F2', borderColor: isDark ? '#f87171' : '#FCA5A5' }]}>
              <Trash2 size={20} color={colors.error} />
            </TouchableOpacity>
            <View style={[styles.headerTitleContainer, { alignItems: flexStart }]}>
              <Text style={[styles.headerTitle, { textAlign }]}>{selectedIds.length} {t('مختار' as any)}</Text>
            </View>
          </View>
        ) : (
          <View style={[styles.header, { flexDirection: isRTL ? 'row' : 'row-reverse' }]}>
            <TouchableOpacity 
              style={[styles.backButton, { marginLeft: isRTL ? 0 : 16, marginRight: isRTL ? 16 : 0 }]} 
              onPress={() => router.back()}
            >
              {isRTL ? <ChevronRight size={20} color={colors.primary} /> : <ArrowLeft size={20} color={colors.primary} />}
            </TouchableOpacity>
            <View style={[styles.headerTitleContainer, { alignItems: flexStart }]}>
              <Text style={[styles.headerTitle, { textAlign }]}>{t('إدارة المخزن')}</Text>
              <View style={[styles.headerSubtitleRow, { flexDirection: flexRow }]}>
                 <Text style={[styles.headerSubtitle, { textAlign }]}>Warehouse & Supply Management</Text>
                 <Package size={10} color={colors.textSecondary} />
              </View>
            </View>
          </View>
        )}
        
        {/* Search Header */}
        <View style={styles.searchHeader}>
           <Input 
            placeholder={t("بحث سريع عن مادة...")} 
            icon={Search}
            value={searchQuery}
            onChangeText={setSearchQuery}
           />
        </View>

        {/* Stats Section */}
        <View style={[styles.statsContainer, { flexDirection: flexRow }]}>
          <TouchableOpacity 
            style={[styles.statCard, styles.flex1, filterMode === 'all' && styles.activeFilterCard, { flexDirection: flexRow }]} 
            onPress={() => setFilterMode('all')}
          >
            <BarChart3 size={20} color={filterMode === 'all' ? "#4F46E5" : "#94A3B8"} />
            <View>
              <Text style={[styles.statValue, filterMode === 'all' && { color: '#4F46E5' }, { textAlign }]}>{stats.total}</Text>
              <Text style={[styles.statLabel, { textAlign }]}>{t('إجمالي المواد')}</Text>
            </View>
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.statCard, styles.flex1, stats.lowStock > 0 && styles.alertCard, filterMode === 'low' && styles.activeAlertFilterCard, { flexDirection: flexRow }]}
            onPress={() => setFilterMode(filterMode === 'low' ? 'all' : 'low')}
          >
            <AlertTriangle size={20} color={stats.lowStock > 0 ? "#E11D48" : "#94A3B8"} />
            <View>
              <Text style={[styles.statValue, stats.lowStock > 0 && styles.alertText, { textAlign }]}>{stats.lowStock}</Text>
              <Text style={[styles.statLabel, { textAlign }]}>{t('مواد قاربت على النفاد')}</Text>
            </View>
          </TouchableOpacity>
        </View>
      </SafeAreaView>

      <ScrollView contentContainerStyle={[styles.scrollContent, isWide && { flexDirection: isRTL ? 'row-reverse' : 'row', flexWrap: 'wrap', gap: 16 }]} showsVerticalScrollIndicator={false}>
        {filteredItems.length === 0 ? (
          <View style={styles.emptyState}>
            <Package size={64} color="#E2E8F0" />
            <Text style={styles.emptyText}>{t('لم يتم العثور على مواد في المخزن')}</Text>
          </View>
        ) : (
          filteredItems.map(item => {
            const isLow = item.quantity <= item.minQuantity;
            const isSelected = selectedIds.includes(item.id);
            return (
              <TouchableOpacity
                key={item.id}
                onLongPress={() => toggleSelection(item.id)}
                onPress={() => {
                  if (selectedIds.length > 0) toggleSelection(item.id);
                }}
                activeOpacity={0.8}
              >
                <Card style={[styles.itemCard, isLow && styles.lowStockBorder, isSelected && styles.selectedItemCard, isWide && { width: '48%', minWidth: 320, flexGrow: 1 }]}>
                  <View style={[styles.itemHeader, { flexDirection: flexRow }]}>
                    <View style={styles.flex1}>
                      <View style={[styles.nameRow, { flexDirection: flexRow }]}>
                        <View style={{ flexDirection: flexRow, alignItems: 'center', gap: 12 }}>
                          {selectedIds.length > 0 && (
                            isSelected ? <CheckSquare size={20} color="#4F46E5" /> : <Square size={20} color="#CBD5E1" />
                          )}
                          <Text style={[styles.itemName, { textAlign }]}>{item.name}</Text>
                        </View>
                        {isLow && (
                          <View style={[styles.alertBadge, { flexDirection: flexRow }]}>
                            <AlertTriangle size={10} color="#BE123C" />
                            <Text style={styles.alertBadgeText}>{t('منخفض')}</Text>
                          </View>
                        )}
                      </View>
                      <Text style={[styles.itemCategory, { textAlign }]}>{item.category || t('بدون تصنيف')}</Text>
                      <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', flexWrap: 'wrap', gap: 6, marginTop: 4, justifyContent: isRTL ? 'flex-end' : 'flex-start' }}>
                        {item.company ? (
                           <View style={{ backgroundColor: '#F1F5F9', paddingHorizontal: 6, paddingVertical: 1.5, borderRadius: 4 }}>
                              <Text style={{ fontSize: 9, color: '#475569', fontWeight: '700' }}>{t('الشركة')}: {item.company}</Text>
                           </View>
                        ) : null}
                        {item.size ? (
                           <View style={{ backgroundColor: '#ECFDF5', paddingHorizontal: 6, paddingVertical: 1.5, borderRadius: 4 }}>
                              <Text style={{ fontSize: 9, color: '#059669', fontWeight: '700' }}>{t('الحجم')}: {item.size}</Text>
                           </View>
                        ) : null}
                        {item.color ? (
                           <View style={{ backgroundColor: '#FFF7ED', paddingHorizontal: 6, paddingVertical: 1.5, borderRadius: 4 }}>
                              <Text style={{ fontSize: 9, color: '#D97706', fontWeight: '700' }}>{t('اللون')}: {item.color}</Text>
                           </View>
                        ) : null}
                      </View>
                    </View>
                    {!selectedIds.length && (
                      <View style={[styles.itemActions, { flexDirection: flexRow }]}>
                        <TouchableOpacity onPress={() => startEdit(item)}>
                          <Edit2 size={16} color="#4F46E5" />
                        </TouchableOpacity>
                        <TouchableOpacity onPress={() => confirmDelete(item.id)}>
                          <Trash2 size={16} color="#E11D48" />
                        </TouchableOpacity>
                      </View>
                    )}
                  </View>

                <View style={[styles.stockRow, { flexDirection: flexRow }]}>
                  <View style={[styles.quantityContainer, { alignItems: flexStart }]}>
                    <Text style={[styles.quantityValue, isLow && styles.alertText]}>
                      {item.quantity} 
                      <Text style={styles.unitText}> {t(item.unit as any)}</Text>
                    </Text>
                    <Text style={[styles.minText, { textAlign }]}>{t('الحد الأدنى:')} {item.minQuantity}</Text>
                  </View>

                  <View style={[styles.quickActions, { flexDirection: flexRow }]}>
                    <TouchableOpacity 
                      onPress={() => updateQuantity(item.id, -1)}
                      style={styles.smallBtn}
                    >
                      <MinusCircle size={20} color="#64748B" />
                    </TouchableOpacity>
                    <TouchableOpacity 
                      onPress={() => updateQuantity(item.id, 1)}
                      style={styles.smallBtn}
                    >
                      <PlusCircle size={20} color="#4F46E5" />
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Progress Bar */}
                <View style={styles.progressBg}>
                  <View 
                    style={[
                      styles.progressFill, 
                      { width: `${Math.min(100, (item.quantity / (item.minQuantity * 3)) * 100)}%` },
                      isLow ? styles.progressLow : styles.progressOk
                    ]} 
                  />
                </View>
              </Card>
            </TouchableOpacity>
          );
        })
        )}
      </ScrollView>

      {/* Floating Add Button */}
      <TouchableOpacity 
        style={[styles.fab, { right: isRTL ? undefined : 24, left: isRTL ? 24 : undefined }]} 
        onPress={() => {
          setEditingItem(null);
          setForm({
            name: '',
            category: '',
            quantity: '',
            unit: t('قطعة'),
            minQuantity: '5',
            company: '',
            color: '',
            size: ''
          });
          setShowAddModal(true);
        }}
      >
        <Plus size={32} color="white" />
      </TouchableOpacity>

      <Modal 
        visible={showAddModal} 
        animationType="slide" 
        transparent
        onRequestClose={() => { setShowAddModal(false); setEditingItem(null); }}
      >
        <KeyboardAvoidingView 
          style={styles.modalOverlay} 
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <TouchableOpacity 
            style={StyleSheet.absoluteFill} 
            activeOpacity={1} 
            onPress={() => { setShowAddModal(false); setEditingItem(null); }}
          />
          <Card style={[styles.modalContentCard, { maxHeight: '85%', width: '100%' }]}>
            <View style={[styles.modalHeader, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
              <Text style={styles.modalTitle}>{editingItem ? t('تعديل مادة') : t('إضافة مادة جديدة')}</Text>
              <TouchableOpacity onPress={() => { setShowAddModal(false); setEditingItem(null); }}>
                <X size={20} color="#64748B" />
              </TouchableOpacity>
            </View>

            <ScrollView 
              showsVerticalScrollIndicator={false} 
              style={{ flexShrink: 1, flexGrow: 1 }}
              contentContainerStyle={{ paddingBottom: 40 }}
              keyboardShouldPersistTaps="handled"
            >
              <Text style={[styles.inputLabel, { textAlign: isRTL ? 'right' : 'left' }]}>{t('اسم المادة')}</Text>
              <Input
                placeholder={t('مثل: كفوف طبية، مادة تعقيم...')}
                value={form.name}
                onChangeText={v => setForm({...form, name: v})}
              />

              <Text style={[styles.inputLabel, { textAlign: isRTL ? 'right' : 'left' }]}>{t('التصنيف (اختياري)')}</Text>
              <Input
                placeholder={t('مثل: مواد استهلاكية، أدوات...')}
                value={form.category}
                onChangeText={v => setForm({...form, category: v})}
              />

              <Text style={[styles.inputLabel, { textAlign: isRTL ? 'right' : 'left' }]}>{t('الشركة')}</Text>
              <Input
                placeholder={t('الشركة')}
                value={form.company}
                onChangeText={v => setForm({...form, company: v})}
              />

              <View style={[styles.row, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
                <View style={styles.flex1}>
                  <Text style={[styles.inputLabel, { textAlign: isRTL ? 'right' : 'left' }]}>{t('اللون (اختياري)')}</Text>
                  <Input
                    placeholder={t('اللون')}
                    value={form.color}
                    onChangeText={v => setForm({...form, color: v})}
                  />
                </View>
                <View style={styles.flex1}>
                  <Text style={[styles.inputLabel, { textAlign: isRTL ? 'right' : 'left' }]}>{t('الحجم')}</Text>
                  <Input
                    placeholder={t('الحجم')}
                    value={form.size}
                    onChangeText={v => setForm({...form, size: v})}
                  />
                </View>
              </View>

              <View style={[styles.row, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
                <View style={styles.flex1}>
                  <Text style={[styles.inputLabel, { textAlign: isRTL ? 'right' : 'left' }]}>{t('الكمية الحالية')}</Text>
                  <Input
                    placeholder="0"
                    keyboardType="numeric"
                    value={form.quantity}
                    onChangeText={v => setForm({...form, quantity: v})}
                  />
                </View>
                <View style={styles.flex1}>
                  <Text style={[styles.inputLabel, { textAlign: isRTL ? 'right' : 'left' }]}>{t('الوحدة')}</Text>
                  <Input
                    placeholder={t('قطعة / علبة')}
                    value={form.unit}
                    onChangeText={v => setForm({...form, unit: v})}
                  />
                </View>
              </View>

              <Text style={[styles.inputLabel, { textAlign: isRTL ? 'right' : 'left' }]}>{t('حد التنبيه (أقل كمية مسموحة)')}</Text>
              <Input
                placeholder={t('مثلاً: 5')}
                keyboardType="numeric"
                value={form.minQuantity}
                onChangeText={v => setForm({...form, minQuantity: v})}
              />

              <View style={[styles.modalFooter, { flexDirection: isRTL ? 'row-reverse' : 'row', marginTop: 24 }]}>
                <Button 
                  title={t('إلغاء')} 
                  onPress={() => { setShowAddModal(false); setEditingItem(null); }} 
                  variant="secondary" 
                  style={styles.flex1} 
                />
                <Button 
                  title={editingItem ? t('تحديث' as any) : t('إضافة' as any)} 
                  onPress={handleSave} 
                  style={styles.flex2} 
                />
              </View>
            </ScrollView>
          </Card>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  flex1: { flex: 1 },
  flex2: { flex: 2 },
  appBar: { 
    backgroundColor: '#FFFFFF', 
    borderBottomWidth: 1.5, 
    borderBottomColor: '#F1F5F9',
    elevation: 2,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.02,
    shadowRadius: 8,
  },
  header: { 
    paddingHorizontal: 16, 
    paddingTop: Platform.OS === 'ios' ? 8 : 14, 
    paddingBottom: 10, 
    alignItems: 'center', 
    justifyContent: 'space-between',
    height: 60,
  },
  headerTitleContainer: {
    justifyContent: 'center',
  },
  headerTitle: { 
    fontSize: 18, 
    fontWeight: '800', 
    color: '#0F172A',
    letterSpacing: -0.3,
  },
  headerSubtitle: { 
    fontSize: 10, 
    fontWeight: '600', 
    color: '#64748B',
    letterSpacing: 0.5,
    marginTop: 2,
  },
  headerSubtitleRow: { alignItems: 'center', gap: 4 },
  backButton: { 
    width: 40, 
    height: 40, 
    borderRadius: 12, 
    backgroundColor: '#F1F5F9', 
    alignItems: 'center', 
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  addButton: { width: 44, height: 44, borderRadius: 12, backgroundColor: '#4F46E5', justifyContent: 'center', alignItems: 'center' },
  
  statsContainer: { gap: 12, paddingHorizontal: 24, paddingBottom: 12 },
  statCard: { alignItems: 'center', gap: 12, padding: 12, borderRadius: 16, backgroundColor: 'white', borderWidth: 1, borderColor: '#F1F5F9' },
  activeFilterCard: { borderColor: '#4F46E5', backgroundColor: '#EEF2FF', borderWidth: 1.5 },
  activeAlertFilterCard: { borderColor: '#E11D48', backgroundColor: '#FFF1F2', borderWidth: 1.5 },
  statValue: { fontSize: 16, fontWeight: '900', color: '#1E293B' },
  statLabel: { fontSize: 9, color: '#64748B' },
  alertCard: { backgroundColor: '#FFF1F2', borderColor: '#FECDD3', borderWidth: 1 },
  alertText: { color: '#E11D48' },

  searchHeader: { paddingHorizontal: 24, paddingBottom: 12 },
  searchBar: { alignItems: 'center', backgroundColor: '#F1F5F9', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12, gap: 8 },
  searchInputField: { flex: 1, fontSize: 14, color: '#1E293B', fontWeight: '700' },

  scrollContent: { padding: 20, gap: 12, paddingBottom: 140 },
  itemCard: { padding: 16, gap: 12 },
  selectedItemCard: { borderColor: '#4F46E5', borderWidth: 2, backgroundColor: '#F5F7FF' },
  lowStockBorder: { borderColor: '#FECDD3', borderWidth: 1.5 },
  itemHeader: { justifyContent: 'space-between', alignItems: 'flex-start' },
  nameRow: { alignItems: 'center', gap: 8 },
  itemName: { fontSize: 16, fontWeight: '900', color: '#1E293B' },
  itemCategory: { fontSize: 11, color: '#94A3B8', fontWeight: '600', marginTop: 2 },
  alertBadge: { alignItems: 'center', gap: 4, backgroundColor: '#FFE4E6', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
  alertBadgeText: { fontSize: 8, fontWeight: '800', color: '#BE123C' },
  itemActions: { flexDirection: 'row', gap: 12 },

  stockRow: { justifyContent: 'space-between', alignItems: 'center' },
  quantityContainer: {},
  quantityValue: { fontSize: 20, fontWeight: '900', color: '#1E293B' },
  unitText: { fontSize: 12, color: '#64748B', fontWeight: '500' },
  minText: { fontSize: 10, color: '#94A3B8', marginTop: 2 },
  
  quickActions: { gap: 8, alignItems: 'center' },
  smallBtn: { padding: 8 },
  
  progressBg: { height: 4, backgroundColor: '#F1F5F9', borderRadius: 2, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 2 },
  progressOk: { backgroundColor: '#10B981' },
  progressLow: { backgroundColor: '#E11D48' },

  emptyState: { alignItems: 'center', justifyContent: 'center', paddingVertical: 80, gap: 16 },
  emptyText: { color: '#94A3B8', fontSize: 14, fontWeight: '700' },

  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContentCard: { backgroundColor: 'white', borderTopLeftRadius: 32, borderTopRightRadius: 32, padding: 24, minHeight: '60%' },
  modalHeader: { justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 },
  modalTitle: { fontSize: 18, fontWeight: '900', color: '#1E293B' },
  inputLabel: { fontSize: 14, fontWeight: '700', color: '#64748B', marginBottom: 8, marginTop: 12 },
  row: { gap: 12 },
  modalFooter: { gap: 12, marginTop: 32 },
  fab: { position: 'absolute', bottom: 24, width: 60, height: 60, borderRadius: 20, backgroundColor: '#4F46E5', alignItems: 'center', justifyContent: 'center', shadowColor: '#4F46E5', shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.3, shadowRadius: 12, elevation: 10, borderWidth: 3, borderColor: 'white' },
});
