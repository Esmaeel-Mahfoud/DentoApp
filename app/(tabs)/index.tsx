import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Alert, SafeAreaView, StatusBar, ActivityIndicator, StyleSheet, Modal, RefreshControl, Platform, TextInput, FlatList, BackHandler, Linking } from 'react-native';
import { useAuth, getCurrencySymbol } from '../../context/AuthContext';
import { ShoppingCart, Package, Clock, CheckCircle2, XCircle, Send, Sparkles, MapPin as MapPinIcon, Phone, Users, ClipboardList, Info, MessageSquare, Truck, Check, Calendar, Plus, Trash2, RefreshCw, X, Search, ChevronDown, ChevronUp, MinusCircle, PlusCircle, ChevronRight, ChevronLeft, CheckSquare, Square, Bell } from 'lucide-react-native';
import { collection, query, where, onSnapshot, doc, updateDoc, deleteDoc, orderBy, getDocs, limit } from 'firebase/firestore';
import { db } from '../../services/firebase';
import { handleFirestoreError, OperationType } from '../../services/error_handler';
import { triggerOrderStatusNotification, getLocalizedNotification } from '../../services/NotificationService';
import { Card, Button, Input } from '../../components/UI';
import AsyncStorage from '@react-native-async-storage/async-storage';
import DateTimePicker from '../../components/SafeDateTimePicker';
import { useData } from '../../context/DataContext';
import { useRouter } from 'expo-router';
import { useTranslation } from '../../utils/translations';
import { useIsFocused } from '@react-navigation/native';
import { useTheme } from '../../context/ThemeContext';

const COUNTRIES_LIST = [
  { nameAr: 'سوريا', nameEn: 'Syria', code: '+963', flag: '🇸🇾' },
  { nameAr: 'السعودية', nameEn: 'Saudi Arabia', code: '+966', flag: '🇸🇦' },
  { nameAr: 'الإمارات', nameEn: 'UAE', code: '+971', flag: '🇦🇪' },
  { nameAr: 'مصر', nameEn: 'Egypt', code: '+20', flag: '🇪🇬' },
  { nameAr: 'الأردن', nameEn: 'Jordan', code: '+962', flag: '🇯🇴' },
  { nameAr: 'العراق', nameEn: 'Iraq', code: '+964', flag: '🇮🇶' },
  { nameAr: 'لبنان', nameEn: 'Lebanon', code: '+961', flag: '🇱🇧' },
  { nameAr: 'تركيا', nameEn: 'Turkey', code: '+90', flag: '🇹🇷' },
  { nameAr: 'الكويت', nameEn: 'Kuwait', code: '+965', flag: '🇰🇼' },
  { nameAr: 'قطر', nameEn: 'Qatar', code: '+974', flag: '🇶🇦' },
  { nameAr: 'عمان', nameEn: 'Oman', code: '+968', flag: '🇴🇲' },
  { nameAr: 'البحرين', nameEn: 'Bahrain', code: '+973', flag: '🇧🇭' },
  { nameAr: 'اليمن', nameEn: 'Yemen', code: '+967', flag: '🇾🇪' },
  { nameAr: 'فلسطين', nameEn: 'Palestine', code: '+970', flag: '🇵🇸' },
  { nameAr: 'تونس', nameEn: 'Tunisia', code: '+216', flag: '🇹🇳' },
  { nameAr: 'الجزائر', nameEn: 'Algeria', code: '+213', flag: '🇩🇿' },
  { nameAr: 'المغرب', nameEn: 'Morocco', code: '+212', flag: '🇲🇦' },
  { nameAr: 'ليبيا', nameEn: 'Libya', code: '+218', flag: '🇱🇾' },
  { nameAr: 'السودان', nameEn: 'Sudan', code: '+249', flag: '🇸🇩' },
  { nameAr: 'الولايات المتحدة', nameEn: 'USA', code: '+1', flag: '🇺🇸' },
  { nameAr: 'المملكة المتحدة', nameEn: 'UK', code: '+44', flag: '🇬🇧' },
  { nameAr: 'ألمانيا', nameEn: 'Germany', code: '+49', flag: '🇩🇪' },
  { nameAr: 'فرنسا', nameEn: 'France', code: '+33', flag: '🇫🇷' },
  { nameAr: 'كندا', nameEn: 'Canada', code: '+1', flag: '🇨🇦' },
  { nameAr: 'أستراليا', nameEn: 'Australia', code: '+61', flag: '🇦🇺' },
  { nameAr: 'السويد', nameEn: 'Sweden', code: '+46', flag: '🇸🇪' },
  { nameAr: 'روسيا', nameEn: 'Russia', code: '+7', flag: '🇷🇺' },
  { nameAr: 'الصين', nameEn: 'China', code: '+86', flag: '🇨🇳' },
  { nameAr: 'الهند', nameEn: 'India', code: '+91', flag: '🇮🇳' },
  { nameAr: 'إيطاليا', nameEn: 'Italy', code: '+39', flag: '🇮🇹' },
  { nameAr: 'إسبانيا', nameEn: 'Spain', code: '+34', flag: '🇪🇸' },
  { nameAr: 'هولندا', nameEn: 'Netherlands', code: '+31', flag: '🇳🇱' },
  { nameAr: 'بلجيكا', nameEn: 'Belgium', code: '+32', flag: '🇧🇪' },
  { nameAr: 'سويسرا', nameEn: 'Switzerland', code: '+41', flag: '🇨🇭' },
  { nameAr: 'اليابان', nameEn: 'Japan', code: '+81', flag: '🇯🇵' },
  { nameAr: 'كوريا الجنوبية', nameEn: 'South Korea', code: '+82', flag: '🇰🇷' },
  { nameAr: 'البرازيل', nameEn: 'Brazil', code: '+55', flag: '🇧🇷' },
  { nameAr: 'الأرجنتين', nameEn: 'Argentina', code: '+54', flag: '🇦🇷' },
  { nameAr: 'ماليزيا', nameEn: 'Malaysia', code: '+60', flag: '🇲🇾' },
  { nameAr: 'إندونيسيا', nameEn: 'Indonesia', code: '+62', flag: '🇮🇩' },
  { nameAr: 'أوكرانيا', nameEn: 'Ukraine', code: '+380', flag: '🇺🇦' },
  { nameAr: 'بولندا', nameEn: 'Poland', code: '+48', flag: '🇵🇱' },
  { nameAr: 'رومانيا', nameEn: 'Romania', code: '+40', flag: '🇷🇴' },
  { nameAr: 'اليونان', nameEn: 'Greece', code: '+30', flag: '🇬🇷' },
  { nameAr: 'البرتغال', nameEn: 'Portugal', code: '+351', flag: '🇵🇹' },
  { nameAr: 'النمسا', nameEn: 'Austria', code: '+43', flag: '🇦🇹' },
  { nameAr: 'النرويج', nameEn: 'Norway', code: '+47', flag: '🇳🇴' },
  { nameAr: 'الدنمارك', nameEn: 'Denmark', code: '+45', flag: '🇩🇰' },
  { nameAr: 'فنلندا', nameEn: 'Finland', code: '+358', flag: '🇫🇮' },
  { nameAr: 'أيرلندا', nameEn: 'Ireland', code: '+353', flag: '🇮🇪' },
  { nameAr: 'نيوزيلندا', nameEn: 'New Zealand', code: '+64', flag: '🇳🇿' },
  { nameAr: 'باكستان', nameEn: 'Pakistan', code: '+92', flag: '🇵🇰' },
  { nameAr: 'إران', nameEn: 'Iran', code: '+98', flag: '🇮🇷' },
  { nameAr: 'أفغانستان', nameEn: 'Afghanistan', code: '+93', flag: '🇦🇫' },
  { nameAr: 'أذربيجان', nameEn: 'Azerbaijan', code: '+994', flag: '🇦🇿' },
  { nameAr: 'قبرص', nameEn: 'Cyprus', code: '+357', flag: '🇨🇾' },
  { nameAr: 'جورجيا', nameEn: 'Georgia', code: '+995', flag: '🇬🇪' },
  { nameAr: 'المجر', nameEn: 'Hungary', code: '+36', flag: '🇭🇺' },
  { nameAr: 'كرواتيا', nameEn: 'Croatia', code: '+385', flag: '🇭🇷' },
  { nameAr: 'بلغاريا', nameEn: 'Bulgaria', code: '+359', flag: '🇧🇬' },
  { nameAr: 'صربيا', nameEn: 'Serbia', code: '+381', flag: '🇷🇸' },
  { nameAr: 'سلوفاكيا', nameEn: 'Slovakia', code: '+421', flag: '🇸🇰' },
  { nameAr: 'سلوفينيا', nameEn: 'Slovenia', code: '+386', flag: '🇸🇮' },
  { nameAr: 'جمهورية التشيك', nameEn: 'Czechia', code: '+420', flag: '🇨🇿' }
];

function formatTimeDigits(timeStr: string, language: 'ar' | 'en' | 'tr'): string {
  if (!timeStr) return '';
  
  const parts = timeStr.split(':');
  if (parts.length < 2) return timeStr;
  
  const arabicDigits = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
  const englishDigits = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];
  
  const toEn = (str: string) => str.split('').map(char => {
    const idx = arabicDigits.indexOf(char);
    return idx !== -1 ? englishDigits[idx] : char;
  }).join('');
  
  const hhEn = toEn(parts[0]).trim();
  const mmEn = toEn(parts[1]).trim();
  
  let hours = parseInt(hhEn, 10);
  let minutes = parseInt(mmEn, 10);
  
  if (isNaN(hours) || isNaN(minutes)) return timeStr;
  
  const isPM = hours >= 12;
  const displayHours = hours % 12 === 0 ? 12 : hours % 12;
  const displayMinutes = minutes < 10 ? `0${minutes}` : `${minutes}`;
  
  let periodText = '';
  if (language === 'ar') {
    periodText = isPM ? 'م' : 'ص';
  } else if (language === 'tr') {
    periodText = isPM ? 'ÖS' : 'ÖÖ';
  } else {
    periodText = isPM ? 'PM' : 'AM';
  }
  
  if (language === 'ar') {
    const hAr = displayHours.toString().split('').map(char => arabicDigits[parseInt(char, 10)]).join('');
    const mAr = displayMinutes.split('').map(char => arabicDigits[parseInt(char, 10)]).join('');
    // Use Left-to-Right Mark (\u200E) to prevent RTL reordering of colon between Arabic numbers
    return `\u200E${hAr}:${mAr} ${periodText}`;
  } else {
    return `${displayHours}:${displayMinutes} ${periodText}`;
  }
}

