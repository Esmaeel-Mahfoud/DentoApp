import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { View as RNView, Text as RNText, ScrollView as RNScrollView, TouchableOpacity as RNTouchableOpacity, StyleSheet as RNStyleSheet, Alert as RNAlert, Platform as RNPlatform, Modal as RNModal, TextInput as RNTextInput, StatusBar, SafeAreaView } from 'react-native';
import { useData } from '../../context/DataContext';
import { useAuth, getCurrencySymbol } from '../../context/AuthContext';
import { Redirect, router } from 'expo-router';
import { useIsFocused } from '@react-navigation/native';
import { 
  Banknote, Calendar, Plus, Trash2, Home, Users, Coffee, 
  ShoppingCart, PlusCircle, ArrowLeft, Filter, AlertCircle, X, Check
} from 'lucide-react-native';
import { Card, Button, Input } from '../../components/UI';
import DateTimePicker from '../../components/SafeDateTimePicker';
import { useTranslation } from '../../utils/translations';
import { useTheme } from '../../context/ThemeContext';
import { calculateFinancials, AssistantBalanceDetail } from '../../utils/finance';

export default function ExpensesScreen() {
  const { profile, localCurrency, language } = useAuth();
  const { t, isRTL } = useTranslation(language);
  const isFocused = useIsFocused();
  const { colors, isDark } = useTheme();

  // Safely apply dynamic theme colors to the styles object inside ExpensesScreen
  if ((styles as any).container) (styles as any).container = { ...(styles as any).container, backgroundColor: colors.background };
  if ((styles as any).header) {
    (styles as any).header = {
      ...(styles as any).header,
      backgroundColor: colors.surface,
      borderBottomColor: colors.border
    };
  }
  if ((styles as any).headerTitle) (styles as any).headerTitle = { ...(styles as any).headerTitle, color: colors.text };
  if ((styles as any).headerSubtitle) (styles as any).headerSubtitle = { ...(styles as any).headerSubtitle, color: colors.textSecondary };
  if ((styles as any).addBtn) (styles as any).addBtn = { ...(styles as any).addBtn, backgroundColor: colors.primary };
  if ((styles as any).filterCard) {
    (styles as any).filterCard = {
      ...(styles as any).filterCard,
      backgroundColor: colors.surface,
      borderColor: colors.border
    };
  }
  if ((styles as any).filterTitle) (styles as any).filterTitle = { ...(styles as any).filterTitle, color: colors.text };
  if ((styles as any).dateField) {
    (styles as any).dateField = {
      ...(styles as any).dateField,
      backgroundColor: colors.inputBackground,
      borderColor: colors.border
    };
  }
  if ((styles as any).dateLabel) (styles as any).dateLabel = { ...(styles as any).dateLabel, color: colors.textSecondary };
  if ((styles as any).dateValue) (styles as any).dateValue = { ...(styles as any).dateValue, color: colors.text };
  if ((styles as any).statsCard) {
    (styles as any).statsCard = {
      ...(styles as any).statsCard,
      backgroundColor: colors.primary,
    };
  }
  if ((styles as any).statsLabel) (styles as any).statsLabel = { ...(styles as any).statsLabel, color: colors.primaryLight };
  if ((styles as any).statsAmount) (styles as any).statsAmount = { ...(styles as any).statsAmount, color: 'white' };
  if ((styles as any).sectionTitle) (styles as any).sectionTitle = { ...(styles as any).sectionTitle, color: colors.text };
  if ((styles as any).sectionCount) (styles as any).sectionCount = { ...(styles as any).sectionCount, color: colors.textSecondary };
  if ((styles as any).emptyContainer) {
    (styles as any).emptyContainer = {
      ...(styles as any).emptyContainer,
      backgroundColor: colors.surface,
      borderColor: colors.border
    };
  }
  if ((styles as any).emptyText) (styles as any).emptyText = { ...(styles as any).emptyText, color: colors.textSecondary };
  if ((styles as any).expenseItem) {
    (styles as any).expenseItem = {
      ...(styles as any).expenseItem,
      backgroundColor: colors.surface,
      borderColor: colors.border
    };
  }
  if ((styles as any).expenseCategoryText) (styles as any).expenseCategoryText = { ...(styles as any).expenseCategoryText, color: colors.text };
  if ((styles as any).expenseDate) (styles as any).expenseDate = { ...(styles as any).expenseDate, color: colors.textSecondary };
  if ((styles as any).expenseNote) (styles as any).expenseNote = { ...(styles as any).expenseNote, color: colors.textSecondary };
  if ((styles as any).expenseAmountText) (styles as any).expenseAmountText = { ...(styles as any).expenseAmountText, color: colors.text };
  if ((styles as any).deleteBtn) (styles as any).deleteBtn = { ...(styles as any).deleteBtn, backgroundColor: isDark ? '#450a0a' : '#FEF2F2' };
  if ((styles as any).modalContent) {
    (styles as any).modalContent = {
      ...(styles as any).modalContent,
      backgroundColor: colors.surface,
    };
  }
  if ((styles as any).modalHeader) (styles as any).modalHeader = { ...(styles as any).modalHeader, borderBottomColor: colors.border };
  if ((styles as any).modalTitle) (styles as any).modalTitle = { ...(styles as any).modalTitle, color: colors.text };
  if ((styles as any).inputLabel) (styles as any).inputLabel = { ...(styles as any).inputLabel, color: colors.textSecondary };
  if ((styles as any).selectorButton) {
    (styles as any).selectorButton = {
      ...(styles as any).selectorButton,
      backgroundColor: colors.inputBackground,
      borderColor: colors.border
    };
  }
  if ((styles as any).selectorButtonText) (styles as any).selectorButtonText = { ...(styles as any).selectorButtonText, color: colors.text };
  if ((styles as any).dropdownContainer) {
    (styles as any).dropdownContainer = {
      ...(styles as any).dropdownContainer,
      backgroundColor: colors.surface,
      borderColor: colors.border
    };
  }
  if ((styles as any).dropdownItem) (styles as any).dropdownItem = { ...(styles as any).dropdownItem, borderBottomColor: colors.border };
  if ((styles as any).dropdownItemText) (styles as any).dropdownItemText = { ...(styles as any).dropdownItemText, color: colors.text };
  if ((styles as any).limitBanner) {
    (styles as any).limitBanner = {
      ...(styles as any).limitBanner,
      backgroundColor: isDark ? '#064e3b' : '#ECFDF5',
      borderColor: isDark ? '#047857' : '#A7F3D0'
    };
  }
  if ((styles as any).limitBannerTitle) (styles as any).limitBannerTitle = { ...(styles as any).limitBannerTitle, color: colors.success };
  if ((styles as any).limitBannerAmount) (styles as any).limitBannerAmount = { ...(styles as any).limitBannerAmount, color: colors.success };
  if ((styles as any).limitBannerSubtitle) (styles as any).limitBannerSubtitle = { ...(styles as any).limitBannerSubtitle, color: colors.success };
  if ((styles as any).errorContainer) {
    (styles as any).errorContainer = {
      ...(styles as any).errorContainer,
      backgroundColor: isDark ? '#450a0a' : '#FFF1F2',
      borderColor: isDark ? '#f87171' : '#FFE4E6'
    };
  }
  if ((styles as any).errorTextMsg) (styles as any).errorTextMsg = { ...(styles as any).errorTextMsg, color: colors.error };
  
  const { 
    expenses = [], 
    assistants = [], 
    addExpense, 
    deleteExpense, 
    fetchAssistantBalances,
    loading 
  } = useData();

  if (profile?.role !== 'doctor') {
    return <Redirect href="/(tabs)/profile" />;
  }

  // State for Date Filter (Default to current month)
  const getInitialDates = () => {
    const now = new Date();
    const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
    const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);
    return { from: firstDay, to: lastDay };
  };

  const [dateFilter, setDateFilter] = useState(getInitialDates());
  const [showFromPicker, setShowFromPicker] = useState(false);
  const [showToPicker, setShowToPicker] = useState(false);

  // Modal States
  const [showAddModal, setShowAddModal] = useState(false);
  const [formCategory, setFormCategory] = useState<'rent' | 'salary' | 'daily' | 'assistant_payment' | 'materials' | 'other'>('daily');
  const [formAmount, setFormAmount] = useState('');
  const [formNote, setFormNote] = useState('');
  const [formDate, setFormDate] = useState(new Date());
  const [showFormDatePicker, setShowFormDatePicker] = useState(false);
  const [selectedAssistantId, setSelectedAssistantId] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Dropdown selector toggle states
  const [showCategorySelector, setShowCategorySelector] = useState(false);
  const [showAssistantSelector, setShowAssistantSelector] = useState(false);

  // Handle Android Back Button
  useEffect(() => {
    const backAction = () => {
      if (!isFocused) return false;

      if (showCategorySelector) {
        setShowCategorySelector(false);
        return true;
      }
      if (showAssistantSelector) {
        setShowAssistantSelector(false);
        return true;
      }
      if (showAddModal) {
        setShowAddModal(false);
        return true;
      }
      if (RNPlatform.OS !== 'web') {
        const mainScreen = (profile?.role === 'admin' || profile?.role === 'super_admin') ? '/(tabs)/approvals' : '/(tabs)';
        router.replace(mainScreen);
        return true;
      }
      return false;
    };

    if (RNPlatform.OS !== 'web') {
      const { BackHandler } = require('react-native');
      const backHandler = BackHandler.addEventListener(
        'hardwareBackPress',
        backAction
      );
      return () => backHandler.remove();
    }
  }, [showAddModal, showCategorySelector, showAssistantSelector, isFocused, profile?.role]);

  const categories = [
    { key: 'rent', labelAr: 'إيجار العيادة', labelEn: 'Clinic Rent', icon: Home, bg: '#EFF6FF', color: '#1D4ED8' },
    { key: 'salary', labelAr: 'رواتب موظفين', labelEn: 'Employee Salaries', icon: Users, bg: '#F5F3FF', color: '#6D28D9' },
    { key: 'daily', labelAr: 'مصاريف يومية', labelEn: 'Daily Expenses', icon: Coffee, bg: '#FEF3C7', color: '#B45309' },
    { key: 'assistant_payment', labelAr: 'دفعة لطبيب مساعد', labelEn: 'Assistant Doctor Payment', icon: Users, bg: '#ECFDF5', color: '#047857' },
    { key: 'materials', labelAr: 'فاتورة مشتريات مواد', labelEn: 'Material Purchase Invoice', icon: ShoppingCart, bg: '#FFF1F2', color: '#BE123C' },
    { key: 'other', labelAr: 'مصاريف أخرى', labelEn: 'Other Expenses', icon: PlusCircle, bg: '#F1F5F9', color: '#475569' }
  ];

  // Helper to format currency symbol
  const currencySymbol = getCurrencySymbol(profile, localCurrency);

  // Dynamic language helper
  const getCatLabel = (catKey: string) => {
    const cat = categories.find(c => c.key === catKey);
    if (!cat) return catKey;
    return language === 'ar' ? cat.labelAr : cat.labelEn;
  };

  const getCatColor = (catKey: string) => {
    const cat = categories.find(c => c.key === catKey);
    return cat ? cat.color : '#4F46E5';
  };

  const getCatBg = (catKey: string) => {
    const cat = categories.find(c => c.key === catKey);
    return cat ? cat.bg : '#F3F4F6';
  };

  const getCatIcon = (catKey: string) => {
    const cat = categories.find(c => c.key === catKey);
    return cat ? cat.icon : PlusCircle;
  };

  // State for assistant balances fetched on-demand from SQLite
  const [assistantBalances, setAssistantBalances] = useState<AssistantBalanceDetail[]>([]);
  const [loadingBalances, setLoadingBalances] = useState(false);

  const loadBalances = useCallback(async () => {
    setLoadingBalances(true);
    try {
      const bals = await fetchAssistantBalances();
      setAssistantBalances(bals);
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingBalances(false);
    }
  }, [fetchAssistantBalances]);

  useEffect(() => {
    loadBalances();
  }, [loadBalances, expenses, assistants]);

  // Selected Assistant details
  const currentSelectedAssistant = useMemo(() => {
    if (!selectedAssistantId) return null;
    return assistantBalances.find(b => b.id === selectedAssistantId) || null;
  }, [selectedAssistantId, assistantBalances]);

  // Filtered Expenses for List
  const filteredExpenses = useMemo(() => {
    const fromTime = dateFilter.from.getTime();
    const toTime = dateFilter.to.getTime();

    return expenses.filter(exp => {
      const expDate = new Date(exp.date).getTime();
      return expDate >= fromTime && expDate <= toTime;
    });
  }, [expenses, dateFilter]);

  // Totals Breakdown
  const totals = useMemo(() => {
    let grandTotal = 0;
    const categoryBreakdown: { [key: string]: number } = {
      rent: 0,
      salary: 0,
      daily: 0,
      assistant_payment: 0,
      materials: 0,
      other: 0
    };

    filteredExpenses.forEach(exp => {
      const amt = Number(exp.amount || 0);
      grandTotal += amt;
      if (categoryBreakdown[exp.category] !== undefined) {
        categoryBreakdown[exp.category] += amt;
      } else {
        categoryBreakdown.other += amt;
      }
    });

    return { grandTotal, breakdown: categoryBreakdown };
  }, [filteredExpenses]);

  // Submission validation and execution
  const handleSaveExpense = async () => {
    setErrorMsg('');
    const amt = parseFloat(formAmount);
    if (isNaN(amt) || amt <= 0) {
      setErrorMsg(language === 'ar' ? 'يرجى إدخال مبلغ صحيح أكبر من الصفر' : 'Please enter a valid amount greater than zero');
      return;
    }

    if (formCategory === 'assistant_payment') {
      if (!selectedAssistantId) {
        setErrorMsg(language === 'ar' ? 'يرجى اختيار الطبيب المساعد المستلم' : 'Please select the assistant doctor');
        return;
      }

      const balInfo = assistantBalances.find(b => b.id === selectedAssistantId);
      if (!balInfo) {
        setErrorMsg(language === 'ar' ? 'خطأ في التعرف على الطبيب المساعد' : 'Error identifying assistant doctor');
        return;
      }

      if (amt > balInfo.availableBalance) {
        setErrorMsg(
          language === 'ar' 
            ? `تجاوز الحد المسموح: لا يمكن دفع أكثر من مستحقات الطبيب الحالية البالغة ${balInfo.availableBalance.toLocaleString()} ${currencySymbol}` 
            : `Exceeded Limit: Cannot withdraw more than doctor's current earned balance of ${balInfo.availableBalance.toLocaleString()} ${currencySymbol}`
        );
        return;
      }
    }

    try {
      const year = formDate.getFullYear();
      const month = String(formDate.getMonth() + 1).padStart(2, '0');
      const day = String(formDate.getDate()).padStart(2, '0');
      const dateString = `${year}-${month}-${day}`;

      await addExpense({
        category: formCategory,
        amount: amt,
        date: dateString,
        note: formNote.trim(),
        assistantId: formCategory === 'assistant_payment' ? selectedAssistantId : undefined
      });

      // Clear form and close modal
      setFormAmount('');
      setFormNote('');
      setSelectedAssistantId('');
      setFormDate(new Date());
      setShowAddModal(false);
      RNAlert.alert(
        language === 'ar' ? 'تم الحفظ' : 'Saved',
        language === 'ar' ? 'تم تسجيل المصروف بنجاح!' : 'Expense recorded successfully!'
      );
    } catch (e: any) {
      setErrorMsg(e.message || 'Error occurred');
    }
  };

  const handleDeleteExpense = (id: string, itemAmount: number, itemCat: string) => {
    RNAlert.alert(
      language === 'ar' ? 'تأكيد الحذف' : 'Confirm Delete',
      language === 'ar' 
        ? `هل أنت متأكد من حذف هذا المصروف بقيمة ${itemAmount.toLocaleString()} ${currencySymbol}؟`
        : `Are you sure you want to delete this expense of ${itemAmount.toLocaleString()} ${currencySymbol}?`,
      [
        { text: language === 'ar' ? 'إلغاء' : 'Cancel', style: 'cancel' },
        { 
          text: language === 'ar' ? 'حذف' : 'Delete', 
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteExpense(id);
            } catch (err: any) {
              RNAlert.alert('Error', err.message);
            }
          }
        }
      ]
    );
  };

  return (
    <RNView style={styles.container}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} backgroundColor={colors.surface} />
      <SafeAreaView style={styles.safeArea}>
        
        {/* Header Bar */}
        <RNView style={[styles.header, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
          <RNView style={{ alignItems: isRTL ? 'flex-end' : 'flex-start' }}>
            <RNText style={styles.headerTitle}>
              {language === 'ar' ? 'مصاريف العيادة' : 'Clinic Expenses'}
            </RNText>
            <RNText style={styles.headerSubtitle}>
              {language === 'ar' ? 'متابعة المصاريف ومسحوبات الأطباء' : 'Track clinic costs & doctor payouts'}
            </RNText>
          </RNView>
          
          <RNTouchableOpacity 
            onPress={() => setShowAddModal(true)}
            style={styles.addBtn}
          >
            <Plus size={20} color="#FFFFFF" />
            <RNText style={styles.addBtnText}>
              {language === 'ar' ? 'إضافة مصروف' : 'Add Expense'}
            </RNText>
          </RNTouchableOpacity>
        </RNView>

        {/* Date Filter Card */}
        <Card style={styles.filterCard}>
          <RNView style={[styles.filterHeader, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
            <Filter size={16} color="#64748B" />
            <RNText style={[styles.filterTitle, { textAlign: isRTL ? 'right' : 'left' }]}>
              {language === 'ar' ? 'فلترة حسب الفترة الزمنية:' : 'Filter by date range:'}
            </RNText>
          </RNView>

          <RNView style={{ flexDirection: isRTL ? 'row-reverse' : 'row', gap: 10 }}>
            <RNTouchableOpacity 
              onPress={() => setShowFromPicker(true)} 
              style={styles.dateField}
            >
              <RNText style={styles.dateLabel}>{t('من تاريخ')}</RNText>
              <RNText style={styles.dateValue}>
                {dateFilter.from.toLocaleDateString(language === 'ar' ? 'ar-SY' : (language === 'tr' ? 'tr-TR' : 'en-US'))}
              </RNText>
            </RNTouchableOpacity>

            <RNTouchableOpacity 
              onPress={() => setShowToPicker(true)} 
              style={styles.dateField}
            >
              <RNText style={styles.dateLabel}>{t('إلى تاريخ')}</RNText>
              <RNText style={styles.dateValue}>
                {dateFilter.to.toLocaleDateString(language === 'ar' ? 'ar-SY' : (language === 'tr' ? 'tr-TR' : 'en-US'))}
              </RNText>
            </RNTouchableOpacity>
          </RNView>

          {showFromPicker && (
            <DateTimePicker 
              value={dateFilter.from} 
              mode="date" 
              display="spinner" 
              onChange={(e, d) => { 
                setShowFromPicker(RNPlatform.OS === 'ios'); 
                if(d) {
                  setDateFilter(prev => ({ ...prev, from: d }));
                }
              }} 
            />
          )}

          {showToPicker && (
            <DateTimePicker 
              value={dateFilter.to} 
              mode="date" 
              display="spinner" 
              onChange={(e, d) => { 
                setShowToPicker(RNPlatform.OS === 'ios'); 
                if(d) {
                  setDateFilter(prev => ({ ...prev, to: d }));
                }
              }} 
            />
          )}
        </Card>

        {/* Expenses List & Stats Scrollview */}
        <RNScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
          
          {/* Main Dashboard Stats Widget */}
          <Card style={styles.statsCard}>
            <RNText style={styles.statsLabel}>
              {language === 'ar' ? 'إجمالي المصاريف للفترة المحددة' : 'Total Expenses for Selected Period'}
            </RNText>
            <RNText style={styles.statsAmount}>
              {totals.grandTotal.toLocaleString()} {currencySymbol}
            </RNText>

            {/* Categories breakdown grid */}
            <RNView style={styles.gridContainer}>
              {categories.map((cat) => {
                const amount = totals.breakdown[cat.key] || 0;
                const IconComponent = cat.icon;
                return (
                  <RNView key={cat.key} style={[styles.gridCell, { backgroundColor: cat.bg }]}>
                    <RNView style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                      <IconComponent size={14} color={cat.color} />
                      <RNText style={[styles.gridCellLabel, { color: cat.color }]} numberOfLines={1}>
                        {language === 'ar' ? cat.labelAr : cat.labelEn}
                      </RNText>
                    </RNView>
                    <RNText style={[styles.gridCellAmount, { color: '#0F172A' }]}>
                      {amount.toLocaleString()} {currencySymbol}
                    </RNText>
                  </RNView>
                );
              })}
            </RNView>
          </Card>

          {/* List Section Heading */}
          <RNView style={[styles.sectionHeader, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
            <RNText style={styles.sectionTitle}>
              {language === 'ar' ? 'سجل المصاريف والتسويات' : 'Expenses & Settlements Log'}
            </RNText>
            <RNText style={styles.sectionCount}>
              ({filteredExpenses.length}) {language === 'ar' ? 'بند' : 'entries'}
            </RNText>
          </RNView>

          {/* List Content */}
          {filteredExpenses.length === 0 ? (
            <RNView style={styles.emptyContainer}>
              <AlertCircle size={40} color="#94A3B8" />
              <RNText style={styles.emptyText}>
                {language === 'ar' ? 'لا يوجد مصاريف مسجلة في هذه الفترة الزمنية.' : 'No expenses recorded in this period.'}
              </RNText>
            </RNView>
          ) : (
            filteredExpenses.map((item) => {
              const CatIcon = getCatIcon(item.category);
              const isAssistant = item.category === 'assistant_payment';
              const assistantName = isAssistant ? (assistants.find((a: any) => a.id === item.assistantId)?.name || 'طبيب مساعد') : '';
              
              return (
                <Card key={item.id} style={styles.expenseItem}>
                  <RNView style={[styles.expenseRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
                    
                    {/* Left/Right Category Icon indicator */}
                    <RNView style={[styles.iconBox, { backgroundColor: getCatBg(item.category) }]}>
                      <CatIcon size={20} color={getCatColor(item.category)} />
                    </RNView>

                    {/* Middle: Details */}
                    <RNView style={[styles.expenseDetails, { alignItems: isRTL ? 'flex-end' : 'flex-start' }]}>
                      <RNText style={styles.expenseCategoryText}>
                        {getCatLabel(item.category)}
                        {isAssistant && (
                          <RNText style={styles.assistantBadge}>
                            {` (${assistantName})`}
                          </RNText>
                        )}
                      </RNText>
                      <RNText style={styles.expenseDate}>
                        {new Date(item.date).toLocaleDateString(language === 'ar' ? 'ar-SY' : 'en-US')}
                      </RNText>
                      {item.note ? (
                        <RNText style={styles.expenseNote} numberOfLines={2}>
                          {item.note}
                        </RNText>
                      ) : null}
                    </RNView>

                    {/* Right/Left: Amount and Action */}
                    <RNView style={{ alignItems: isRTL ? 'flex-start' : 'flex-end', justifyContent: 'center', gap: 10 }}>
                      <RNText style={styles.expenseAmountText}>
                        {Number(item.amount).toLocaleString()} {currencySymbol}
                      </RNText>
                      
                      <RNTouchableOpacity 
                        onPress={() => handleDeleteExpense(item.id, Number(item.amount), item.category)}
                        style={styles.deleteBtn}
                      >
                        <Trash2 size={16} color="#EF4444" />
                      </RNTouchableOpacity>
                    </RNView>

                  </RNView>
                </Card>
              );
            })
          )}
          <RNView style={{ height: 100 }} />
        </RNScrollView>

        {/* Modal: Add Expense */}
        <RNModal
          visible={showAddModal}
          animationType="slide"
          transparent={true}
          onRequestClose={() => setShowAddModal(false)}
        >
          <RNView style={styles.modalOverlay}>
            <RNView style={styles.modalContent}>
              
              {/* Modal Header */}
              <RNView style={[styles.modalHeader, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
                <RNText style={styles.modalTitle}>
                  {language === 'ar' ? 'تسجيل مصروف عيادة جديد' : 'Record New Clinic Expense'}
                </RNText>
                <RNTouchableOpacity onPress={() => setShowAddModal(false)} style={styles.closeBtn}>
                  <X size={24} color="#64748B" />
                </RNTouchableOpacity>
              </RNView>

              <RNScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false}>
                
                {/* Category Picker Selector */}
                <RNView style={{ zIndex: showCategorySelector ? 100 : 1, position: 'relative' }}>
                  <RNText style={[styles.inputLabel, { textAlign: isRTL ? 'right' : 'left' }]}>
                    {language === 'ar' ? 'نوع وباب المصروف:' : 'Expense Category:'}
                  </RNText>
                  <RNTouchableOpacity 
                    onPress={() => {
                      setShowCategorySelector(!showCategorySelector);
                      setShowAssistantSelector(false);
                    }} 
                    style={[styles.selectorButton, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}
                  >
                    <RNView style={{ flexDirection: isRTL ? 'row-reverse' : 'row', alignItems: 'center', gap: 10 }}>
                      {React.createElement(getCatIcon(formCategory), { size: 20, color: getCatColor(formCategory) })}
                      <RNText style={styles.selectorButtonText}>{getCatLabel(formCategory)}</RNText>
                    </RNView>
                    <RNText style={{ color: '#64748B' }}>{showCategorySelector ? '▲' : '▼'}</RNText>
                  </RNTouchableOpacity>

                  {showCategorySelector && (
                    <RNView style={styles.dropdownContainer}>
                      {categories.map((cat, idx) => {
                        const IconComponent = cat.icon;
                        return (
                          <RNTouchableOpacity 
                            key={cat.key}
                            onPress={() => {
                              setFormCategory(cat.key as any);
                              setShowCategorySelector(false);
                              setErrorMsg('');
                            }}
                            style={[
                              styles.dropdownItem, 
                              { flexDirection: isRTL ? 'row-reverse' : 'row' },
                              idx === categories.length - 1 && { borderBottomWidth: 0 }
                            ]}
                          >
                            <IconComponent size={18} color={cat.color} />
                            <RNText style={styles.dropdownItemText}>{language === 'ar' ? cat.labelAr : cat.labelEn}</RNText>
                            {formCategory === cat.key && <Check size={16} color="#4F46E5" />}
                          </RNTouchableOpacity>
                        );
                      })}
                    </RNView>
                  )}
                </RNView>

                {/* IF Assistant Payment, show Assistant selector */}
                {formCategory === 'assistant_payment' && (
                  <RNView style={{ zIndex: showAssistantSelector ? 90 : 1, position: 'relative', marginTop: 12 }}>
                    <RNText style={[styles.inputLabel, { textAlign: isRTL ? 'right' : 'left' }]}>
                      {language === 'ar' ? 'اختر الطبيب المساعد المستلم الدفعة:' : 'Select Recipient Assistant Doctor:'}
                    </RNText>
                    <RNTouchableOpacity 
                      onPress={() => {
                        setShowAssistantSelector(!showAssistantSelector);
                        setShowCategorySelector(false);
                      }} 
                      style={[styles.selectorButton, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}
                    >
                      <RNText style={styles.selectorButtonText}>
                        {selectedAssistantId 
                          ? (assistants.find((a: any) => a.id === selectedAssistantId)?.name || '')
                          : (language === 'ar' ? 'اختر الطبيب المساعد...' : 'Choose doctor...')}
                      </RNText>
                      <RNText style={{ color: '#64748B' }}>{showAssistantSelector ? '▲' : '▼'}</RNText>
                    </RNTouchableOpacity>

                    {showAssistantSelector && (
                      <RNView style={styles.dropdownContainer}>
                        {assistantBalances.length === 0 ? (
                          <RNView style={{ padding: 12 }}>
                            <RNText style={{ fontSize: 13, color: '#64748B', textAlign: 'center' }}>
                              {language === 'ar' ? 'لا يوجد أطباء مساعدين مضافين للعيادة.' : 'No assistant doctors added yet.'}
                            </RNText>
                          </RNView>
                        ) : (
                          assistantBalances.map((ast, idx) => (
                            <RNTouchableOpacity 
                              key={ast.id}
                              onPress={() => {
                                setSelectedAssistantId(ast.id);
                                setShowAssistantSelector(false);
                                setErrorMsg('');
                              }}
                              style={[
                                styles.dropdownItem, 
                                { flexDirection: isRTL ? 'row-reverse' : 'row' },
                                idx === assistantBalances.length - 1 && { borderBottomWidth: 0 }
                              ]}
                            >
                              <RNView style={{ flex: 1, alignItems: isRTL ? 'flex-end' : 'flex-start' }}>
                                <RNText style={styles.dropdownItemText}>{ast.name}</RNText>
                                <RNText style={{ fontSize: 11, color: '#047857', fontWeight: 'bold', marginTop: 2 }}>
                                  {language === 'ar' 
                                    ? `الرصيد المتاح للسحب: ${ast.availableBalance.toLocaleString()} ${currencySymbol}`
                                    : `Available to withdraw: ${ast.availableBalance.toLocaleString()} ${currencySymbol}`}
                                </RNText>
                              </RNView>
                              {selectedAssistantId === ast.id && <Check size={16} color="#4F46E5" />}
                            </RNTouchableOpacity>
                          ))
                        )}
                      </RNView>
                    )}

                    {/* Available Limit Banner Display */}
                    {currentSelectedAssistant && (
                      <RNView style={styles.limitBanner}>
                        <RNView style={{ flexDirection: isRTL ? 'row-reverse' : 'row', alignItems: 'center', gap: 6 }}>
                          <AlertCircle size={16} color="#047857" />
                          <RNText style={styles.limitBannerTitle}>
                            {language === 'ar' ? 'رصيد ومستحقات الطبيب المتاح:' : 'Doctor Available Limit:'}
                          </RNText>
                        </RNView>
                        <RNText style={styles.limitBannerAmount}>
                          {currentSelectedAssistant.availableBalance.toLocaleString()} {currencySymbol}
                        </RNText>
                        <RNText style={styles.limitBannerSubtitle}>
                          {language === 'ar' 
                            ? `(إجمالي المستحقات: ${currentSelectedAssistant.totalEarned.toLocaleString()} | إجمالي المسحوبات السابقة: ${currentSelectedAssistant.totalWithdrawn.toLocaleString()})`
                            : `(Total Earned: ${currentSelectedAssistant.totalEarned.toLocaleString()} | Previous payouts: ${currentSelectedAssistant.totalWithdrawn.toLocaleString()})`}
                        </RNText>
                      </RNView>
                    )}
                  </RNView>
                )}

                {/* Amount Input */}
                <RNView style={{ marginTop: 16 }}>
                  <Input
                    label={language === 'ar' ? 'مبلغ وقيمة المصروف:' : 'Expense Amount:'}
                    placeholder={`0.00 ${currencySymbol}`}
                    value={formAmount}
                    onChangeText={(text: string) => {
                      setFormAmount(text);
                      setErrorMsg('');
                    }}
                    keyboardType="numeric"
                    textAlign={isRTL ? 'right' : 'left'}
                  />
                </RNView>

                {/* Note Input */}
                <Input
                  label={language === 'ar' ? 'بيان وملاحظات تفصيلية:' : 'Details & Notes:'}
                  placeholder={language === 'ar' ? 'اكتب تفاصيل الفاتورة أو الجهة المستلمة للمال...' : 'Enter details or receiver...'}
                  value={formNote}
                  onChangeText={(text: string) => setFormNote(text)}
                  multiline={true}
                  numberOfLines={3}
                  textAlign={isRTL ? 'right' : 'left'}
                />

                {/* Expense Date Picker */}
                <RNText style={[styles.inputLabel, { textAlign: isRTL ? 'right' : 'left' }]}>
                  {language === 'ar' ? 'تاريخ المصروف:' : 'Expense Date:'}
                </RNText>
                <RNTouchableOpacity 
                  onPress={() => setShowFormDatePicker(true)} 
                  style={[styles.selectorButton, { flexDirection: isRTL ? 'row-reverse' : 'row', marginBottom: 20 }]}
                >
                  <Calendar size={18} color="#64748B" />
                  <RNText style={styles.selectorButtonText}>
                    {formDate.toLocaleDateString(language === 'ar' ? 'ar-SY' : 'en-US')}
                  </RNText>
                  <RNText style={{ color: '#64748B' }}></RNText>
                </RNTouchableOpacity>

                {showFormDatePicker && (
                  <DateTimePicker 
                    value={formDate} 
                    mode="date" 
                    display="spinner" 
                    onChange={(e, d) => { 
                      setShowFormDatePicker(RNPlatform.OS === 'ios'); 
                      if(d) {
                        setFormDate(d);
                      }
                    }} 
                  />
                )}

                {/* Error Box */}
                {errorMsg ? (
                  <RNView style={styles.errorContainer}>
                    <AlertCircle size={16} color="#E11D48" />
                    <RNText style={styles.errorTextMsg}>{errorMsg}</RNText>
                  </RNView>
                ) : null}

                {/* Submit Action buttons */}
                <Button 
                  title={language === 'ar' ? 'حفظ وتسجيل المصروف' : 'Save Expense'}
                  onPress={handleSaveExpense}
                  variant="primary"
                  style={{ marginTop: 10, height: 50 }}
                />

                <Button 
                  title={language === 'ar' ? 'إلغاء' : 'Cancel'}
                  onPress={() => setShowAddModal(false)}
                  variant="outline"
                  style={{ marginTop: 10, height: 50 }}
                />

                <RNView style={{ height: 40 }} />
              </RNScrollView>

            </RNView>
          </RNView>
        </RNModal>

      </SafeAreaView>
    </RNView>
  );
}

const styles = RNStyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  safeArea: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 16,
    paddingTop: RNPlatform.OS === 'ios' ? 8 : 14,
    paddingBottom: 10,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1.5,
    borderBottomColor: '#F1F5F9',
    height: 64,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.3,
  },
  headerSubtitle: {
    fontSize: 10,
    color: '#64748B',
    marginTop: 2,
    fontWeight: '600',
    letterSpacing: 0.3,
  },
  addBtn: {
    backgroundColor: '#4F46E5',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    shadowColor: '#4F46E5',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 3,
  },
  addBtnText: {
    color: 'white',
    fontSize: 13,
    fontWeight: '800',
  },
  filterCard: {
    marginHorizontal: 16,
    marginTop: 14,
    padding: 12,
    backgroundColor: 'white',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 16,
  },
  filterHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 10,
  },
  filterTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: '#334155',
    flex: 1,
  },
  dateField: {
    flex: 1,
    padding: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#F8FAFC',
    alignItems: 'center',
  },
  dateLabel: {
    fontSize: 10,
    color: '#64748B',
    fontWeight: '700',
    marginBottom: 2,
  },
  dateValue: {
    fontSize: 12,
    fontWeight: '900',
    color: '#1E293B',
  },
  scrollView: {
    flex: 1,
    paddingHorizontal: 16,
  },
  statsCard: {
    marginTop: 14,
    padding: 18,
    backgroundColor: '#4F46E5',
    borderWidth: 0,
    borderRadius: 24,
    shadowColor: '#4F46E5',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 8,
  },
  statsLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#C7D2FE',
    textAlign: 'center',
  },
  statsAmount: {
    fontSize: 28,
    fontWeight: '900',
    color: 'white',
    textAlign: 'center',
    marginTop: 6,
  },
  gridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 16,
    justifyContent: 'space-between',
  },
  gridCell: {
    width: '48%',
    padding: 10,
    borderRadius: 12,
    minHeight: 56,
  },
  gridCellLabel: {
    fontSize: 10,
    fontWeight: '800',
    flex: 1,
  },
  gridCellAmount: {
    fontSize: 12,
    fontWeight: '900',
    marginTop: 2,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 20,
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0F172A',
  },
  sectionCount: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '700',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
    backgroundColor: 'white',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  emptyText: {
    fontSize: 12,
    color: '#64748B',
    textAlign: 'center',
    marginTop: 10,
    fontWeight: '700',
    paddingHorizontal: 32,
    lineHeight: 18,
  },
  expenseItem: {
    padding: 12,
    marginBottom: 10,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  expenseRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconBox: {
    height: 48,
    width: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  expenseDetails: {
    flex: 1,
    gap: 2,
  },
  expenseCategoryText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0F172A',
  },
  assistantBadge: {
    fontSize: 12,
    color: '#059669',
    fontWeight: 'bold',
  },
  expenseDate: {
    fontSize: 10,
    color: '#94A3B8',
    fontWeight: '700',
  },
  expenseNote: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
    fontWeight: '600',
  },
  expenseAmountText: {
    fontSize: 15,
    fontWeight: '900',
    color: '#1E293B',
  },
  deleteBtn: {
    padding: 6,
    borderRadius: 8,
    backgroundColor: '#FEF2F2',
    alignSelf: 'flex-end',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.4)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: 'white',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    paddingHorizontal: 24,
    paddingTop: 24,
    height: '90%',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '900',
    color: '#0F172A',
  },
  closeBtn: {
    padding: 4,
  },
  inputLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: '#64748B',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 6,
    paddingHorizontal: 2,
  },
  selectorButton: {
    backgroundColor: '#F8FAFC',
    height: 52,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'space-between',
    flexDirection: 'row',
    marginBottom: 12,
  },
  selectorButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
  },
  dropdownContainer: {
    backgroundColor: 'white',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    maxHeight: 280,
    marginTop: 8,
    marginBottom: 12,
    paddingTop: 6,
    paddingBottom: 12,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 2,
    overflow: 'hidden',
  },
  dropdownItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  dropdownItemText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#334155',
  },
  limitBanner: {
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
    borderRadius: 12,
    padding: 12,
    marginTop: 4,
    marginBottom: 12,
  },
  limitBannerTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: '#047857',
  },
  limitBannerAmount: {
    fontSize: 18,
    fontWeight: '900',
    color: '#047857',
    marginTop: 4,
  },
  limitBannerSubtitle: {
    fontSize: 10,
    color: '#065F46',
    marginTop: 2,
    fontWeight: '700',
  },
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FFF1F2',
    borderWidth: 1,
    borderColor: '#FFE4E6',
    borderRadius: 10,
    padding: 10,
    marginBottom: 16,
  },
  errorTextMsg: {
    fontSize: 11,
    fontWeight: '700',
    color: '#E11D48',
    flex: 1,
  },
});