export default function IndexScreen() {
  const { user, profile, localCurrency, language } = useAuth();
  const { t, isRTL, flexRow, flexRowRev, textAlign, textAlignRev, flexStart, flexEnd } = useTranslation(language);
  const { colors, isDark } = useTheme();

  // Dynamically update static styles to support language-appropriate direction and text alignments
  const dir = isRTL ? 'row-reverse' : 'row';
  [
    'header', 'modeToggle', 'searchContainer', 'apptCard', 'apptContent', 
    'dateHeader', 'orderCard', 'orderLocationRow', 'actionBtn', 'orderHeaderRow', 
    'waitingBadge', 'completedBadge', 'modalActions', 'modalHeader', 
    'suggestionItem', 'dateTimeRow', 'consumptionRow', 'consQtyActions'
  ].forEach(styleName => {
    if ((styles as any)[styleName]) {
      (styles as any)[styleName] = {
        ...(styles as any)[styleName],
        flexDirection: dir
      };
    }
  });

  [
    'searchInput', 'orderLocationText', 'orderItemBullet', 
    'rejectReasonText', 'reasonInput', 'modalDescription', 'consName'
  ].forEach(styleName => {
    if ((styles as any)[styleName]) {
      (styles as any)[styleName] = {
        ...(styles as any)[styleName],
        textAlign: isRTL ? 'right' : 'left'
      };
    }
  });

  // Apply dynamic theme colors to the styles object safely
  if ((styles as any).container) (styles as any).container = { ...(styles as any).container, backgroundColor: colors.background };
  if ((styles as any).loadingContainer) (styles as any).loadingContainer = { ...(styles as any).loadingContainer, backgroundColor: colors.background };
  if ((styles as any).appBar) {
    (styles as any).appBar = {
      ...(styles as any).appBar,
      backgroundColor: colors.surface,
      borderBottomColor: colors.border
    };
  }
  if ((styles as any).headerTitle) (styles as any).headerTitle = { ...(styles as any).headerTitle, color: colors.text };
  if ((styles as any).headerSubtitle) (styles as any).headerSubtitle = { ...(styles as any).headerSubtitle, color: colors.textSecondary };
  if ((styles as any).iconContainer) {
    (styles as any).iconContainer = {
      ...(styles as any).iconContainer,
      backgroundColor: colors.inputBackground,
      borderColor: colors.border
    };
  }
  if ((styles as any).modeToggle) (styles as any).modeToggle = { ...(styles as any).modeToggle, backgroundColor: colors.inputBackground };
  if ((styles as any).activeMode) (styles as any).activeMode = { ...(styles as any).activeMode, backgroundColor: colors.surface };
  if ((styles as any).modeText) (styles as any).modeText = { ...(styles as any).modeText, color: colors.textSecondary };
  if ((styles as any).activeModeText) (styles as any).activeModeText = { ...(styles as any).activeModeText, color: colors.primary };
  if ((styles as any).searchContainer) {
    (styles as any).searchContainer = {
      ...(styles as any).searchContainer,
      backgroundColor: colors.surface,
      borderColor: colors.border
    };
  }
  if ((styles as any).searchInput) (styles as any).searchInput = { ...(styles as any).searchInput, color: colors.text };
  if ((styles as any).apptTimeMain) (styles as any).apptTimeMain = { ...(styles as any).apptTimeMain, color: colors.primary };
  if ((styles as any).apptName) (styles as any).apptName = { ...(styles as any).apptName, color: colors.text };
  if ((styles as any).procedureBadge) (styles as any).procedureBadge = { ...(styles as any).procedureBadge, backgroundColor: colors.primaryLight };
  if ((styles as any).procedureText) (styles as any).procedureText = { ...(styles as any).procedureText, color: colors.primary };
  if ((styles as any).dateHeaderText) (styles as any).dateHeaderText = { ...(styles as any).dateHeaderText, color: colors.textSecondary };
  if ((styles as any).dateLine) (styles as any).dateLine = { ...(styles as any).dateLine, backgroundColor: colors.border };
  if ((styles as any).orderUser) (styles as any).orderUser = { ...(styles as any).orderUser, color: colors.text };
  if ((styles as any).orderPrice) (styles as any).orderPrice = { ...(styles as any).orderPrice, color: colors.primary };
  if ((styles as any).orderDate) (styles as any).orderDate = { ...(styles as any).orderDate, color: colors.textSecondary };
  if ((styles as any).orderLocationText) (styles as any).orderLocationText = { ...(styles as any).orderLocationText, color: colors.textSecondary };
  if ((styles as any).orderItemsPreview) (styles as any).orderItemsPreview = { ...(styles as any).orderItemsPreview, borderTopColor: colors.border };
  if ((styles as any).orderItemBullet) (styles as any).orderItemBullet = { ...(styles as any).orderItemBullet, color: colors.text };
  if ((styles as any).waitingBadge) (styles as any).waitingBadge = { ...(styles as any).waitingBadge, backgroundColor: colors.inputBackground };
  if ((styles as any).waitingText) (styles as any).waitingText = { ...(styles as any).waitingText, color: colors.textSecondary };
  if ((styles as any).completedBadge) (styles as any).completedBadge = { ...(styles as any).completedBadge, backgroundColor: isDark ? '#064e3b' : '#ECFDF5' };
  if ((styles as any).completedText) (styles as any).completedText = { ...(styles as any).completedText, color: colors.success };
  if ((styles as any).rejectModal) (styles as any).rejectModal = { ...(styles as any).rejectModal, backgroundColor: colors.surface };
  if ((styles as any).container) (styles as any).container = { ...(styles as any).container, backgroundColor: colors.background };
  if ((styles as any).fab) (styles as any).fab = { ...(styles as any).fab, backgroundColor: colors.primary, borderColor: isDark ? colors.surface : 'white' };
  if ((styles as any).fabContainer) (styles as any).fabContainer = { ...(styles as any).fabContainer, shadowColor: colors.primary };
  if ((styles as any).reasonInput) {
    (styles as any).reasonInput = {
      ...(styles as any).reasonInput,
      backgroundColor: colors.inputBackground,
      borderColor: colors.border,
      color: colors.text
    };
  }
  if ((styles as any).cancelBtn) (styles as any).cancelBtn = { ...(styles as any).cancelBtn, backgroundColor: colors.inputBackground };
  if ((styles as any).cancelBtnText) (styles as any).cancelBtnText = { ...(styles as any).cancelBtnText, color: colors.textSecondary };
  if ((styles as any).emptyText) (styles as any).emptyText = { ...(styles as any).emptyText, color: colors.textSecondary };
  if ((styles as any).modalContent) (styles as any).modalContent = { ...(styles as any).modalContent, backgroundColor: colors.surface };
  if ((styles as any).modalContentLarge) (styles as any).modalContentLarge = { ...(styles as any).modalContentLarge, backgroundColor: colors.surface };
  if ((styles as any).modalTitle) (styles as any).modalTitle = { ...(styles as any).modalTitle, color: colors.text };
  if ((styles as any).modalDescription) (styles as any).modalDescription = { ...(styles as any).modalDescription, color: colors.textSecondary };
  if ((styles as any).suggestionsBox) {
    (styles as any).suggestionsBox = {
      ...(styles as any).suggestionsBox,
      backgroundColor: colors.surface,
      borderColor: colors.border
    };
  }
  if ((styles as any).suggestionItem) (styles as any).suggestionItem = { ...(styles as any).suggestionItem, backgroundColor: colors.inputBackground };
  if ((styles as any).suggestionText) (styles as any).suggestionText = { ...(styles as any).suggestionText, color: colors.text };
  if ((styles as any).consumptionRow) (styles as any).consumptionRow = { ...(styles as any).consumptionRow, borderBottomColor: colors.border };
  if ((styles as any).consName) (styles as any).consName = { ...(styles as any).consName, color: colors.text };
  if ((styles as any).consQtyInput) {
    (styles as any).consQtyInput = {
      ...(styles as any).consQtyInput,
      backgroundColor: colors.inputBackground,
      borderColor: colors.border,
      color: colors.primary
    };
  }
  if ((styles as any).consUnit) (styles as any).consUnit = { ...(styles as any).consUnit, color: colors.textSecondary };

  (styles as any).apptTimeContainer = {
    ...(styles as any).apptTimeContainer,
    borderLeftWidth: isRTL ? 1 : 0,
    borderRightWidth: isRTL ? 0 : 1,
    borderLeftColor: colors.border,
    borderRightColor: colors.border,
    backgroundColor: colors.inputBackground,
  } as any;

  (styles as any).statusLine = {
    ...(styles as any).statusLine,
    right: isRTL ? 0 : undefined,
    left: isRTL ? undefined : 0,
  } as any;

  (styles as any).orderMain = {
    ...(styles as any).orderMain,
    alignItems: isRTL ? 'flex-end' : 'flex-start',
    paddingRight: isRTL ? 12 : 0,
    paddingLeft: isRTL ? 0 : 12,
  } as any;

  (styles as any).apptInfo = {
    ...(styles as any).apptInfo,
    alignItems: isRTL ? 'flex-end' : 'flex-start',
  } as any;

  (styles as any).headerTitleContainer = {
    ...(styles as any).headerTitleContainer,
    alignItems: isRTL ? 'flex-end' : 'flex-start',
  } as any;

  const router = useRouter();
  const isFocused = useIsFocused();

  // Redirect admins and super admins to approvals
  useEffect(() => {
    if (profile && (profile.role === 'super_admin' || profile.role === 'admin')) {
      router.replace('/(tabs)/approvals');
    }
  }, [profile]);
  const { inventory: inventoryItems, updateInventoryQty, accounts, templates, addCase, updateTreatmentPlan, updatePatientWhatsapp, assistants } = useData();
  const [orders, setOrders] = useState<any[]>([]);
  // Warehouse optimization filters and limits
  const [warehouseOrdersLimit, setWarehouseOrdersLimit] = useState(20);
  const [statusFilter, setStatusFilter] = useState<'active' | 'completed' | 'all'>('active');
  const [timeFilter, setTimeFilter] = useState<'week' | 'month' | 'all'>('week');

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [orderSearch, setOrderSearch] = useState('');
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [rejectModalOrder, setRejectModalOrder] = useState<any | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  // Notifications states for warehouse
  const [showNotifications, setShowNotifications] = useState(false);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notificationsLimit, setNotificationsLimit] = useState(10);
  
  // Doctor Appointments state
  const [appointments, setAppointments] = useState<any[]>([]);
  const [selectedApptQuickView, setSelectedApptQuickView] = useState<any | null>(null);
  const [notesText, setNotesText] = useState('');

  useEffect(() => {
    if (selectedApptQuickView) {
      const patientAcc = accounts.find((acc: any) => acc.patientName.trim().toLowerCase() === selectedApptQuickView.patientName.trim().toLowerCase());
      const activeCase = patientAcc?.cases?.find((c: any) => c.status === 'active');
      setNotesText(activeCase?.treatmentPlan?.details || '');
    } else {
      setNotesText('');
    }
  }, [selectedApptQuickView, accounts]);

  const getApptDoctorName = (appt: any) => {
    const patientAcc = accounts?.find((acc: any) => acc.patientName.trim().toLowerCase() === appt.patientName.trim().toLowerCase());
    let name = '';
    if (patientAcc?.assignedDoctorId && patientAcc.assignedDoctorId !== 'main') {
      const assistant = assistants?.find((a: any) => a.id === patientAcc.assignedDoctorId);
      if (assistant) {
        name = assistant.name;
      }
    }
    if (!name) {
      name = profile?.fullName || '';
    }
    
    if (!name) return language === 'ar' ? 'طبيب' : 'Doctor';
    
    // Prefix with 'د.' or 'Dr.' if not already present
    if (language === 'ar') {
      if (!name.startsWith('د.') && !name.startsWith('د ')) {
        return `د. ${name}`;
      }
    } else {
      if (!name.toLowerCase().startsWith('dr.')) {
        return `Dr. ${name}`;
      }
    }
    return name;
  };

  const [showAddModal, setShowAddModal] = useState(false);
  const [scheduleMode, setScheduleMode] = useState<'active' | 'archived'>('active');
  const [newAppt, setNewAppt] = useState({ patientName: '', procedure: '', templateId: '', isExistingCase: false });
  const [apptDate, setApptDate] = useState(new Date());
  const [apptTime, setApptTime] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);

  // Autocomplete
  const [suggestedPatients, setSuggestedPatients] = useState<any[]>([]);
  const [suggestedProcedures, setSuggestedProcedures] = useState<any[]>([]);
  const [focusedInput, setFocusedInput] = useState<'patient' | 'procedure' | null>(null);
  const [selectedPatientAcc, setSelectedPatientAcc] = useState<any>(null);
  const [apptWhatsapp, setApptWhatsapp] = useState('');
  const [phoneBody, setPhoneBody] = useState('');
  const [selectedCountry, setSelectedCountry] = useState(COUNTRIES_LIST[0]);
  const [countryCodeInput, setCountryCodeInput] = useState('+963');
  const [showSuggestions, setShowSuggestions] = useState(false);

  const isExistingPatient = useMemo(() => {
    return !!selectedPatientAcc || accounts.some(acc => acc.patientName.trim().toLowerCase() === newAppt.patientName.trim().toLowerCase());
  }, [selectedPatientAcc, accounts, newAppt.patientName]);

  // Sync phoneBody & countryCodeInput with apptWhatsapp for new patients only
  useEffect(() => {
    if (!isExistingPatient) {
      let cleaned = phoneBody.replace(/[^0-9]/g, '');
      if (cleaned.startsWith('0')) {
        cleaned = cleaned.substring(1);
      }
      const codeClean = countryCodeInput.startsWith('+') ? countryCodeInput.trim() : `+${countryCodeInput.trim()}`;
      setApptWhatsapp(cleaned ? (codeClean + cleaned) : '');
    }
  }, [phoneBody, countryCodeInput, isExistingPatient]);

  useEffect(() => {
    if (showAddModal) {
      setPhoneBody('');
      setSelectedCountry(COUNTRIES_LIST[0]);
      setCountryCodeInput('+963');
      setShowSuggestions(false);
    }
  }, [showAddModal]);
  const [showBulkAssistantModal, setShowBulkAssistantModal] = useState(false);
  const [messagedIds, setMessagedIds] = useState<string[]>([]);
  
  const procedureInputRef = React.useRef<any>(null);

  // Consumption Modal
  const [showFinishedModal, setShowFinishedModal] = useState(false);
  const [activeAppt, setActiveAppt] = useState<any>(null);
  const [consumptionList, setConsumptionList] = useState<any[]>([]);

  // Selection
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Back Button Handling
  useEffect(() => {
    const backAction = () => {
      if (!isFocused) return false;

      if (selectedIds.length > 0) {
        setSelectedIds([]);
        return true;
      }
      if (showAddModal) {
        setShowAddModal(false);
        setApptWhatsapp('');
        return true;
      }
      if (showBulkAssistantModal) {
        setShowBulkAssistantModal(false);
        return true;
      }
      if (showFinishedModal) {
        setShowFinishedModal(false);
        return true;
      }
      if (Platform.OS !== 'web') {
        BackHandler.exitApp();
        return true;
      }
      return false;
    };
    const backHandler = BackHandler.addEventListener('hardwareBackPress', backAction);
    return () => backHandler.remove();
  }, [showAddModal, showBulkAssistantModal, showFinishedModal, selectedIds, isFocused]);

  const sendWhatsappReminder = async (appt: any) => {
    const rawPhone = appt.whatsapp || accounts.find(a => a.patientName === appt.patientName)?.patientWhatsapp || '';
    if (!rawPhone) {
      Alert.alert(
        language === 'ar' ? 'رقم الهاتف مفقود' : 'Phone Number Missing',
        language === 'ar' ? 'لا يوجد رقم هاتف واتساب مسجل لهذا المريض.' : 'No WhatsApp number registered for this patient.'
      );
      return;
    }

    let cleanedPhone = rawPhone.replace(/[^0-9]/g, ''); // Keep numbers only to form correct international pattern
    // Strip leading zeroes if they exist but don't look like country codes
    if (cleanedPhone.startsWith('00')) {
      cleanedPhone = cleanedPhone.substring(2);
    }
    
    const timeStr = formatTimeDigits(appt.time, language);
    const textMsg = language === 'ar' 
      ? `مرحباً ${appt.patientName}، نود تذكيرك بموعدك لعيادة الأسنان بخصوص (${appt.procedure}) والمقرر في تاريخ ${appt.date} الساعة ${timeStr}. يسعدنا حضورك في الموعد.`
      : `Dear ${appt.patientName}, this is a reminder for your dental appointment for (${appt.procedure}) scheduled on ${appt.date} at ${timeStr}. We look forward to seeing you.`;

    const encodedText = encodeURIComponent(textMsg);
    // Universal wa.me link
    const url = `https://wa.me/${cleanedPhone}?text=${encodedText}`;
    
    try {
      await Linking.openURL(url);
    } catch (err) {
      // Direct deep link fallback
      try {
        await Linking.openURL(`whatsapp://send?phone=${cleanedPhone}&text=${encodedText}`);
      } catch (fallbackErr) {
        Alert.alert(
          language === 'ar' ? 'خطأ في فتح واتساب' : 'WhatsApp Error',
          language === 'ar' ? 'يرجى التأكد من أن تطبيق واتساب مثبت على جهازك.' : 'Please make sure WhatsApp is installed on your device.'
        );
        return;
      }
    }

    // Mark as reminded and save locally
    try {
      const updated = appointments.map(a => a.id === appt.id ? { ...a, reminded: true } : a);
      setAppointments(updated);
      await AsyncStorage.setItem(`appts_v4_${profile?.uid}`, JSON.stringify(updated));
    } catch (e) {
      console.error('[sendWhatsappReminder] Error setting reminded status:', e);
    }
  };

  const handleBulkWhatsappAssistant = () => {
    if (bulkApptCandidates.length === 0) {
      Alert.alert(
        language === 'ar' ? 'لا توجد مواعيد' : 'No Appointments',
        language === 'ar' ? 'لا توجد مواعيد نشطة مجدولة لليوم أو الغد.' : 'There are no active appointments scheduled for today or tomorrow.'
      );
      return;
    }
    setShowBulkAssistantModal(true);
  };

  const getPatientWhatsapp = (appt: any) => {
    if (appt.whatsapp) return appt.whatsapp;
    const match = accounts.find(a => a.patientName === appt.patientName);
    return match?.patientWhatsapp || '';
  };

  const bulkApptCandidates = useMemo(() => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const tomorrowStr = tomorrow.toISOString().split('T')[0];

    return appointments.filter(a => 
      a.status === 'active' && 
      a.date === tomorrowStr
    );
  }, [appointments]);

  const loadLocalAppts = useCallback(async () => {
    if (!profile || profile.role !== 'doctor') return;
    try {
      const stored = await AsyncStorage.getItem(`appts_v4_${profile.uid}`);
      if (stored) setAppointments(JSON.parse(stored));
      else setAppointments([]);
    } catch (e) { console.error(e); }
  }, [profile]);

  const loadWarehouseOrders = useCallback(async () => {
    if (!user || !profile || profile.role !== 'warehouse') return;
    try {
      const q = query(collection(db, 'orders'), where('warehouseId', '==', profile.uid), orderBy('createdAt', 'desc'), limit(warehouseOrdersLimit));
      const snapshot = await getDocs(q);
      setOrders(snapshot.docs.map(d => ({ id: d.id, ...(d.data() as any) })));
    } catch (e) { console.error(e); }
  }, [user, profile, warehouseOrdersLimit]);

  const loadData = useCallback(async () => {
    setLoading(true);
    await Promise.all([loadLocalAppts(), loadWarehouseOrders()]);
    setLoading(false);
    setRefreshing(false);
  }, [loadLocalAppts, loadWarehouseOrders]);

  useEffect(() => {
    if (!user || !profile) return;
    loadData();
    
    if (profile?.role === 'warehouse') {
      const qOrders = query(collection(db, 'orders'), where('warehouseId', '==', profile.uid), orderBy('createdAt', 'desc'), limit(warehouseOrdersLimit));
      const unsubscribeOrders = onSnapshot(qOrders, (s) => {
        setOrders(s.docs.map(d => ({ id: d.id, ...(d.data() as any) })));
      }, (err) => {
        try {
          handleFirestoreError(err, OperationType.GET, 'orders');
        } catch (e) {
          console.error('[Dashboard] Warehouse orders check permission error:', e);
        }
      });

      const qNotifs = query(collection(db, 'notifications'), where('userId', '==', profile.uid), limit(notificationsLimit));
      const unsubscribeNotifs = onSnapshot(qNotifs, (snapshot) => {
        const notifsList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        // Sort notifications - newest first
        notifsList.sort((a: any, b: any) => (b.createdAt || 0) - (a.createdAt || 0));
        setNotifications(notifsList);
        const unread = notifsList.filter((n: any) => !n.isRead).length;
        setUnreadCount(unread);
      }, (err) => {
        try {
          handleFirestoreError(err, OperationType.GET, 'notifications');
        } catch (e) {
          console.error('[Dashboard] Warehouse notifications check permission error:', e);
        }
      });

      return () => {
        unsubscribeOrders();
        unsubscribeNotifs();
      };
    }
  }, [user, profile, loadData, warehouseOrdersLimit, notificationsLimit]);

  const handleNotificationPress = async (notif: any) => {
    try {
      if (!notif.isRead) {
        await updateDoc(doc(db, 'notifications', notif.id), { isRead: true });
      }
      if (notif.orderId) {
        setShowNotifications(false);
        setOrderSearch(notif.orderId);
      }
    } catch (e) {
      console.error('[Dashboard] Error pressing notification:', e);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      const unreadNotifs = notifications.filter(n => !n.isRead);
      await Promise.all(unreadNotifs.map(n => 
        updateDoc(doc(db, 'notifications', n.id), { isRead: true })
      ));
    } catch (e) {
      console.error('[Dashboard] Error marking all notifications read:', e);
    }
  };

  const handleScroll = (event: any) => {
    const { layoutMeasurement, contentOffset, contentSize } = event.nativeEvent;
    const isCloseToBottom = layoutMeasurement.height + contentOffset.y >= contentSize.height - 150;
    if (isCloseToBottom) {
      if (showNotifications && notifications.length >= notificationsLimit) {
        setNotificationsLimit(prev => prev + 10);
      } else if (!showNotifications && profile?.role === 'warehouse' && orders.length >= warehouseOrdersLimit) {
        setWarehouseOrdersLimit(prev => prev + 10);
      }
    }
  };

  const handlePatientInput = (text: string) => {
    setNewAppt({ ...newAppt, patientName: text });
    setSuggestedProcedures([]); 
    setSelectedPatientAcc(null); // Reset selection
    setApptWhatsapp(''); // Clear WhatsApp form during typing
    if (text.length > 0) {
      const filtered = accounts.filter(acc => acc.patientName.toLowerCase().includes(text.toLowerCase()));
      setSuggestedPatients(filtered.slice(0, 5));
    } else {
      setSuggestedPatients([]);
    }
  };

  const handleProcedureInput = (text: string) => {
    setNewAppt({ ...newAppt, procedure: text, templateId: '', isExistingCase: false });
    if (text.length > 0) {
      // 1. First suggest from selected patient's active cases if any
      let localSuggestions: any[] = [];
      if (selectedPatientAcc && selectedPatientAcc.cases) {
        const patientCases = selectedPatientAcc.cases
          .filter((c: any) => c.title.toLowerCase().includes(text.toLowerCase()))
          .map((c: any) => ({ name: c.title, id: `case_${c.id}`, isExistingCase: true }));
        localSuggestions = [...patientCases];
      }

      // 2. Then suggest from global templates
      const globalTemplates = templates
        .filter(t => t.name.toLowerCase().includes(text.toLowerCase()))
        .map(t => ({ ...t, isTemplate: true }));
      
      setSuggestedProcedures([...localSuggestions, ...globalTemplates].slice(0, 5));
    } else {
      setSuggestedProcedures([]);
    }
  };

  const handleAddAppt = async () => {
    if (!newAppt.patientName || !newAppt.procedure) {
       Alert.alert(t('تنبيه'), t('يرجى إدخال اسم المريض ونوع الإجراء'));
       return;
    }

    // 1. Validate date: Must NOT be prior to today\'s date
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const selectedDate = new Date(apptDate);
    selectedDate.setHours(0, 0, 0, 0);

    if (selectedDate < today) {
       Alert.alert(
         language === 'ar' ? 'تاريخ غير صالح' : 'Invalid Date',
         language === 'ar' 
           ? 'لا يمكن حجز موعد في تاريخ سابق لليوم!' 
           : 'Cannot schedule an appointment before today!'
       );
       return;
    }

    // 2. Validate time: Must NOT conflict (minimum 10-minute gap between active appointments on the same day)
    const selectedDateStr = apptDate.toISOString().split('T')[0];
    const selectedTimeStr = apptTime.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });

    const timeToMinutes = (tStr: string) => {
      const [h, m] = tStr.split(':').map(Number);
      return h * 60 + m;
    };

    const selectedMin = timeToMinutes(selectedTimeStr);
    const sameDateActiveAppts = appointments.filter(a => a.date === selectedDateStr && a.status === 'active');

    for (const otherAppt of sameDateActiveAppts) {
      const otherMin = timeToMinutes(otherAppt.time);
      const diff = Math.abs(selectedMin - otherMin);
      if (diff < 10) {
        Alert.alert(
          language === 'ar' ? 'تعارض في المواعيد' : 'Time Conflict',
          language === 'ar'
            ? `هناك موعد آخر قريب جداً (المريض "${otherAppt.patientName}" في الساعة ${otherAppt.time}). يجب أن يكون الفارق بين أي موعدين 10 دقائق على الأقل.`
            : `Another appointment is scheduled very close to this time (Patient "${otherAppt.patientName}" at ${otherAppt.time}). There must be at least a 10-minute gap.`
        );
        return;
      }
    }

    // Auto-create/Update archive
    // Find template base price if available
    let basePrice = 0;
    let finalTemplateId = newAppt.templateId;
    if (finalTemplateId) {
      const tmpl = templates.find(t => t.id === finalTemplateId);
      if (tmpl && tmpl.basePrice) basePrice = tmpl.basePrice;
    } else {
      const tmpl = templates.find(t => t.name.trim().toLowerCase() === newAppt.procedure.trim().toLowerCase());
      if (tmpl) {
        finalTemplateId = tmpl.id;
        if (tmpl.basePrice) basePrice = tmpl.basePrice;
      }
    }
    
    try {
      if (!newAppt.isExistingCase) {
        await addCase(newAppt.patientName, newAppt.procedure, basePrice, apptWhatsapp);
      } else if (apptWhatsapp) {
        // If it is an existing case, but they entered/updated the WhatsApp number, save it!
        const match = accounts.find(a => a.patientName === newAppt.patientName);
        if (match) {
          await updatePatientWhatsapp(match.id, apptWhatsapp);
        }
      }
    } catch (e) {
      console.error('Failed to update archive:', e);
    }

    const updated = [...appointments, { 
      id: Date.now().toString(), 
      ...newAppt, 
      templateId: finalTemplateId,
      price: basePrice,
      date: apptDate.toISOString().split('T')[0], // Use ISO for sorting
      time: apptTime.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false }),
      status: 'active', 
      whatsapp: apptWhatsapp.trim(),
      createdAt: Date.now() 
    }];
    setAppointments(updated);
    await AsyncStorage.setItem(`appts_v4_${profile?.uid}`, JSON.stringify(updated));
    setShowAddModal(false);
    setApptWhatsapp('');
    setNewAppt({ patientName: '', procedure: '', templateId: '', isExistingCase: false });
  };

  const setApptStatus = async (id: string, status: 'active' | 'archived' | 'deleted') => {
    let updated;
    if (status === 'deleted') {
      updated = appointments.filter(a => a.id !== id);
    } else {
      updated = appointments.map(a => a.id === id ? { ...a, status } : a);
    }
    setAppointments(updated);
    await AsyncStorage.setItem(`appts_v4_${profile?.uid}`, JSON.stringify(updated));
  };

  const handleFinishAppt = (appt: any) => {
    Alert.alert(
      language === 'ar' ? 'إتمام الموعد' : 'Complete Appointment',
      language === 'ar' ? 'هل أنت متأكد من رغبتك في إتمام هذا الموعد وأرشفته؟' : 'Are you sure you want to complete and archive this appointment?',
      [
        { text: language === 'ar' ? 'إلغاء' : 'Cancel', style: 'cancel' },
        { 
          text: language === 'ar' ? 'تأكيد' : 'Confirm', 
          onPress: async () => {
            setActionLoading(appt.id);
            try {
              await setApptStatus(appt.id, 'archived');

              // Increment active case completedSessions by 1
              const patientAcc = accounts?.find((acc: any) => acc.patientName.trim().toLowerCase() === appt.patientName.trim().toLowerCase());
              const activeCase = patientAcc?.cases?.find((c: any) => c.status === 'active') || (patientAcc?.cases && patientAcc.cases.length > 0 ? patientAcc.cases[0] : undefined);
              if (patientAcc && activeCase) {
                const currentCompleted = activeCase.treatmentPlan?.completedSessions || 0;
                const updatedPlan = {
                  ...activeCase.treatmentPlan,
                  completedSessions: currentCompleted + 1
                };
                await updateTreatmentPlan(patientAcc.id, activeCase.id, updatedPlan);
              }

              Alert.alert(language === 'ar' ? 'نجاح' : 'Success', language === 'ar' ? 'تم إتمام الموعد وأرشفته بنجاح' : 'Appointment completed and archived successfully');
            } catch (e) {
              Alert.alert(language === 'ar' ? 'خطأ' : 'Error', language === 'ar' ? 'فشل في تحديث البيانات' : 'Failed to update data');
            } finally {
              setActionLoading(null);
            }
          }
        }
      ]
    );
  };

  const toggleSelection = (id: string) => {
    setSelectedIds(prev => 
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  const bulkDelete = () => {
    Alert.alert(
      t('حذف بالجملة'),
      `${t('هل أنت متأكد من حذف')} ${selectedIds.length} ${t('مواعيد مختارة؟')}`,
      [
        { text: t('إلغاء'), style: 'cancel' },
        { 
          text: t('حذف الكل'), 
          style: 'destructive',
          onPress: async () => {
             const updated = appointments.filter(a => !selectedIds.includes(a.id));
             setAppointments(updated);
             await AsyncStorage.setItem(`appts_v4_${profile?.uid}`, JSON.stringify(updated));
             setSelectedIds([]);
             Alert.alert(t('تم الحذف'), t('تم حذف المواعيد المحددة بنجاح'));
          }
        }
      ]
    );
  };

  const updateOrderStatus = async (orderId: string, status: string, reason?: string) => {
    setActionLoading(orderId);
    try {
      const updateData: any = { status, updatedAt: Date.now() };
      if (reason) updateData.rejectReason = reason;
      
      await updateDoc(doc(db, 'orders', orderId), { ...updateData });
      
      // Trigger status notification
      try {
        await triggerOrderStatusNotification(orderId, status, reason);
      } catch (notifErr) {
        console.error('[Notification] Failed to send status update notification:', notifErr);
      }

      if (status === 'rejected') {
        setRejectModalOrder(null);
        setRejectReason('');
      }
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, `orders/${orderId}`);
    } finally {
      setActionLoading(null);
    }
  };

  const groupedAppts = useMemo(() => {
    const sorted = [...appointments]
      .filter(a => a.status === scheduleMode)
      .sort((a, b) => {
        if (scheduleMode === 'archived') {
          if (a.date !== b.date) return b.date.localeCompare(a.date);
          return b.time.localeCompare(a.time);
        } else {
          if (a.date !== b.date) return a.date.localeCompare(b.date);
          return a.time.localeCompare(b.time);
        }
      });

    const groups: { [key: string]: any[] } = {};
    sorted.forEach(appt => {
      const displayDate = new Date(appt.date).toLocaleDateString(language === 'ar' ? 'ar-SY-u-nu-latn' : 'en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
      if (!groups[displayDate]) groups[displayDate] = [];
      groups[displayDate].push(appt);
    });
    return groups;
  }, [appointments, scheduleMode]);

  const filteredOrders = useMemo(() => {
    let list = [...orders];

    if (orderSearch) {
      list = list.filter(o => 
        o.doctorName?.toLowerCase().includes(orderSearch.toLowerCase()) ||
        o.id.toLowerCase().includes(orderSearch.toLowerCase())
      );
    }

    // Status Filter
    if (statusFilter === 'active') {
      list = list.filter(o => ['pending', 'confirmed', 'on_the_way'].includes(o.status));
    } else if (statusFilter === 'completed') {
      list = list.filter(o => ['delivered', 'rejected'].includes(o.status));
    }

    // Time Filter
    const now = Date.now();
    if (timeFilter === 'week') {
      const oneWeekAgo = now - 7 * 24 * 60 * 60 * 1000;
      list = list.filter(o => (o.createdAt || 0) >= oneWeekAgo);
    } else if (timeFilter === 'month') {
      const oneMonthAgo = now - 30 * 24 * 60 * 60 * 1000;
      list = list.filter(o => (o.createdAt || 0) >= oneMonthAgo);
    }

    return list;
  }, [orders, orderSearch, statusFilter, timeFilter]);


  return (
    <View style={styles.container}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} backgroundColor={colors.background} />
      <SafeAreaView style={styles.appBar}>
        {selectedIds.length > 0 ? (
          <View style={[styles.header, { backgroundColor: colors.primaryLight, flexDirection: isRTL ? 'row' : 'row-reverse' }]}>
            <TouchableOpacity onPress={() => setSelectedIds([])} style={[styles.iconContainer, { marginLeft: isRTL ? 0 : 16, marginRight: isRTL ? 16 : 0, backgroundColor: colors.inputBackground, borderColor: colors.border }]}>
              <X size={20} color={colors.primary} />
            </TouchableOpacity>
            <View style={styles.flex1} />
            <TouchableOpacity onPress={bulkDelete} style={[styles.iconContainer, { backgroundColor: isDark ? '#450a0a' : '#FFF1F2', borderColor: isDark ? '#f87171' : '#FCA5A5' }]}>
              <Trash2 size={20} color={colors.error} />
            </TouchableOpacity>
            <View style={[styles.headerTitleContainer, { alignItems: isRTL ? 'flex-end' : 'flex-start' }]}>
              <Text style={styles.headerTitle}>{selectedIds.length} {t('مختار')}</Text>
            </View>
          </View>
        ) : (
          <View style={[styles.header, { flexDirection: isRTL ? 'row' : 'row-reverse' }]}>
            {profile?.role === 'warehouse' ? (
              showNotifications ? (
                <TouchableOpacity 
                  style={[styles.iconContainer, { marginLeft: isRTL ? 0 : 16, marginRight: isRTL ? 16 : 0 }]} 
                  onPress={() => setShowNotifications(false)}
                >
                  {isRTL ? <ChevronRight size={20} color="#4F46E5" /> : <ChevronLeft size={20} color="#4F46E5" />}
                </TouchableOpacity>
              ) : (
                <TouchableOpacity 
                  style={[styles.iconContainer, { marginLeft: isRTL ? 0 : 16, marginRight: isRTL ? 16 : 0, position: 'relative' }]} 
                  onPress={() => setShowNotifications(true)}
                >
                  <Bell size={20} color="#4F46E5" />
                  {unreadCount > 0 && (
                    <View style={{
                      position: 'absolute',
                      top: -1,
                      right: -1,
                      backgroundColor: '#EF4444',
                      borderRadius: 8,
                      minWidth: 15,
                      height: 15,
                      alignItems: 'center',
                      justifyContent: 'center',
                      paddingHorizontal: 2,
                      borderWidth: 1,
                      borderColor: 'white'
                    }}>
                      <Text style={{ color: 'white', fontSize: 8, fontWeight: '700' }}>{unreadCount}</Text>
                    </View>
                  )}
                </TouchableOpacity>
              )
            ) : null}
            <View style={styles.flex1} />
            <View style={[styles.headerTitleContainer, { alignItems: isRTL ? 'flex-end' : 'flex-start' }]}>
              <Text style={styles.headerTitle}>
                {profile?.role === 'warehouse' 
                  ? (showNotifications ? t('الاشعارات') : t('الطلبيات')) 
                  : t('المواعيد')}
              </Text>
              <Text style={styles.headerSubtitle}>
                {profile?.role === 'warehouse' 
                  ? (showNotifications ? t('تنبيهات الطلبات') : t('warehouseLogistics')) 
                  : t('patientSchedule')}
              </Text>
            </View>
          </View>
        )}
      </SafeAreaView>

      <ScrollView 
        style={styles.flex1} 
        showsVerticalScrollIndicator={false} 
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={loadData} colors={['#4F46E5']} />}
        onScroll={handleScroll}
        scrollEventThrottle={400}
      >
        <View style={styles.content}>
          {profile?.role === 'warehouse' && profile?.isApproved !== true && (
             <Card style={{ backgroundColor: '#FFF1F2', borderColor: '#FECACA', marginBottom: 20, padding: 16 }}>
                <View style={{ flexDirection: flexRow, alignItems: 'center', gap: 12 }}>
                   <Info size={24} color="#EF4444" />
                   <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 14, fontWeight: '900', color: '#B91C1C', textAlign }}>{t('حسابك قيد المراجعة')}</Text>
                      <Text style={{ fontSize: 12, color: '#DC2626', textAlign, marginTop: 2 }}>{t('لا يمكنك معالجة الطلبات حتى يتم تفعيل حسابك من قبل الإدارة.')}</Text>
                   </View>
                </View>
             </Card>
          )}

          {profile?.role === 'warehouse' && !showNotifications && (
             <View style={{ paddingHorizontal: 20, marginBottom: 16 }}>
                <View style={styles.searchContainer}>
                   <Search size={18} color="#94A3B8" />
                   <TextInput 
                      placeholder={t('بحث عن طلبية أو اسم طبيب...')} 
                      style={[styles.searchInput, { textAlign: isRTL ? 'right' : 'left' }]}
                      value={orderSearch}
                      onChangeText={setOrderSearch}
                   />
                   {orderSearch ? (
                      <TouchableOpacity onPress={() => setOrderSearch('')}>
                         <X size={18} color="#94A3B8" />
                      </TouchableOpacity>
                   ) : null}
                </View>

                {/* Performance and Firestore Optimization Filters */}
                <View style={{ marginTop: 14 }}>
                   {/* Status Filters */}
                   <Text style={{ fontSize: 11, fontWeight: '800', color: '#64748B', marginBottom: 6, textAlign: isRTL ? 'right' : 'left', textTransform: 'uppercase', letterSpacing: 0.5 }}>
                      {language === 'ar' ? 'تصنيف الطلبيات' : 'Order Status'}
                   </Text>
                   <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', gap: 8, marginBottom: 12 }}>
                      <TouchableOpacity 
                         onPress={() => setStatusFilter('active')} 
                         style={{ 
                            flex: 1, 
                            paddingVertical: 10, 
                            borderRadius: 12, 
                            backgroundColor: statusFilter === 'active' ? '#EEF2FF' : '#F8FAFC', 
                            borderWidth: 1, 
                            borderColor: statusFilter === 'active' ? '#C7D2FE' : '#E2E8F0',
                            alignItems: 'center' 
                         }}
                      >
                         <Text style={{ fontSize: 12, fontWeight: statusFilter === 'active' ? '800' : '600', color: statusFilter === 'active' ? '#4F46E5' : '#64748B' }}>
                            {language === 'ar' ? 'النشطة' : 'Active'}
                         </Text>
                      </TouchableOpacity>

                      <TouchableOpacity 
                         onPress={() => setStatusFilter('completed')} 
                         style={{ 
                            flex: 1, 
                            paddingVertical: 10, 
                            borderRadius: 12, 
                            backgroundColor: statusFilter === 'completed' ? '#ECFDF5' : '#F8FAFC', 
                            borderWidth: 1, 
                            borderColor: statusFilter === 'completed' ? '#A7F3D0' : '#E2E8F0',
                            alignItems: 'center' 
                         }}
                      >
                         <Text style={{ fontSize: 12, fontWeight: statusFilter === 'completed' ? '800' : '600', color: statusFilter === 'completed' ? '#059669' : '#64748B' }}>
                            {language === 'ar' ? 'المنتهية' : 'Completed'}
                         </Text>
                      </TouchableOpacity>

                      <TouchableOpacity 
                         onPress={() => setStatusFilter('all')} 
                         style={{ 
                            flex: 1, 
                            paddingVertical: 10, 
                            borderRadius: 12, 
                            backgroundColor: statusFilter === 'all' ? '#F1F5F9' : '#F8FAFC', 
                            borderWidth: 1, 
                            borderColor: statusFilter === 'all' ? '#CBD5E1' : '#E2E8F0',
                            alignItems: 'center' 
                         }}
                      >
                         <Text style={{ fontSize: 12, fontWeight: statusFilter === 'all' ? '800' : '600', color: statusFilter === 'all' ? '#1E293B' : '#64748B' }}>
                            {language === 'ar' ? 'الكل' : 'All'}
                         </Text>
                      </TouchableOpacity>
                   </View>

                   {/* Date / Time Filters */}
                   <Text style={{ fontSize: 11, fontWeight: '800', color: '#64748B', marginBottom: 6, textAlign: isRTL ? 'right' : 'left', textTransform: 'uppercase', letterSpacing: 0.5 }}>
                      {language === 'ar' ? 'النطاق الزمني' : 'Timeframe'}
                   </Text>
                   <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', gap: 8 }}>
                      <TouchableOpacity 
                         onPress={() => setTimeFilter('week')} 
                         style={{ 
                            flex: 1, 
                            paddingVertical: 10, 
                            borderRadius: 12, 
                            backgroundColor: timeFilter === 'week' ? '#EFF6FF' : '#F8FAFC', 
                            borderWidth: 1, 
                            borderColor: timeFilter === 'week' ? '#BFDBFE' : '#E2E8F0',
                            alignItems: 'center' 
                         }}
                      >
                         <Text style={{ fontSize: 12, fontWeight: timeFilter === 'week' ? '800' : '600', color: timeFilter === 'week' ? '#1D4ED8' : '#64748B' }}>
                            {language === 'ar' ? 'آخر أسبوع' : 'Last Week'}
                         </Text>
                      </TouchableOpacity>

                      <TouchableOpacity 
                         onPress={() => setTimeFilter('month')} 
                         style={{ 
                            flex: 1, 
                            paddingVertical: 10, 
                            borderRadius: 12, 
                            backgroundColor: timeFilter === 'month' ? '#EFF6FF' : '#F8FAFC', 
                            borderWidth: 1, 
                            borderColor: timeFilter === 'month' ? '#BFDBFE' : '#E2E8F0',
                            alignItems: 'center' 
                         }}
                      >
                         <Text style={{ fontSize: 12, fontWeight: timeFilter === 'month' ? '800' : '600', color: timeFilter === 'month' ? '#1D4ED8' : '#64748B' }}>
                            {language === 'ar' ? 'آخر ٣٠ يوم' : 'Last 30 Days'}
                         </Text>
                      </TouchableOpacity>

                      <TouchableOpacity 
                         onPress={() => setTimeFilter('all')} 
                         style={{ 
                            flex: 1, 
                            paddingVertical: 10, 
                            borderRadius: 12, 
                            backgroundColor: timeFilter === 'all' ? '#F1F5F9' : '#F8FAFC', 
                            borderWidth: 1, 
                            borderColor: timeFilter === 'all' ? '#CBD5E1' : '#E2E8F0',
                            alignItems: 'center' 
                         }}
                      >
                         <Text style={{ fontSize: 12, fontWeight: timeFilter === 'all' ? '800' : '600', color: timeFilter === 'all' ? '#1E293B' : '#64748B' }}>
                            {language === 'ar' ? 'الكل' : 'All'}
                         </Text>
                      </TouchableOpacity>
                   </View>
                </View>
             </View>
          )}

          {profile?.role === 'doctor' && (
             <View style={styles.modeToggle}>
                <TouchableOpacity onPress={() => setScheduleMode('active')} style={[styles.modeBtn, scheduleMode === 'active' && styles.activeMode]}>
                   <Text style={[styles.modeText, scheduleMode === 'active' && styles.activeModeText]}>{t('نشطة')}</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => setScheduleMode('archived')} style={[styles.modeBtn, scheduleMode === 'archived' && styles.activeMode]}>
                   <Text style={[styles.modeText, scheduleMode === 'archived' && styles.activeModeText]}>{t('الأرشيف')}</Text>
                </TouchableOpacity>
             </View>
          )}

          {profile?.role === 'doctor' && scheduleMode === 'active' && bulkApptCandidates.length > 0 && (
             <Card style={{ marginHorizontal: 20, marginBottom: 16, backgroundColor: '#EFF6FF', borderColor: '#BFDBFE', borderWidth: 1, padding: 14 }}>
                <View style={{ flexDirection: flexRow, alignItems: 'center', justifyContent: 'space-between' }}>
                   <View style={{ flex: 1, alignItems: isRTL ? 'flex-end' : 'flex-start' }}>
                      <Text style={{ fontSize: 13, fontWeight: '900', color: isDark ? '#93c5fd' : '#1E40AF', textAlign }}>
                         {language === 'ar' ? 'تذكيرات واتساب المجمعة' : 'Batch WhatsApp Reminders'}
                      </Text>
                      <Text style={{ fontSize: 11, color: '#2563EB', textAlign, marginTop: 2 }}>
                         {language === 'ar' ? `لديك ${bulkApptCandidates.length} مواعيد اليوم وغداً. أرسل تذكيرات للجميع بزر واحد مجاناً!` : `You have ${bulkApptCandidates.length} appointments today & tomorrow. Send all reminders!`}
                      </Text>
                   </View>
                   <TouchableOpacity 
                      style={{ backgroundColor: '#2563EB', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8 }}
                      onPress={handleBulkWhatsappAssistant}
                   >
                      <Text style={{ color: 'white', fontSize: 12, fontWeight: 'bold' }}>
                         {language === 'ar' ? 'إرسال الكل' : 'Remind All'}
                      </Text>
                   </TouchableOpacity>
                </View>
             </Card>
          )}

          {profile?.role === 'doctor' ? (
             <View style={styles.apptList}>
                {Object.keys(groupedAppts).length === 0 ? (
                   <View style={styles.emptyState}>
                      <Clock size={48} color="#CBD5E1" />
                      <Text style={styles.emptyText}>{scheduleMode === 'active' ? t('لا توجد مواعيد نشطة') : t('لا توجد مواعيد في الأرشيف')}</Text>
                   </View>
                ) : (
                  Object.keys(groupedAppts).map(date => (
                    <View key={date} style={styles.dateGroup}>
                       <View style={styles.dateHeader}>
                          <View style={styles.dateLine} />
                          <Text style={styles.dateHeaderText}>{date}</Text>
                          <View style={styles.dateLine} />
                       </View>
                        {groupedAppts[date].map((appt: any) => {
                          const isSelected = selectedIds.includes(appt.id);
                          return (
                            <TouchableOpacity 
                              key={appt.id} 
                              activeOpacity={0.8}
                              onLongPress={() => toggleSelection(appt.id)}
                              onPress={() => {
                                if (selectedIds.length > 0) {
                                  toggleSelection(appt.id);
                                } else {
                                  setSelectedApptQuickView(appt);
                                }
                              }}
                            >
                              <Card style={[styles.apptCard, isSelected && styles.selectedApptCard, { borderRadius: 16, borderLeftWidth: 4, borderLeftColor: appt.status === 'active' ? '#818CF8' : '#34D399', backgroundColor: isSelected ? (isDark ? 'rgba(99, 102, 241, 0.2)' : '#F5F7FF') : colors.surface, elevation: 2, shadowColor: colors.shadow, shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8, padding: 0, overflow: 'hidden', marginBottom: 12 }]}>
                                 <View style={[styles.apptTimeContainer, { backgroundColor: appt.status === 'active' ? (isDark ? 'rgba(99, 102, 241, 0.12)' : '#EEF2FF') : (isDark ? 'rgba(52, 211, 153, 0.12)' : '#ECFDF5'), borderLeftWidth: 1, borderLeftColor: isDark ? colors.border : 'rgba(15, 23, 42, 0.05)', width: 85, padding: 4, justifyContent: 'center', alignItems: 'center' }]}>
                                    {selectedIds.length > 0 ? (
                                      isSelected ? <CheckSquare size={22} color={colors.primary} /> : <Square size={22} color={colors.border} />
                                    ) : (
                                      <Text style={[styles.apptTimeMain, { color: appt.status === 'active' ? (isDark ? '#818CF8' : '#4F46E5') : (isDark ? '#34D399' : '#059669'), fontSize: 14, fontWeight: '900', textAlign: 'center' }]}>{formatTimeDigits(appt.time, 'en')}</Text>
                                    )}
                                 </View>
                                  <View style={[styles.apptContent, { paddingHorizontal: 10, paddingVertical: 12, gap: 10, flexDirection: isRTL ? 'row-reverse' : 'row', justifyContent: 'space-between', alignItems: 'center' }]}>
                                     <View style={[styles.apptInfo, { alignItems: 'flex-end', flex: 1, flexShrink: 1, paddingLeft: isRTL ? 0 : 6, paddingRight: isRTL ? 6 : 0 }]}>
                                        <Text style={[styles.apptName, { fontSize: 14, fontWeight: '700', color: colors.text, textAlign: 'right' }]} numberOfLines={1}>{appt.patientName}</Text>
                                        <View style={{ alignItems: 'flex-end', gap: 4, marginTop: 4 }}>
                                           <View style={[styles.procedureBadge, { backgroundColor: appt.status === 'active' ? (isDark ? 'rgba(99, 102, 241, 0.15)' : '#EEF2FF') : (isDark ? 'rgba(3, 105, 161, 0.15)' : '#E0F2FE'), borderColor: appt.status === 'active' ? (isDark ? '#4F46E5' : '#C7D2FE') : (isDark ? '#0369A1' : '#BAE6FD'), borderWidth: 1, paddingHorizontal: 5, paddingVertical: 1, borderRadius: 6, alignSelf: 'flex-end' }]}>
                                              <Text style={[styles.procedureText, { fontSize: 9, color: appt.status === 'active' ? (isDark ? '#818CF8' : '#4F46E5') : (isDark ? '#38BDF8' : '#0369A1'), fontWeight: 'bold' }]} numberOfLines={1}>{appt.procedure}</Text>
                                           </View>
                                           <View style={{ backgroundColor: isDark ? 'rgba(59, 130, 246, 0.15)' : '#EFF6FF', paddingHorizontal: 6, paddingVertical: 1.5, borderRadius: 6, borderWidth: 1, borderColor: isDark ? '#2563EB' : '#BFDBFE', alignSelf: 'flex-end' }}>
                                              <Text style={{ fontSize: 9, fontWeight: 'bold', color: isDark ? '#60A5FA' : '#1E40AF' }}>
                                                 {getApptDoctorName(appt)}
                                              </Text>
                                           </View>
                                        </View>
                                     </View>
                                     {!selectedIds.length && (
                                       <View style={{ gap: 6, alignItems: 'center', width: 110 }}>
                                         {appt.status === 'active' ? (
                                           <>
                                             {/* Row 1: Delete & Complete */}
                                             <View style={{ flexDirection: 'row', gap: 6, width: '100%' }}>
                                               <TouchableOpacity 
                                                 onPress={() => setApptStatus(appt.id, 'deleted')} 
                                                 style={{ flex: 1, height: 34, borderRadius: 8, backgroundColor: '#FFF1F2', borderWidth: 1, borderColor: '#FECDD3', alignItems: 'center', justifyContent: 'center' }}
                                               >
                                                 <Trash2 size={16} color="#EF4444" />
                                               </TouchableOpacity>
                                               <TouchableOpacity 
                                                 onPress={() => handleFinishAppt(appt)} 
                                                 style={{ flex: 1, height: 34, borderRadius: 8, backgroundColor: '#ECFDF5', borderWidth: 1, borderColor: '#A7F3D0', alignItems: 'center', justifyContent: 'center' }}
                                               >
                                                 <CheckCircle2 size={16} color="#10B981" />
                                               </TouchableOpacity>
                                             </View>
                                             {/* Row 2: Reminder & Session Number */}
                                             <View style={{ flexDirection: 'row', gap: 6, width: '100%' }}>
                                               <TouchableOpacity 
                                                 onPress={() => !appt.reminded && sendWhatsappReminder(appt)} 
                                                 style={{
                                                   flex: 1,
                                                   height: 34,
                                                   backgroundColor: appt.reminded ? '#F0FDF4' : '#ECFDF5',
                                                   borderRadius: 8,
                                                   borderWidth: 1,
                                                   borderColor: appt.reminded ? '#DCFCE7' : '#A7F3D0',
                                                   alignItems: 'center',
                                                   justifyContent: 'center'
                                                 }}
                                               >
                                                 {appt.reminded ? (
                                                   <Check size={16} color="#16A34A" />
                                                 ) : (
                                                   <Phone size={14} color="#059669" />
                                                 )}
                                               </TouchableOpacity>
                                               <View style={{ flex: 1, height: 34, borderRadius: 8, backgroundColor: '#F5F3FF', borderWidth: 1, borderColor: '#DDD6FE', alignItems: 'center', justifyContent: 'center' }}>
                                                 <Text style={{ fontSize: 13, fontWeight: 'bold', color: '#7C3AED' }}>
                                                   {(() => {
                                                     const patientAcc = accounts?.find((acc: any) => acc.patientName.trim().toLowerCase() === appt.patientName.trim().toLowerCase());
                                                     const activeCase = patientAcc?.cases?.find((c: any) => c.status === 'active') || (patientAcc?.cases && patientAcc.cases.length > 0 ? patientAcc.cases[0] : undefined);
                                                     return activeCase ? (activeCase.treatmentPlan?.completedSessions || 0) + 1 : 1;
                                                   })()}
                                                 </Text>
                                               </View>
                                             </View>
                                           </>
                                         ) : (
                                           <View style={{ flexDirection: 'row', gap: 6, width: '100%' }}>
                                             <TouchableOpacity 
                                               onPress={() => setApptStatus(appt.id, 'deleted')} 
                                               style={{ flex: 1, height: 34, borderRadius: 8, backgroundColor: '#FFF1F2', borderWidth: 1, borderColor: '#FECDD3', alignItems: 'center', justifyContent: 'center' }}
                                             >
                                               <Trash2 size={16} color="#EF4444" />
                                             </TouchableOpacity>
                                             <TouchableOpacity 
                                               onPress={() => setApptStatus(appt.id, 'active')} 
                                               style={{ flex: 1, height: 34, borderRadius: 8, backgroundColor: '#EEF2FF', borderWidth: 1, borderColor: '#C7D2FE', alignItems: 'center', justifyContent: 'center' }}
                                             >
                                               <RefreshCw size={14} color="#4F46E5" />
                                             </TouchableOpacity>
                                           </View>
                                         )}
                                       </View>
                                     )}
                                  </View>
                              </Card>
                            </TouchableOpacity>
                          );
                        })}
                    </View>
                  ))
                )}
             </View>
          ) : (
            showNotifications ? (
              <View style={{ width: '100%', paddingHorizontal: 20 }}>
                <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, borderBottomWidth: 1, borderBottomColor: '#F1F5F9', paddingBottom: 12 }}>
                   <Text style={{ fontSize: 16, fontWeight: '800', color: '#0F172A' }}>{t('تنبيهات الطلبات')}</Text>
                   {notifications.length > 0 && (
                      <TouchableOpacity onPress={handleMarkAllRead} style={{ flexDirection: isRTL ? 'row-reverse' : 'row', alignItems: 'center', gap: 6 }}>
                         <CheckCircle2 size={16} color="#4F46E5" />
                         <Text style={{ fontSize: 13, fontWeight: 'bold', color: '#4F46E5' }}>{t('قراءة الكل')}</Text>
                      </TouchableOpacity>
                   )}
                </View>

                {notifications.length === 0 ? (
                   <View style={{ alignItems: 'center', justifyContent: 'center', paddingVertical: 64 }}>
                      <Bell size={48} color="#CBD5E1" style={{ marginBottom: 16 }} />
                      <Text style={{ fontSize: 14, color: colors.textSecondary }}>{t('لا يوجد اشعارات بعد')}</Text>
                   </View>
                ) : (
                   notifications.map(n => {
                      const localized = getLocalizedNotification(n, language);
                      const isUnread = !n.isRead;
                      const dateStr = new Date(n.createdAt || Date.now()).toLocaleTimeString(language === 'ar' ? 'ar-SY' : (language === 'tr' ? 'tr-TR' : 'en-US'), {
                         hour: '2-digit', minute: '2-digit'
                      });
                      
                      return (
                         <TouchableOpacity 
                            key={n.id} 
                            onPress={() => handleNotificationPress(n)}
                            style={{
                               backgroundColor: isUnread ? '#EEF2FF' : 'white',
                               padding: 16,
                               borderRadius: 16,
                               marginBottom: 12,
                               borderWidth: 1,
                               borderColor: isUnread ? '#C7D2FE' : '#E2E8F0',
                               shadowColor: '#4F46E5',
                               shadowOffset: { width: 0, height: 2 },
                               shadowOpacity: isUnread ? 0.05 : 0,
                               shadowRadius: 4,
                               elevation: isUnread ? 2 : 0,
                               flexDirection: isRTL ? 'row-reverse' : 'row',
                               gap: 12,
                               alignItems: 'center'
                            }}
                         >
                            <View style={{
                               backgroundColor: isUnread ? '#4F46E5' : '#F1F5F9',
                               width: 40,
                               height: 40,
                               borderRadius: 20,
                               alignItems: 'center',
                               justifyContent: 'center',
                               marginRight: isRTL ? 0 : 4,
                               marginLeft: isRTL ? 4 : 0,
                            }}>
                               <Bell size={18} color={isUnread ? 'white' : '#64748B'} />
                            </View>
                            <View style={{ flex: 1, alignItems: isRTL ? 'flex-end' : 'flex-start' }}>
                               <Text style={{ fontSize: 14, fontWeight: '800', color: isUnread ? '#1E1B4B' : '#334155', textAlign: isRTL ? 'right' : 'left' }}>{localized.title}</Text>
                               <Text style={{ fontSize: 12, color: '#64748B', marginTop: 2, textAlign: isRTL ? 'right' : 'left' }}>{localized.body}</Text>
                               <Text style={{ fontSize: 10, color: '#94A3B8', marginTop: 4 }}>{dateStr}</Text>
                            </View>
                         </TouchableOpacity>
                      );
                   })
                )}
              </View>
            ) : (
              <View style={styles.orderList}>
                 {filteredOrders.length === 0 ? (
                    <View style={styles.emptyState}>
                       <Package size={48} color="#CBD5E1" />
                       <Text style={styles.emptyText}>
                          {orderSearch ? t('لا توجد نتائج مطابقة للبحث') : t('لا توجد طلبيات مطابقة للفلاتر المحددة')}
                       </Text>
                    </View>
                 ) : (
                   <>
                     {filteredOrders.map(order => (
                       <OrderRow 
                         key={order.id} 
                         order={order} 
                         onUpdate={updateOrderStatus} 
                         loading={actionLoading === order.id}
                         onReject={(o: any) => setRejectModalOrder(o)} t={t} language={language} isRTL={isRTL}
                       />
                     ))}

                     {orders.length >= warehouseOrdersLimit && (
                       <TouchableOpacity 
                         onPress={() => setWarehouseOrdersLimit(prev => prev + 20)}
                         style={{
                           marginTop: 12,
                           paddingVertical: 14,
                           backgroundColor: '#F8FAFC',
                           borderRadius: 16,
                           borderWidth: 1,
                           borderColor: '#E2E8F0',
                           alignItems: 'center',
                           justifyContent: 'center',
                           flexDirection: isRTL ? 'row-reverse' : 'row',
                           gap: 8,
                         }}
                       >
                         <RefreshCw size={14} color="#4F46E5" />
                         <Text style={{ fontSize: 13, fontWeight: '800', color: '#4F46E5' }}>
                            {language === 'ar' ? 'عرض المزيد من الطلبيات...' : 'Load more orders...'}
                         </Text>
                       </TouchableOpacity>
                     )}
                   </>
                 )}
              </View>
            )
          )}
        </View>
      </ScrollView>

      {/* Reject Order Modal */}
      <Modal visible={!!rejectModalOrder} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <Card style={styles.rejectModal}>
            <Text style={styles.modalTitle}>{t('رفض الطلبية')}</Text>
            <Text style={styles.modalDescription}>{t('يرجى إدخال سبب الرفض ليتم إرساله للطبيب:')}</Text>
            <TextInput
              style={[styles.reasonInput, { textAlign: isRTL ? 'right' : 'left' }]}
              placeholder={t('مثال: المواد غير متوفرة حالياً...')}
              multiline
              value={rejectReason}
              onChangeText={setRejectReason}
            />
            <View style={styles.modalActions}>
              <TouchableOpacity 
                style={[styles.modalBtn, styles.cancelBtn]} 
                onPress={() => { setRejectModalOrder(null); setRejectReason(''); }}
              >
                <Text style={styles.cancelBtnText}>إلغاء</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.modalBtn, styles.confirmRejectBtn]} 
                onPress={() => updateOrderStatus(rejectModalOrder?.id, 'rejected', rejectReason)}
                disabled={actionLoading === rejectModalOrder?.id || !rejectReason.trim()}
              >
                {actionLoading === rejectModalOrder?.id ? <ActivityIndicator size="small" color="white" /> : <Text style={styles.confirmRejectBtnText}>تأكيد الرفض</Text>}
              </TouchableOpacity>
            </View>
          </Card>
        </View>
      </Modal>

      {profile?.role === 'doctor' && scheduleMode === 'active' && (
         <View style={[styles.fabContainer, { right: 24, left: undefined }]}>
            <TouchableOpacity style={styles.fab} onPress={() => setShowAddModal(true)}>
               <Plus size={28} color="white" />
            </TouchableOpacity>
         </View>
      )}

      {/* Patient Quick View & Treatment Planner Modal */}
      <Modal
        visible={!!selectedApptQuickView}
        transparent
        animationType="fade"
        onRequestClose={() => setSelectedApptQuickView(null)}
      >
        <View style={styles.modalOverlay}>
          <TouchableOpacity 
            style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} 
            activeOpacity={1} 
            onPress={() => setSelectedApptQuickView(null)}
          />
          <View style={{ width: '100%', maxHeight: '90%', zIndex: 10 }}>
            <Card style={[styles.modalContent, { maxHeight: '100%', borderBottomLeftRadius: 0, borderBottomRightRadius: 0 }]}>
              <View style={[styles.modalHeader, { flexDirection: flexRow, justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }]}>
                <Text style={styles.modalTitle}>{language === 'ar' ? 'ملف المريض (نظرة سريعة)' : 'Patient Quick View'}</Text>
                <TouchableOpacity onPress={() => setSelectedApptQuickView(null)}>
                  <X size={24} color="#64748B" />
                </TouchableOpacity>
              </View>

              <ScrollView style={{ flexShrink: 1 }} contentContainerStyle={{ flexGrow: 0 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
                
                {/* Patient Basic Header Card */}
                <View style={{ backgroundColor: colors.inputBackground, padding: 16, borderRadius: 16, borderWidth: 1, borderColor: colors.border, marginBottom: 16 }}>
                  <View style={{ flexDirection: flexRow, alignItems: 'center', gap: 12, marginBottom: 12 }}>
                    <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: isDark ? 'rgba(99, 102, 241, 0.2)' : '#EEF2FF', alignItems: 'center', justifyContent: 'center' }}>
                      <Users size={24} color={isDark ? '#818CF8' : '#4F46E5'} />
                    </View>
                    <View style={{ flex: 1, alignItems: flexStart }}>
                      <Text style={{ fontSize: 18, fontWeight: '900', color: colors.text, textAlign }}>{selectedApptQuickView?.patientName}</Text>
                      <Text style={{ fontSize: 13, color: isDark ? '#818CF8' : '#4F46E5', fontWeight: 'bold', textAlign }}>{selectedApptQuickView?.procedure}</Text>
                    </View>
                  </View>

                  <View style={{ flexDirection: flexRow, justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 10 }}>
                    <View style={{ alignItems: flexStart }}>
                      <Text style={{ fontSize: 11, color: colors.textSecondary, fontWeight: 'bold' }}>{language === 'ar' ? 'تاريخ ووقت الموعد' : 'Appointment Time'}</Text>
                      <Text style={{ fontSize: 13, fontWeight: '700', color: colors.text, textAlign }}>
                        {selectedApptQuickView ? `${selectedApptQuickView.date} | ${formatTimeDigits(selectedApptQuickView.time, language)}` : ''}
                      </Text>
                    </View>
                  </View>
                </View>

                {/* Business details / financial & treatment status */}
                {(() => {
                  if (!selectedApptQuickView) return null;
                  const patientAcc = accounts.find((acc: any) => acc.patientName.trim().toLowerCase() === selectedApptQuickView.patientName.trim().toLowerCase());
                  
                  if (!patientAcc) {
                    return (
                      <View style={{ backgroundColor: '#FFFBEB', padding: 14, borderRadius: 12, borderWidth: 1, borderColor: '#FEF3C7', flexDirection: flexRow, alignItems: 'center', gap: 10, marginBottom: 16 }}>
                        <Info size={20} color="#D97706" />
                        <Text style={{ fontSize: 13, color: '#B45309', flex: 1, textAlign }}>
                          {language === 'ar' 
                            ? 'لا يوجد حساب مالي مسجل لهذا المريض بعد. سيتم إنشاء الحساب تلقائياً عند إضافة الحالة العلاجية الأولى.'
                            : 'No financial account registered for this patient yet. An account will be created automatically upon adding the first active case.'}
                        </Text>
                      </View>
                    );
                  }

                  const activeCases = patientAcc.cases.filter((c: any) => c.status === 'active');
                  const totalRemaining = patientAcc.cases.reduce((sum: number, c: any) => {
                    const paid = c.payments.reduce((pSum: number, p: any) => pSum + p.amount, 0);
                    return sum + (c.totalCost - paid);
                  }, 0);

                  return (
                    <View style={{ gap: 16 }}>
                      
                      {/* Financial Summary */}
                      <View style={{
                        backgroundColor: totalRemaining > 0 
                          ? (isDark ? '#450a0a' : '#FFF5F5') 
                          : (isDark ? '#064e3b' : '#F0FDF4'), 
                        padding: 14, 
                        borderRadius: 14, 
                        borderWidth: 1, 
                        borderColor: totalRemaining > 0 
                          ? (isDark ? '#f87171' : '#FEE2E2') 
                          : (isDark ? '#34d399' : '#DCFCE7'), 
                        alignItems: 'center', 
                        marginBottom: 4 
                      }}>
                        <Text style={{ 
                          fontSize: 11, 
                          fontWeight: 'bold', 
                          color: totalRemaining > 0 
                            ? (isDark ? '#fca5a5' : '#EF4444') 
                            : (isDark ? '#a7f3d0' : '#15803D'), 
                          textTransform: 'uppercase', 
                          marginBottom: 4 
                        }}>
                          {language === 'ar' ? 'إجمالي المتبقي المالي المترتب على المريض' : 'Total Outstanding Debt'}
                        </Text>
                        <Text style={{ 
                          fontSize: 20, 
                          fontWeight: '900', 
                          color: totalRemaining > 0 
                            ? (isDark ? '#fca5a5' : '#991B1B') 
                            : (isDark ? '#a7f3d0' : '#166534') 
                        }}>
                          {totalRemaining.toLocaleString()} {getCurrencySymbol(profile, localCurrency)}
                        </Text>
                      </View>

                      {/* Active Case Section */}
                      <View style={{ backgroundColor: colors.inputBackground, borderRadius: 16, padding: 16, borderWidth: 1, borderColor: colors.border, gap: 12, marginBottom: 16 }}>
                        <Text style={{ fontSize: 14, fontWeight: 'bold', color: isDark ? '#818CF8' : '#4F46E5', textAlign }}>
                          {language === 'ar' ? 'الحالة العلاجية النشطة الحالية 🦷' : 'Current Active Treatment Case 🦷'}
                        </Text>

                        {activeCases.length === 0 ? (
                          <View style={{ padding: 16, alignItems: 'center', backgroundColor: colors.surface, borderRadius: 12 }}>
                            <Text style={{ fontSize: 13, color: colors.textSecondary, fontStyle: 'italic', textAlign: 'center' }}>
                              {language === 'ar' ? 'لا توجد حالات علاجية نشطة حالياً.' : 'No active treatment cases currently.'}
                            </Text>
                          </View>
                        ) : (
                          activeCases.map((c: any) => {
                            const plan = c.treatmentPlan;
                            const hasPlan = !!plan;

                            return (
                              <View key={c.id} style={{ borderBottomWidth: 1, borderBottomColor: colors.border, paddingBottom: 12, marginBottom: 12, gap: 10 }}>
                                <View style={{ flexDirection: flexRow, justifyContent: 'space-between', alignItems: 'center' }}>
                                  <Text style={{ fontSize: 15, fontWeight: 'bold', color: colors.text, textAlign }}>{c.title}</Text>
                                  <Text style={{ fontSize: 12, color: colors.textSecondary, fontWeight: '600' }}>
                                    {language === 'ar' ? 'التكلفة: ' : 'Cost: '}{c.totalCost.toLocaleString()} {getCurrencySymbol(profile, localCurrency)}
                                  </Text>
                                </View>
                              </View>
                            );
                          })
                        )}
                      </View>

                    </View>
                  );
                })()}

              </ScrollView>

              <Button 
                title={language === 'ar' ? 'إغلاق' : 'Close'} 
                onPress={() => setSelectedApptQuickView(null)} 
                style={{ marginTop: 8 }} 
              />
            </Card>
          </View>
        </View>
      </Modal>

      {/* Add Appointment Modal */}
      <Modal 
         visible={showAddModal} 
         transparent 
         animationType="slide"
         onRequestClose={() => setShowAddModal(false)}
      >
         <View style={styles.modalOverlay}>
            <Card style={styles.modalContent}>
               <View style={styles.modalHeader}>
                  <Text style={styles.modalTitle}>{t('حجز موعد جديد')}</Text>
                  <TouchableOpacity onPress={() => setShowAddModal(false)}>
                    <X size={24} color="#64748B" />
                  </TouchableOpacity>
               </View>
               
               <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
                 <View style={[styles.relative, { zIndex: 2000 }]}>
                    <Input 
                      label={t('اسم المريض')} 
                      value={newAppt.patientName} 
                      onChangeText={handlePatientInput} 
                      placeholder={t('ابحث أو أدخل اسماً جديداً...')}
                      onFocus={() => setFocusedInput('patient')}
                      keyboardType="default"
                      returnKeyType="next"
                      blurOnSubmit={false}
                      onSubmitEditing={() => procedureInputRef.current?.focus()}
                    />
                     {focusedInput === 'patient' && suggestedPatients.length > 0 && (
                       <Card style={[styles.suggestionsBox, { zIndex: 9999, elevation: 30 }]}>
                          <ScrollView keyboardShouldPersistTaps="handled" style={{ maxHeight: 200 }} showsVerticalScrollIndicator={false}>
                             {suggestedPatients.map(p => (
                               <TouchableOpacity key={p.id} style={styles.suggestionItem} onPress={() => {
                                  setNewAppt({ ...newAppt, patientName: p.patientName });
                                  setSelectedPatientAcc(p);
                                  setApptWhatsapp(p.patientWhatsapp || '');
                                  setSuggestedPatients([]);
                                  setFocusedInput(null);
                               }}>
                                  <View style={{ alignItems: 'flex-end' }}>
                                     <Text style={styles.suggestionText}>{p.patientName}</Text>
                                     {p.cases?.length > 0 && <Text style={{ fontSize: 9, color: '#10B981', fontWeight: '800' }}>{t('لديه')} {p.cases.length} {t('حالات سابقة')}</Text>}
                                  </View>
                                  <Users size={14} color="#94A3B8" />
                               </TouchableOpacity>
                             ))}
                          </ScrollView>
                       </Card>
                    )}
                 </View>

                 {/* On-the-fly WhatsApp number field */}
                 {isExistingPatient ? (
                   <View style={{ marginBottom: 12, padding: 12, backgroundColor: isDark ? '#1e293b' : '#EFF6FF', borderRadius: 12, borderWidth: 1, borderColor: isDark ? '#334155' : '#BFDBFE', flexDirection: isRTL ? 'row-reverse' : 'row', alignItems: 'center', gap: 8 }}>
                      <Info size={16} color={isDark ? '#60a5fa' : '#1D4ED8'} />
                      <Text style={{ fontSize: 11, color: isDark ? '#93c5fd' : '#1E40AF', fontWeight: 'bold', flex: 1, textAlign: isRTL ? 'right' : 'left' }}>
                         {language === 'ar' 
                           ? `تم الكشف عن ملف المريض. رقم هاتفه المسجل: ${apptWhatsapp || 'لا يوجد رقم مسجل'}`
                           : `Patient file detected. Registered phone: ${apptWhatsapp || 'No registered phone'}`}
                      </Text>
                   </View>
                 ) : (
                   <View style={{ marginBottom: 12, position: 'relative', zIndex: 1000 }}>
                      <Text style={{ fontSize: 11, fontWeight: 'bold', color: colors.textSecondary, textAlign: isRTL ? 'right' : 'left', marginBottom: 6 }}>
                         {language === 'ar' ? 'رقم واتساب المريض الجديد (اختياري)' : 'New Patient WhatsApp (Optional)'}
                      </Text>
                      <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center', position: 'relative', zIndex: 110 }}>
                         
                         {/* Country code container with inline text input & absolute suggestions dropdown */}
                         <View style={{ position: 'relative', width: 110, zIndex: 120 }}>
                           <View style={{
                             flexDirection: 'row',
                             alignItems: 'center',
                             gap: 6,
                             borderWidth: 1,
                             borderColor: colors.border,
                             borderRadius: 12,
                             paddingHorizontal: 8,
                             height: 48,
                             backgroundColor: colors.inputBackground,
                           }}>
                             {/* Flag Emoji */}
                             <Text style={{ fontSize: 18 }}>{selectedCountry.flag}</Text>
                             
                             {/* Editable Code Input */}
                             <TextInput
                               style={{
                                 flex: 1,
                                 fontSize: 14,
                                 fontWeight: 'bold',
                                 color: colors.text,
                                 padding: 0,
                                 textAlign: 'left'
                               }}
                               value={countryCodeInput}
                               onChangeText={(text) => {
                                 let val = text;
                                 if (val && !val.startsWith('+')) {
                                   val = '+' + val;
                                 }
                                 val = val.replace(/[^\+0-9]/g, '');
                                 setCountryCodeInput(val);
                                 setShowSuggestions(true);

                                 const typedDigits = val.replace(/[^0-9]/g, '');
                                 const exactMatch = COUNTRIES_LIST.find(c => c.code.replace('+', '') === typedDigits);
                                 if (exactMatch) {
                                   setSelectedCountry(exactMatch);
                                 }
                               }}
                               onFocus={() => setShowSuggestions(true)}
                               keyboardType="phone-pad"
                             />
                           </View>

                           {/* Invisible overlay to dismiss suggestions list when tapping outside */}
                           {showSuggestions && (
                             <TouchableOpacity
                               style={{
                                 position: 'absolute',
                                 top: -1000,
                                 bottom: -1000,
                                 left: -1000,
                                 right: -1000,
                                 zIndex: 998,
                               }}
                               activeOpacity={1}
                               onPress={() => setShowSuggestions(false)}
                             />
                           )}

                           {/* Suggestions Dropdown */}
                           {showSuggestions && (
                             <View style={{
                               position: 'absolute',
                               top: 52,
                               left: 0,
                               width: 250,
                               backgroundColor: colors.surface,
                               borderRadius: 12,
                               borderWidth: 1,
                               borderColor: colors.border,
                               shadowColor: '#000',
                               shadowOffset: { width: 0, height: 4 },
                               shadowOpacity: 0.1,
                               shadowRadius: 12,
                               elevation: 5,
                               maxHeight: 200,
                               zIndex: 999,
                               overflow: 'hidden'
                             }}>
                               <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={true}>
                                 {(() => {
                                   const typedDigits = countryCodeInput.replace(/[^0-9]/g, '');
                                   const filtered = typedDigits 
                                     ? COUNTRIES_LIST.filter(c => c.code.replace('+', '').startsWith(typedDigits))
                                     : COUNTRIES_LIST;
                                   
                                   if (filtered.length === 0) {
                                     return (
                                       <View style={{ padding: 12, alignItems: 'center' }}>
                                         <Text style={{ fontSize: 12, color: colors.textSecondary }}>
                                           {language === 'ar' ? 'لا توجد دول مطابقة' : 'No matching countries'}
                                         </Text>
                                       </View>
                                     );
                                   }

                                   return filtered.map(c => (
                                     <TouchableOpacity
                                       key={`${c.code}-${c.nameEn}`}
                                       onPress={() => {
                                         setSelectedCountry(c);
                                         setCountryCodeInput(c.code);
                                         setShowSuggestions(false);
                                       }}
                                       style={{
                                         flexDirection: isRTL ? 'row-reverse' : 'row',
                                         alignItems: 'center',
                                         justifyContent: 'space-between',
                                         paddingVertical: 10,
                                         paddingHorizontal: 12,
                                         borderBottomWidth: 1,
                                         borderBottomColor: colors.border
                                       }}
                                     >
                                       <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', alignItems: 'center', gap: 8 }}>
                                         <Text style={{ fontSize: 18 }}>{c.flag}</Text>
                                         <Text style={{ fontSize: 12, color: colors.text, fontWeight: '500' }}>
                                           {language === 'ar' ? c.nameAr : c.nameEn}
                                         </Text>
                                       </View>
                                       <Text style={{ fontSize: 12, fontWeight: 'bold', color: colors.primary }}>{c.code}</Text>
                                     </TouchableOpacity>
                                   ));
                                 })()}
                               </ScrollView>
                             </View>
                           )}
                         </View>

                         {/* Phone digits input */}
                         <View style={{ flex: 1 }}>
                            <TextInput 
                               placeholder={language === 'ar' ? 'مثال: 955111222' : 'e.g. 955111222'}
                               placeholderTextColor={colors.textSecondary} 
                               value={phoneBody} 
                               onChangeText={setPhoneBody}
                               keyboardType="phone-pad"
                               maxLength={15}
                               style={{
                                  borderWidth: 1,
                                  borderColor: colors.border,
                                  borderRadius: 12,
                                  paddingHorizontal: 12,
                                  height: 48,
                                  fontSize: 14,
                                  color: colors.text,
                                  backgroundColor: colors.inputBackground,
                                  textAlign: 'left'
                               }}
                            />
                         </View>
                      </View>
                      <Text style={{ fontSize: 10, color: colors.textSecondary, marginTop: 4, textAlign: isRTL ? 'right' : 'left' }}>
                         {language === 'ar' ? 'ملاحظة: سيتم استخدام هذا الرقم لإرسال الرسائل التذكيرية للمريض وسيتم حفظه في ملفه الطبي.' : 'Note: This phone number will be used to send reminders and is stored in patient record.'}
                      </Text>
                   </View>
                 )}

                 <View style={[styles.relative, { zIndex: 500 }]}>
                    <Input 
                      ref={procedureInputRef}
                      label={t('نوع الإجراء')} 
                      value={newAppt.procedure} 
                      onChangeText={handleProcedureInput} 
                      placeholder={t('ابحث عن إجراء...')}
                      onFocus={() => setFocusedInput('procedure')}
                      keyboardType="default"
                    />
                    {focusedInput === 'procedure' && suggestedProcedures.length > 0 && (
                      <Card style={[styles.suggestionsBox, { zIndex: 9999, elevation: 30 }]}>
                         <ScrollView keyboardShouldPersistTaps="handled" style={{ maxHeight: 200 }} showsVerticalScrollIndicator={false}>
                            {suggestedProcedures.map(t => (
                              <TouchableOpacity key={t.id} style={styles.suggestionItem} onPress={() => {
                                 setNewAppt({ ...newAppt, procedure: t.name, templateId: t.isTemplate ? t.id : '', isExistingCase: !!t.isExistingCase });
                                 setSuggestedProcedures([]);
                                 setFocusedInput(null);
                              }}>
                                 <View style={{ alignItems: 'flex-end' }}>
                                    <Text style={styles.suggestionText}>{t.name}</Text>
                                    {t.isExistingCase && <Text style={{ fontSize: 9, color: '#4F46E5', fontWeight: '800' }}>من أرشيف المريض</Text>}
                                 </View>
                                 <ClipboardList size={14} color="#94A3B8" />
                              </TouchableOpacity>
                            ))}
                         </ScrollView>
                      </Card>
                    )}
                 </View>

                 <View style={styles.dateTimeRow}>
                    <TouchableOpacity onPress={() => setShowTimePicker(true)} style={styles.flex1}>
                       <Input label={t('time')} value={formatTimeDigits(apptTime.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false }), language)} editable={false} />
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => setShowDatePicker(true)} style={styles.flex1}>
                       <Input label={t('date')} value={apptDate.toLocaleDateString(language === 'ar' ? 'ar-SY-u-nu-latn' : 'en-US')} editable={false} />
                    </TouchableOpacity>
                 </View>
                 
                 <Button title={t('حفظ الموعد')} onPress={handleAddAppt} style={{ marginTop: 24 }} />
               </ScrollView>
            </Card>
         </View>
      </Modal>

      {showDatePicker && (
        <DateTimePicker
          value={apptDate}
          mode="date"
          display="spinner"
          onChange={(e, d) => {
            setShowDatePicker(Platform.OS === 'ios');
            if (d) setApptDate(d);
          }}
        />
      )}
      {showTimePicker && (
        <DateTimePicker
          value={apptTime}
          mode="time"
          display="spinner"
          onChange={(e, t) => {
            setShowTimePicker(Platform.OS === 'ios');
            if (t) setApptTime(t);
          }}
        />
      )}

      {/* Finishing Appointment Modal (Materials Consumption) */}
      <Modal 
         visible={false} 
         animationType="slide" 
         transparent
         onRequestClose={() => setShowFinishedModal(false)}
      >
         <View style={styles.modalOverlay}>
            <Card style={styles.modalContentLarge}>
               <View style={styles.modalHeader}>
                  <Text style={styles.modalTitle}>{t('تأكيد استهلاك المواد')}</Text>
                  <TouchableOpacity onPress={() => setShowFinishedModal(false)}><X size={24} color="#64748B" /></TouchableOpacity>
               </View>
               
               <Text style={styles.modalDescription}>{t('حدد الكميات الفعلية المستهلكة لـ')} {activeAppt?.patientName} {t('في إجراء')} {activeAppt?.procedure}</Text>
               
               <ScrollView style={styles.consumptionScroll} showsVerticalScrollIndicator={false}>
                  {consumptionList.length === 0 ? (
                    <View style={styles.emptyConsumption}>
                       <Package size={32} color="#CBD5E1" />
                       <Text style={styles.emptyConsumptionText}>{t('لا توجد مواد مقترحة. يمكنك الضغط على "إتمام" للمتابعة.')}</Text>
                    </View>
                  ) : (
                    consumptionList.map((m, idx) => (
                      <View key={idx} style={styles.consumptionRow}>
                         <View style={styles.consQtyActions}>
                            <TouchableOpacity 
                               activeOpacity={0.6}
                               hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                               style={{
                                  padding: 6,
                                  backgroundColor: '#FEF2F2',
                                  borderRadius: 8,
                                  borderWidth: 1,
                                  borderColor: '#FEE2E2',
                                  justifyContent: 'center',
                                  alignItems: 'center'
                               }}
                               onPress={() => {
                                  const updated = [...consumptionList];
                                  const curVal = parseFloat(updated[idx].qtyUsed || '0'); 
                                  updated[idx].qtyUsed = Math.max(0, parseFloat((curVal - 0.1).toFixed(2))).toString();
                                  setConsumptionList(updated);
                               }}
                            >
                               <MinusCircle size={20} color="#EF4444" />
                            </TouchableOpacity>
                            <TextInput 
                               value={m.qtyUsed !== undefined ? String(m.qtyUsed) : ''}
                               keyboardType="decimal-pad"
                               style={styles.consQtyInput}
                               onChangeText={t => {
                                  const updated = [...consumptionList];
                                  updated[idx].qtyUsed = t.replace(/[^0-9.,]/g, '').replace(',', '.');
                                  setConsumptionList(updated);
                               }}
                            />
                            <TouchableOpacity 
                               activeOpacity={0.6}
                               hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                               style={{
                                  padding: 6,
                                  backgroundColor: '#ECFDF5',
                                  borderRadius: 8,
                                  borderWidth: 1,
                                  borderColor: '#D1FAE5',
                                  justifyContent: 'center',
                                  alignItems: 'center'
                               }}
                               onPress={() => {
                                  const updated = [...consumptionList];
                                  const curVal = parseFloat(updated[idx].qtyUsed || '0'); 
                                  updated[idx].qtyUsed = parseFloat((curVal + 0.1).toFixed(2)).toString();
                                  setConsumptionList(updated);
                               }}
                            >
                               <PlusCircle size={20} color="#10B981" />
                            </TouchableOpacity>
                            <Text style={styles.consUnit}>{m.unit}</Text>
                         </View>
                         <Text style={styles.consName}>{m.name}</Text>
                      </View>
                    ))
                  )}
               </ScrollView>

               <Button 
                title={t('إتمام وخصم من المخزن')} 
                loading={actionLoading === activeAppt?.id}
                onPress={() => {}} 
                style={{ marginTop: 24 }} 
               />
            </Card>
         </View>
      </Modal>

      {/* WhatsApp Collective Reminders Assistant Modal */}
      <Modal
         visible={showBulkAssistantModal}
         animationType="slide"
         transparent
         onRequestClose={() => setShowBulkAssistantModal(false)}
      >
         <View style={styles.modalOverlay}>
            <Card style={styles.modalContentLarge}>
               <View style={styles.modalHeader}>
                  <Text style={styles.modalTitle}>{language === 'ar' ? 'مساعد التذكير الجماعي بالواتساب' : 'WhatsApp Collective Reminders'}</Text>
                  <TouchableOpacity onPress={() => setShowBulkAssistantModal(false)}><X size={24} color="#64748B" /></TouchableOpacity>
               </View>

               <Text style={[styles.modalDescription, { textAlign: isRTL ? 'right' : 'left' }]}>
                  {language === 'ar' 
                    ? 'يمكنك إرسال التنبيه التذكيري لكل مريض في القائمة مجاناً. بمجرد الضغط، سيتم فتح محادثة WhatsApp pre-filled بالرسالة تذكيرية:' 
                    : 'Send pre-filled WhatsApp alert for each patient for free. Tapping opens WhatsApp pre-filled with patient details:'}
               </Text>

               <ScrollView style={{ maxHeight: 350, marginVertical: 12 }} showsVerticalScrollIndicator={false}>
                  {bulkApptCandidates.map((appt) => {
                     const phone = getPatientWhatsapp(appt);
                     const isMessaged = messagedIds.includes(appt.id) || appt.reminded;
                     return (
                        <View 
                           key={appt.id} 
                           style={{
                              flexDirection: isRTL ? 'row-reverse' : 'row',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              padding: 12,
                              backgroundColor: '#F8FAFC',
                              borderRadius: 12,
                              marginVertical: 6,
                              borderWidth: 1,
                              borderColor: '#E2E8F0'
                           }}
                        >
                           <View style={{ flex: 1, alignItems: isRTL ? 'flex-end' : 'flex-start' }}>
                              <Text style={{ fontSize: 13, fontWeight: 'bold', color: '#1E293B' }}>{appt.patientName}</Text>
                              <Text style={{ fontSize: 11, color: '#64748B', marginTop: 2 }}>
                                 {appt.procedure} | {formatTimeDigits(appt.time, language)}
                              </Text>
                              {phone ? (
                                 <Text style={{ fontSize: 10, color: '#059669', fontWeight: 'bold', marginTop: 1 }}>
                                    ✓ {phone}
                                 </Text>
                              ) : (
                                 <Text style={{ fontSize: 10, color: '#EF4444', fontStyle: 'italic', marginTop: 1 }}>
                                    {language === 'ar' ? '⚠️ لا يوجد رقم واتساب مسجل' : '⚠️ No WhatsApp registered'}
                                 </Text>
                              )}
                           </View>

                           <TouchableOpacity
                              disabled={!phone || isMessaged}
                              style={{
                                 paddingHorizontal: 12,
                                 paddingVertical: 8,
                                 borderRadius: 8,
                                 backgroundColor: !phone ? '#E2E8F0' : (isMessaged ? 'transparent' : '#4F46E5'),
                                 flexDirection: 'row',
                                 alignItems: 'center',
                                 gap: 6
                              }}
                              onPress={() => {
                                 sendWhatsappReminder(appt);
                                 if (!messagedIds.includes(appt.id)) {
                                    setMessagedIds([...messagedIds, appt.id]);
                                 }
                              }}
                           >
                              {isMessaged ? <Check size={20} color="#16A34A" /> : <Phone size={14} color={!phone ? '#94A3B8' : 'white'} />}
                              {!isMessaged && (
                                <Text style={{ 
                                   fontSize: 12, 
                                   fontWeight: 'bold', 
                                   color: !phone ? '#94A3B8' : 'white' 
                                }}>
                                   {language === 'ar' ? 'إرسال' : 'Send'}
                                </Text>
                              )}
                           </TouchableOpacity>
                        </View>
                     );
                  })}
               </ScrollView>

               <Button 
                 title={language === 'ar' ? 'إغلاق' : 'Close'} 
                 variant="secondary"
                 onPress={() => setShowBulkAssistantModal(false)}
                 style={{ marginTop: 12 }}
               />
            </Card>
         </View>
      </Modal>


    </View>
  );
}

function OrderRow({ order, onUpdate, loading, onReject, t, language, isRTL }: any) {
  const flexRow = isRTL ? 'row-reverse' : 'row';
  const getStatusColor = (s: string) => {
    switch(s) {
      case 'pending': return '#F59E0B';
      case 'confirmed': return '#4F46E5';
      case 'on_the_way': return '#8B5CF6';
      case 'delivered': return '#10B981';
      case 'rejected': return '#EF4444';
      default: return '#64748B';
    }
  };

  const getStatusText = (s: string) => {
    switch(s) {
      case 'pending': return 'قيد الانتظار';
      case 'confirmed': return 'تم تأكيد الاستلام';
      case 'on_the_way': return 'على الطريق';
      case 'delivered': return 'تم التسليم بنجاح';
      case 'rejected': return 'مرفوض';
      default: return '';
    }
  };
  
  return (
    <Card style={styles.orderCard}>
       <View style={[styles.statusLine, { backgroundColor: getStatusColor(order.status) }]} />
       <View style={styles.orderMain}>
          <View style={styles.orderHeaderRow}>
             <View style={[styles.statusBadge, { backgroundColor: getStatusColor(order.status) + '15' }]}>
                <Text style={[styles.statusBadgeText, { color: getStatusColor(order.status) }]}>{t(getStatusText(order.status))}</Text>
             </View>
             <Text style={styles.orderUser}>د. {order.doctorName}</Text>
          </View>

          {order.doctorPhone && (
            <View style={{ flexDirection: flexRow, alignItems: 'center', gap: 4, marginBottom: 4 }}>
               <Phone size={12} color="#64748B" />
               <Text style={{ fontSize: 13, color: '#64748B', fontWeight: '700' }}>{order.doctorPhone}</Text>
            </View>
          )}
          
          <View style={{ marginVertical: 4 }}>
            {order.totals ? (
               Object.entries(order.totals).map(([cur, val]: any) => (
                  <Text key={cur} style={styles.orderPrice}>
                     {val.toLocaleString()} {cur === 'USD' ? '$' : (cur === 'TRY' ? 'TL' : 'ل.س')}
                  </Text>
               ))
            ) : (
               <Text style={styles.orderPrice}>{order.total?.toLocaleString()} ل.س</Text>
            )}
          </View>
          
          <View style={styles.orderLocationRow}>
             <MapPinIcon size={10} color="#94A3B8" />
             <Text style={styles.orderLocationText}>{order.doctorAddress || t('بدون عنوان')}</Text>
          </View>

          {order.rejectReason && (
            <View style={styles.rejectReasonBox}>
               <Text style={styles.rejectReasonText}>{t('سبب الرفض: ')}{order.rejectReason}</Text>
            </View>
          )}

          <View style={styles.orderItemsPreview}>
             {order.items?.map((it: any, i: number) => (
                <Text key={i} style={styles.orderItemBullet}>
                   • {it.name} ({t('الكمية')}: {it.quantity})
                </Text>
             ))}
          </View>
          <Text style={styles.orderDate}>{new Date(order.createdAt).toLocaleDateString(language === 'ar' ? 'ar-SY-u-nu-latn' : 'en-US')}</Text>
       </View>

       <View style={styles.orderActionsVertical}>
          {order.status === 'pending' && (
             <>
               <TouchableOpacity 
                 onPress={() => onUpdate(order.id, 'confirmed')} 
                 style={[styles.actionBtn, styles.confirmedBtn]} 
                 disabled={loading}
                >
                  {loading ? <ActivityIndicator size="small" color="#4F46E5" /> : <Check size={18} color="#4F46E5" />}
                  <Text style={styles.actionBtnTextConfirmed}>{t('تأكيد الاستلام')}</Text>
               </TouchableOpacity>

               <TouchableOpacity 
                 onPress={() => onReject(order)} 
                 style={[styles.actionBtn, styles.rejectedBtn]} 
                 disabled={loading}
                >
                  {loading ? <ActivityIndicator size="small" color="#EF4444" /> : <XCircle size={18} color="#EF4444" />}
                  <Text style={styles.actionBtnTextRejected}>{t('رفض الطلب')}</Text>
               </TouchableOpacity>
             </>
          )}

          {order.status === 'confirmed' && (
             <TouchableOpacity 
               onPress={() => onUpdate(order.id, 'on_the_way')} 
               style={[styles.actionBtn, styles.onWayBtn]} 
               disabled={loading}
              >
                {loading ? <ActivityIndicator size="small" color="white" /> : <Truck size={18} color="white" />}
                <Text style={styles.actionBtnTextOnWay}>{t('على الطريق')}</Text>
             </TouchableOpacity>
          )}

          {order.status === 'on_the_way' && (
            <View style={styles.waitingBadge}>
               <Clock size={14} color="#64748B" />
               <Text style={styles.waitingText}>{t('بانتظار تأكيد الطبيب')}</Text>
            </View>
          )}

          {order.status === 'delivered' && (
            <View style={styles.completedBadge}>
               <CheckCircle2 size={16} color="#10B981" />
               <Text style={styles.completedText}>{t('مكتمل')}</Text>
            </View>
          )}
       </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  flex1: { flex: 1 },
  loadingContainer: { flex: 1, alignItems: 'center', justifyContent: 'center' },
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
    flexDirection: 'row-reverse', 
    alignItems: 'center', 
    justifyContent: 'space-between',
    height: 60,
  },
  iconContainer: { 
    width: 40, 
    height: 40, 
    borderRadius: 12, 
    backgroundColor: '#F1F5F9', 
    alignItems: 'center', 
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  headerTitleContainer: { 
    alignItems: 'flex-end',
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
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginTop: 2,
  },
  scrollContent: { paddingBottom: 100 },
  content: { paddingHorizontal: 20, paddingTop: 16 },
  modeToggle: { flexDirection: 'row-reverse', backgroundColor: '#F1F5F9', borderRadius: 16, padding: 4, marginBottom: 24 },
  modeBtn: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: 12 },
  activeMode: { backgroundColor: 'white', shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 4, elevation: 2 },
  modeText: { fontSize: 12, fontWeight: '700', color: '#64748B' },
  activeModeText: { color: '#4F46E5', fontWeight: '900' },
  searchContainer: { flexDirection: 'row-reverse', alignItems: 'center', backgroundColor: 'white', paddingHorizontal: 12, borderRadius: 16, height: 50, borderWidth: 1, borderColor: '#F1F5F9', gap: 8 },
  searchInput: { flex: 1, textAlign: 'right', fontSize: 13, fontWeight: '700', color: '#1E293B' },
  selectedApptCard: { borderColor: '#4F46E5', borderWidth: 2, backgroundColor: '#F5F7FF' },
  apptList: { gap: 16 },
  orderList: { gap: 12 },
  apptCard: { padding: 0, overflow: 'hidden', flexDirection: 'row-reverse', marginBottom: 12 },
  apptTimeContainer: { width: 90, backgroundColor: '#F8FAFC', padding: 12, alignItems: 'center', justifyContent: 'center', borderLeftWidth: 1, borderLeftColor: '#F1F5F9' },
  apptTimeMain: { fontSize: 18, fontWeight: '900', color: '#4F46E5' },
  apptContent: { flex: 1, padding: 16, flexDirection: 'row-reverse', justifyContent: 'space-between', alignItems: 'center' },
  apptInfo: { alignItems: 'flex-end', flex: 1 },
  apptName: { fontSize: 17, fontWeight: '900', color: '#0F172A' },
  procedureBadge: { backgroundColor: '#EEF2FF', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6, marginTop: 6 },
  procedureText: { fontSize: 11, color: '#4F46E5', fontWeight: '800' },
  apptActions: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  archiveBtn: { width: 48, height: 48, borderRadius: 16, backgroundColor: '#ECFDF5', alignItems: 'center', justifyContent: 'center' },
  unarchiveBtn: { width: 44, height: 44, borderRadius: 12, backgroundColor: '#EEF2FF', alignItems: 'center', justifyContent: 'center' },
  deleteBtn: { width: 44, height: 44, borderRadius: 12, backgroundColor: '#FFF1F2', alignItems: 'center', justifyContent: 'center' },
  dateGroup: { marginBottom: 24 },
  dateHeader: { flexDirection: 'row-reverse', alignItems: 'center', gap: 12, marginBottom: 16 },
  dateHeaderText: { fontSize: 12, fontWeight: '900', color: '#94A3B8', textTransform: 'uppercase' },
  dateLine: { flex: 1, height: 1, backgroundColor: '#F1F5F9' },
  orderCard: { flexDirection: 'row-reverse', padding: 16, alignItems: 'center', position: 'relative', overflow: 'hidden' },
  statusLine: { position: 'absolute', right: 0, top: 0, bottom: 0, width: 4 },
  orderMain: { flex: 1, alignItems: 'flex-end', paddingRight: 12 },
  orderUser: { fontSize: 15, fontWeight: '900', color: '#0F172A' },
  orderPrice: { fontSize: 13, fontWeight: '900', color: '#4F46E5', marginTop: 4 },
  orderDate: { fontSize: 10, color: '#94A3B8', marginTop: 8 },
  orderLocationRow: { flexDirection: 'row-reverse', alignItems: 'center', gap: 4, marginTop: 4 },
  orderLocationText: { fontSize: 11, color: '#64748B', textAlign: 'right' },
  orderItemsPreview: { marginTop: 8, borderTopWidth: 1, borderTopColor: '#F1F5F9', paddingTop: 8, width: '100%' },
  orderItemBullet: { fontSize: 11, color: '#334155', textAlign: 'right', marginBottom: 2 },
  orderActions: { paddingLeft: 12 },
  orderActionsVertical: { paddingLeft: 12, gap: 8, alignItems: 'center' },
  actionBtn: { flexDirection: 'row-reverse', alignItems: 'center', gap: 6, paddingVertical: 8, paddingHorizontal: 12, borderRadius: 10, minWidth: 100 },
  confirmedBtn: { backgroundColor: '#EEF2FF', borderWidth: 1, borderColor: '#4F46E5' },
  rejectedBtn: { backgroundColor: '#FFF1F2', borderWidth: 1, borderColor: '#EF4444' },
  onWayBtn: { backgroundColor: '#8B5CF6' },
  actionBtnTextConfirmed: { fontSize: 10, fontWeight: '900', color: '#4F46E5' },
  actionBtnTextRejected: { fontSize: 10, fontWeight: '900', color: '#EF4444' },
  actionBtnTextOnWay: { fontSize: 10, fontWeight: '900', color: 'white' },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 },
  statusBadgeText: { fontSize: 9, fontWeight: '900' },
  orderHeaderRow: { flexDirection: 'row-reverse', justifyContent: 'space-between', alignItems: 'center', width: '100%' },
  rejectReasonBox: { marginTop: 8, backgroundColor: '#FFF1F2', padding: 8, borderRadius: 8, width: '100%' },
  rejectReasonText: { fontSize: 10, color: '#EF4444', fontWeight: '800', textAlign: 'right' },
  waitingBadge: { flexDirection: 'row-reverse', alignItems: 'center', gap: 4, backgroundColor: '#F8FAFC', padding: 8, borderRadius: 10 },
  waitingText: { fontSize: 10, color: '#64748B', fontWeight: '800' },
  completedBadge: { flexDirection: 'row-reverse', alignItems: 'center', gap: 4, backgroundColor: '#ECFDF5', padding: 8, borderRadius: 10 },
  completedText: { fontSize: 10, color: '#10B981', fontWeight: '800' },
  rejectModal: { width: '90%', padding: 24, alignSelf: 'center', backgroundColor: 'white' },
  reasonInput: { backgroundColor: '#F8FAFC', borderRadius: 12, padding: 16, textAlign: 'right', height: 100, marginTop: 16, borderWidth: 1, borderColor: '#E2E8F0', fontWeight: '800' },
  modalActions: { flexDirection: 'row-reverse', gap: 12, marginTop: 24 },
  modalBtn: { flex: 1, height: 48, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  cancelBtn: { backgroundColor: '#F1F5F9' },
  confirmRejectBtn: { backgroundColor: '#EF4444' },
  cancelBtnText: { color: '#64748B', fontWeight: '900' },
  confirmRejectBtnText: { color: 'white', fontWeight: '900' },
  orderBtnSent: { width: 44, height: 44, borderRadius: 12, backgroundColor: '#4F46E5', alignItems: 'center', justifyContent: 'center' },
  emptyState: { paddingVertical: 80, alignItems: 'center' },
  emptyText: { color: '#CBD5E1', fontWeight: '700', marginTop: 12 },
  fabContainer: { position: 'absolute', bottom: 24, shadowColor: '#4F46E5', shadowOpacity: 0.3, shadowRadius: 10, elevation: 8 },
  fab: { width: 60, height: 60, borderRadius: 20, backgroundColor: '#4F46E5', alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: 'white' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { padding: 24, borderTopLeftRadius: 32, borderTopRightRadius: 32 },
  modalHeader: { flexDirection: 'row-reverse', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 },
  modalTitle: { fontSize: 20, fontWeight: '900', color: '#0F172A' },
  relative: { position: 'relative', marginBottom: 16, overflow: 'visible' },
  suggestionsBox: { 
    position: 'absolute', 
    top: 75, 
    left: 0, 
    right: 0, 
    zIndex: 9999, 
    padding: 4, 
    elevation: 30, 
    shadowColor: '#000', 
    shadowOpacity: 0.5, 
    shadowRadius: 15, 
    shadowOffset: { width: 0, height: 10 },
    backgroundColor: 'white', 
    borderRadius: 20, 
    borderWidth: 1, 
    borderColor: '#E2E8F0' 
  },
  suggestionItem: { flexDirection: 'row-reverse', justifyContent: 'space-between', alignItems: 'center', padding: 14, borderRadius: 16, backgroundColor: '#F8FAFC', marginBottom: 4 },
  suggestionText: { fontSize: 13, fontWeight: '800', color: '#1E293B' },
  dateTimeRow: { flexDirection: 'row-reverse', gap: 12, marginTop: 8 },
  modalContentLarge: { padding: 24, borderTopLeftRadius: 32, borderTopRightRadius: 32, minHeight: '80%' },
  modalDescription: { fontSize: 12, color: '#64748B', textAlign: 'right', marginBottom: 24, lineHeight: 18 },
  consumptionScroll: { flex: 1, marginBottom: 16 },
  emptyConsumption: { alignItems: 'center', paddingVertical: 40, gap: 12 },
  emptyConsumptionText: { fontSize: 12, color: '#94A3B8', textAlign: 'center', fontWeight: '700' },
  consumptionRow: { flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
  consName: { flex: 1, textAlign: 'right', marginRight: 12, fontSize: 14, fontWeight: '700', color: '#1E293B' },
  consQtyActions: { flexDirection: 'row-reverse', alignItems: 'center', gap: 12 },
  consQtyInput: { width: 50, height: 40, backgroundColor: '#F8FAFC', borderRadius: 8, textAlign: 'center', fontWeight: '900', color: '#4F46E5', borderWidth: 1, borderColor: '#E2E8F0', fontSize: 16 },
  consUnit: { fontSize: 10, color: '#94A3B8', fontWeight: '700' },
});
