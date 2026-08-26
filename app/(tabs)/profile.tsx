import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  StatusBar,
  Alert,
  StyleSheet,
  Modal,
  FlatList,
  TextInput,
  Platform,
  RefreshControl,
  BackHandler,
  Linking,
  TouchableWithoutFeedback,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useAuth, getCurrencySymbol } from "../../context/AuthContext";
import { useTranslation } from "../../utils/translations";
import { useTheme } from "../../context/ThemeContext";
import {
  LogOut,
  User,
  Mail,
  Shield,
  BadgeCheck,
  ShieldAlert,
  Clock,
  Activity,
  Settings,
  HelpCircle,
  Sparkles,
  BarChart3,
  ChevronRight,
  ClipboardList,
  Plus,
  Trash2,
  Search,
  X,
  Package,
  MinusCircle,
  PlusCircle,
  Calendar,
  MapPin as MapPinIcon,
  Database,
  RefreshCw,
  CheckCircle2,
  Users,
  ShieldCheck,
  TrendingUp,
  LayoutGrid,
  FlaskConical,
  AlertTriangle,
  UserPlus,
  ChevronUp,
  ChevronDown,
  Sun,
  Moon,
  Phone,
  Building,
} from "lucide-react-native";
import { useRouter } from "expo-router";
import { useIsFocused } from "@react-navigation/native";
import { Image } from "react-native";
import Svg, { Circle, G } from "react-native-svg";
import { Card, Button, Input } from "../../components/UI";
import { SettingsAndBackupModal } from "../../components/modals/BackupRestoreModal";
import { AssistantDoctorModal } from "../../components/modals/AssistantDoctorModal";
import { TreatmentTemplateModal } from "../../components/modals/TreatmentTemplateModal";
import { MyOrdersModal } from "../../components/modals/MyOrdersModal";
import { InventoryMergeModal } from "../../components/modals/InventoryMergeModal";
import { AllTimeDebtorsModal } from "../../components/modals/AllTimeDebtorsModal";
import { AllTimeAssistantsDuesModal } from "../../components/modals/AllTimeAssistantsDuesModal";
import { StatsDetailModal } from "../../components/modals/StatsDetailModal";
import { useData, LabCase } from "../../context/DataContext";
import { BackupService } from "../../services/BackupService";
import {
  collection,
  query,
  where,
  orderBy,
  getDocs,
  updateDoc,
  doc,
} from "firebase/firestore";
import { db } from "../../services/firebase";
import {
  handleFirestoreError,
  OperationType,
} from "../../services/error_handler";
import { triggerOrderStatusNotification } from "../../services/NotificationService";
import DateTimePicker from "../../components/SafeDateTimePicker";
import { calculateFinancials, parseToDate } from "../../utils/finance";

export default function ProfileScreen() {
  const {
    profile,
    logout,
    localCurrency,
    setLocalCurrency,
    language,
    setLanguage,
  } = useAuth();
  const { t, isRTL } = useTranslation(language);
  const router = useRouter();
  const isFocused = useIsFocused();
  const {
    inventory: inventoryItems,
    templates,
    addTemplate,
    deleteTemplate,
    updateTemplate,
    accounts,
    addReceivedOrderItemsWithMapping,
    refreshAll,
    assistants = [],
    addAssistant,
    deleteAssistant,
    updateAssistant,
    expenses = [],
    updateLabCase,
    addExpense,
    cleanOrphanImages,
  } = useData();
  const currencySymbol = getCurrencySymbol(profile, localCurrency);
  const { colors, isDark, themePreference, setThemePreference } = useTheme();

  // Apply dynamic theme colors to the styles object safely
  if ((styles as any).container) (styles as any).container = { ...(styles as any).container, backgroundColor: colors.background };
  if ((styles as any).headerBackground) (styles as any).headerBackground = { ...(styles as any).headerBackground, backgroundColor: isDark ? colors.surface : "#0F172A" };
  if ((styles as any).headerDecoration1) (styles as any).headerDecoration1 = { ...(styles as any).headerDecoration1, backgroundColor: isDark ? "rgba(79, 70, 229, 0.05)" : "rgba(79, 70, 229, 0.2)" };
  if ((styles as any).sectionLabel) (styles as any).sectionLabel = { ...(styles as any).sectionLabel, color: colors.textSecondary };
  if ((styles as any).profileName) (styles as any).profileName = { ...(styles as any).profileName, color: colors.text };
  if ((styles as any).profileRole) (styles as any).profileRole = { ...(styles as any).profileRole, color: colors.textSecondary };
  if ((styles as any).profileEmail) (styles as any).profileEmail = { ...(styles as any).profileEmail, color: colors.textSecondary };
  if ((styles as any).userName) (styles as any).userName = { ...(styles as any).userName, color: colors.text };
  if ((styles as any).modalBg) (styles as any).modalBg = { ...(styles as any).modalBg, backgroundColor: colors.background };
  if ((styles as any).modalHeader) (styles as any).modalHeader = { ...(styles as any).modalHeader, backgroundColor: colors.surface, borderBottomColor: colors.border };
  if ((styles as any).modalTitle) (styles as any).modalTitle = { ...(styles as any).modalTitle, color: colors.text };
  if ((styles as any).materialsTitle) (styles as any).materialsTitle = { ...(styles as any).materialsTitle, color: colors.text };
  if ((styles as any).materialRow) (styles as any).materialRow = { ...(styles as any).materialRow, borderBottomColor: colors.border };
  if ((styles as any).materialName) (styles as any).materialName = { ...(styles as any).materialName, color: colors.text };
  if ((styles as any).qtyBox) (styles as any).qtyBox = { ...(styles as any).qtyBox, backgroundColor: colors.inputBackground, borderColor: colors.border };
  if ((styles as any).pickerTitle) (styles as any).pickerTitle = { ...(styles as any).pickerTitle, color: colors.text };
  if ((styles as any).pickerSearch) (styles as any).pickerSearch = { ...(styles as any).pickerSearch, backgroundColor: colors.inputBackground };
  if ((styles as any).pickerSearchInput) (styles as any).pickerSearchInput = { ...(styles as any).pickerSearchInput, color: colors.text };
  if ((styles as any).pickerItem) (styles as any).pickerItem = { ...(styles as any).pickerItem, borderBottomColor: colors.border };
  if ((styles as any).pickerItemName) (styles as any).pickerItemName = { ...(styles as any).pickerItemName, color: colors.text };
  if ((styles as any).templateMiniTitle) (styles as any).templateMiniTitle = { ...(styles as any).templateMiniTitle, color: colors.text };
  if ((styles as any).statsHeaderTitle) (styles as any).statsHeaderTitle = { ...(styles as any).statsHeaderTitle, color: colors.text };
  if ((styles as any).datePickerBtn) (styles as any).datePickerBtn = { ...(styles as any).datePickerBtn, backgroundColor: colors.inputBackground };
  if ((styles as any).statBox) (styles as any).statBox = { ...(styles as any).statBox, backgroundColor: colors.surface, borderColor: colors.border };
  if ((styles as any).statBoxSmall) (styles as any).statBoxSmall = { ...(styles as any).statBoxSmall, backgroundColor: colors.surface, borderColor: colors.border };
  if ((styles as any).statBoxValue) (styles as any).statBoxValue = { ...(styles as any).statBoxValue, color: colors.text };
  if ((styles as any).statsDetailsCard) (styles as any).statsDetailsCard = { ...(styles as any).statsDetailsCard, backgroundColor: colors.surface, borderColor: colors.border };
  if ((styles as any).statsDetailsTitle) (styles as any).statsDetailsTitle = { ...(styles as any).statsDetailsTitle, color: colors.text };
  if ((styles as any).statsDetailCount) (styles as any).statsDetailCount = { ...(styles as any).statsDetailCount, color: colors.text };
  if ((styles as any).statsDetailDivider) (styles as any).statsDetailDivider = { ...(styles as any).statsDetailDivider, backgroundColor: colors.border };
  if ((styles as any).bottomSheetContent) (styles as any).bottomSheetContent = { ...(styles as any).bottomSheetContent, backgroundColor: colors.surface };
  if ((styles as any).drillName) (styles as any).drillName = { ...(styles as any).drillName, color: colors.text };
  if ((styles as any).drillDownName) (styles as any).drillDownName = { ...(styles as any).drillDownName, color: colors.text };
  if ((styles as any).orderWarehouseInfo) (styles as any).orderWarehouseInfo = { ...(styles as any).orderWarehouseInfo, backgroundColor: colors.inputBackground };
  if ((styles as any).warehouseName) (styles as any).warehouseName = { ...(styles as any).warehouseName, color: colors.text };
  if ((styles as any).orderItems) (styles as any).orderItems = { ...(styles as any).orderItems, borderBottomColor: colors.border };
  if ((styles as any).orderItemText) (styles as any).orderItemText = { ...(styles as any).orderItemText, color: colors.textSecondary };
  if ((styles as any).locationRow) (styles as any).locationRow = { ...(styles as any).locationRow, borderBottomColor: colors.border };
  if ((styles as any).locationText) (styles as any).locationText = { ...(styles as any).locationText, color: colors.text };
  if ((styles as any).filterCard) (styles as any).filterCard = { ...(styles as any).filterCard, backgroundColor: colors.surface, borderColor: colors.border };
  if ((styles as any).filterBox) (styles as any).filterBox = { ...(styles as any).filterBox, backgroundColor: colors.inputBackground, borderColor: colors.border };
  if ((styles as any).filterValue) (styles as any).filterValue = { ...(styles as any).filterValue, color: colors.text };

  // Dynamically update static styles to use language-appropriate flexDirection and alignment formatting
  (styles as any).modalHeader = {
    ...(styles as any).modalHeader,
    flexDirection: isRTL ? "row-reverse" : "row",
  };
  (styles as any).addMaterialBtn = {
    ...(styles as any).addMaterialBtn,
    flexDirection: isRTL ? "row-reverse" : "row",
  };
  (styles as any).qtyBox = {
    ...(styles as any).qtyBox,
    flexDirection: isRTL ? "row-reverse" : "row",
  };
  (styles as any).pickerHeader = {
    ...(styles as any).pickerHeader,
    flexDirection: isRTL ? "row-reverse" : "row",
  };
  (styles as any).pickerSearch = {
    ...(styles as any).pickerSearch,
    flexDirection: isRTL ? "row-reverse" : "row",
  };
  (styles as any).pickerItem = {
    ...(styles as any).pickerItem,
    flexDirection: isRTL ? "row-reverse" : "row",
  };
  (styles as any).headerTitleContainer = {
    ...(styles as any).headerTitleContainer,
    alignItems: isRTL ? "flex-end" : "flex-start",
  };
  (styles as any).sectionHeader = {
    ...(styles as any).sectionHeader,
    flexDirection: isRTL ? "row-reverse" : "row",
    justifyContent: "flex-start",
  };
  (styles as any).detailInfo = {
    ...(styles as any).detailInfo,
    alignItems: isRTL ? "flex-end" : "flex-start",
  };
  (styles as any).detailLabel = {
    ...(styles as any).detailLabel,
    textAlign: isRTL ? "right" : "left",
  };
  (styles as any).detailValue = {
    ...(styles as any).detailValue,
    textAlign: isRTL ? "right" : "left",
  };
  (styles as any).alertTitle = {
    ...(styles as any).alertTitle,
    textAlign: isRTL ? "right" : "left",
  };
  (styles as any).alertDescription = {
    ...(styles as any).alertDescription,
    textAlign: isRTL ? "right" : "left",
  };
  (styles as any).alertLogoutBtn = {
    ...(styles as any).alertLogoutBtn,
    justifyContent: isRTL ? "flex-end" : "flex-start",
  };
  (styles as any).inputLabel = {
    ...(styles as any).inputLabel,
    textAlign: isRTL ? "right" : "left",
  };
  (styles as any).materialName = {
    ...(styles as any).materialName,
    textAlign: isRTL ? "right" : "left",
  };
  (styles as any).pickerSearchInput = {
    ...(styles as any).pickerSearchInput,
    textAlign: isRTL ? "right" : "left",
  };
  (styles as any).statsHeaderTitle = {
    ...(styles as any).statsHeaderTitle,
    textAlign: isRTL ? "right" : "left",
  };
  (styles as any).statsDetailsTitle = {
    ...(styles as any).statsDetailsTitle,
    textAlign: isRTL ? "right" : "left",
  };
  (styles as any).drillInfo = {
    ...(styles as any).drillInfo,
    alignItems: isRTL ? "flex-end" : "flex-start",
  };
  (styles as any).warehouseName = {
    ...(styles as any).warehouseName,
    textAlign: isRTL ? "right" : "left",
  };
  (styles as any).warehousePhone = {
    ...(styles as any).warehousePhone,
    textAlign: isRTL ? "right" : "left",
  };
  (styles as any).statsRow = {
    ...(styles as any).statsRow,
    flexDirection: isRTL ? "row-reverse" : "row",
  };
  (styles as any).materialsHeader = {
    ...(styles as any).materialsHeader,
    flexDirection: isRTL ? "row-reverse" : "row",
  };
  (styles as any).materialRow = {
    ...(styles as any).materialRow,
    flexDirection: isRTL ? "row-reverse" : "row",
  };
  (styles as any).templateMiniHeader = {
    ...(styles as any).templateMiniHeader,
    flexDirection: isRTL ? "row-reverse" : "row",
  };
  (styles as any).dateTimeRow = {
    ...(styles as any).dateTimeRow,
    flexDirection: isRTL ? "row-reverse" : "row",
  };
  (styles as any).statBoxRow = {
    ...(styles as any).statBoxRow,
    flexDirection: isRTL ? "row-reverse" : "row",
  };
  (styles as any).statsDetailItem = {
    ...(styles as any).statsDetailItem,
    flexDirection: isRTL ? "row-reverse" : "row",
  };
  (styles as any).drillDownItem = {
    ...(styles as any).drillDownItem,
    flexDirection: isRTL ? "row-reverse" : "row",
  };
  (styles as any).orderHeaderRow = {
    ...(styles as any).orderHeaderRow,
    flexDirection: isRTL ? "row-reverse" : "row",
  };
  (styles as any).orderFooter = {
    ...(styles as any).orderFooter,
    flexDirection: isRTL ? "row-reverse" : "row",
  };
  (styles as any).locationRow = {
    ...(styles as any).locationRow,
    flexDirection: isRTL ? "row-reverse" : "row",
  };
  (styles as any).orderItemText = {
    ...(styles as any).orderItemText,
    textAlign: isRTL ? "right" : "left",
  };
  (styles as any).locationText = {
    ...(styles as any).locationText,
    textAlign: isRTL ? "right" : "left",
  };
  (styles as any).drillDownTitle = {
    ...(styles as any).drillDownTitle,
    textAlign: isRTL ? "right" : "left",
  };

  (styles as any).detailsCard = {
    ...(styles as any).detailsCard,
    backgroundColor: colors.surface,
    borderColor: colors.border,
  };
  (styles as any).detailValue = {
    ...(styles as any).detailValue,
    color: colors.text,
  };
  (styles as any).detailLabel = {
    ...(styles as any).detailLabel,
    color: isDark ? "#94A3B8" : "#CBD5E1",
  };
  (styles as any).detailItemBorder = {
    ...(styles as any).detailItemBorder,
    borderBottomColor: colors.border,
  };

  // Templates State
  const [showTemplateModal, setShowTemplateModal] = useState(false);
  const [editingTemplateId, setEditingTemplateId] = useState<string | null>(
    null,
  );
  const [newTemplate, setNewTemplate] = useState({
    name: "",
    materials: [] as any[],
    basePrice: 0,
  });
  const [templatePriceText, setTemplatePriceText] = useState("");
  const [templateSessionsText, setTemplateSessionsText] = useState("");
  const [searchMaterial, setSearchMaterial] = useState("");
  const [showMaterialPicker, setShowMaterialPicker] = useState(false);

  // Orders State (for doctor/warehouse)
  const [showOrdersModal, setShowOrdersModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [editProfile, setEditProfile] = useState({
    fullName: "",
    phone: "",
    address: "",
  });
  const [initialProfile, setInitialProfile] = useState({
    fullName: "",
    phone: "",
    address: "",
  });
  const [selectedLocalCurrency, setSelectedLocalCurrency] = useState<
    "SYP" | "USD"
  >("SYP");
  const [selectedLanguage, setSelectedLanguage] = useState<"ar" | "en" | "tr">(
    "ar",
  );
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [isSavingCurrency, setIsSavingCurrency] = useState(false);
  const [isBackingUp, setIsBackingUp] = useState(false);
  const [isRestoring, setIsRestoring] = useState(false);
  const [isCleaningStorage, setIsCleaningStorage] = useState(false);
  const [orderActionLoading, setOrderActionLoading] = useState<string | null>(
    null,
  );
  const [activeOrderForMerge, setActiveOrderForMerge] = useState<any | null>(
    null,
  );
  const [mergeMappings, setMergeMappings] = useState<{
    [key: number]: {
      type: "new" | "merge";
      targetId?: string;
      conversionFactor?: number;
    };
  }>({});
  const [activeItemIndexForPicker, setActiveItemIndexForPicker] = useState<
    number | null
  >(null);
  const [pickerSearchText, setPickerSearchText] = useState("");
  const [myOrders, setMyOrders] = useState<any[]>([]);
  const [whOrders, setWhOrders] = useState<any[]>([]);
  const [statsMode, setStatsMode] = useState(false);
  const [activeStatsTab, setActiveStatsTab] = useState<"financial" | "clinical" | "debts_partners">("financial");

  // Assistant Doctors State
  const [showAssistantsModal, setShowAssistantsModal] = useState(false);
  const [editingAssistantId, setEditingAssistantId] = useState<string | null>(
    null,
  );
  const [assistantForm, setAssistantForm] = useState({
    name: "",
    commission: "",
  });
  const [selectedDrForReport, setSelectedDrForReport] =
    useState<string>("main");
  const [expandedDoctorId, setExpandedDoctorId] = useState<string | null>(null);

  // New States for optimized Doctors Management single-view
  const [showAllTimeDebtorsModal, setShowAllTimeDebtorsModal] = useState(false);
  const [showAllTimeAssistantsDuesModal, setShowAllTimeAssistantsDuesModal] = useState(false);
  const [assistantDuesSearch, setAssistantDuesSearch] = useState("");
  const [debtorsSearch, setDebtorsSearch] = useState("");
  const [showDoctorFormModal, setShowDoctorFormModal] = useState(false);
  const [quickPayDoctorId, setQuickPayDoctorId] = useState<string | null>(null);
  const [quickPayAmount, setQuickPayAmount] = useState<string>("");
  const [quickPayNote, setQuickPayNote] = useState<string>("");

  // Assistant Dates
  const [assistantDates, setAssistantDates] = useState({
    from: new Date(new Date().setMonth(new Date().getMonth() - 1)),
    to: new Date(new Date().setHours(23, 59, 59, 999)),
  });
  const [showAstFromPicker, setShowAstFromPicker] = useState(false);
  const [showAstToPicker, setShowAstToPicker] = useState(false);

  // Central Lab Dashboard States
  const [showLabDashboardModal, setShowLabDashboardModal] = useState(false);
  const [labDashboardFilter, setLabDashboardFilter] = useState<
    "all" | "contacted" | "sent" | "received"
  >("all");
  const [labDashboardSearch, setLabDashboardSearch] = useState("");
  const [editingLabCaseFromDashboard, setEditingLabCaseFromDashboard] =
    useState<{
      accountId: string;
      caseId: string;
      patientName: string;
      caseTitle: string;
      labCase: LabCase;
    } | null>(null);

  // Add Lab Case States
  const [showExpectedDatePicker, setShowExpectedDatePicker] = useState(false);
  const [quickProgressingLabCase, setQuickProgressingLabCase] = useState<{
    accountId: string;
    caseId: string;
    labCase: LabCase;
  } | null>(null);
  const [quickProgressDate, setQuickProgressDate] = useState<Date>(new Date());
  const [showQuickDatePicker, setShowQuickDatePicker] = useState(false);

  const handleQuickProgressLabStatus = async (accountId: string, caseId: string, labCase: LabCase, forceContactedDate?: string) => {
    try {
      let nextStatus: 'contacted' | 'sent' | 'received' = 'contacted';
      let updatedCase = { ...labCase };

      if (labCase.status === 'sent') {
        nextStatus = 'contacted';
        updatedCase.status = nextStatus;
        if (forceContactedDate) {
          updatedCase.expectedDate = forceContactedDate;
        }
      } else if (labCase.status === 'contacted') {
        nextStatus = 'received';
        updatedCase.status = nextStatus;
      } else {
        return; // Already received
      }

      await updateLabCase(accountId, caseId, {
        ...updatedCase,
        updatedAt: Date.now()
      });

      Alert.alert(
        language === 'ar' ? 'تم بنجاح' : 'Success',
        language === 'ar' ? 'تم ترفيع حالة الطلب المخبري بنجاح 🎉' : 'Lab status advanced successfully 🎉'
      );
    } catch (error) {
      Alert.alert(language === 'ar' ? 'خطأ' : 'Error', language === 'ar' ? 'فشل التحديث' : 'Failed to update status');
    }
  };

  const [showAddLabCaseModal, setShowAddLabCaseModal] = useState(false);
  const [addLabPatientSearch, setAddLabPatientSearch] = useState("");
  const [selectedPatientIdForAddLab, setSelectedPatientIdForAddLab] = useState<string>("");
  const [selectedCaseIdForAddLab, setSelectedCaseIdForAddLab] = useState<string>("");
  const [addLabCaseForm, setAddLabCaseForm] = useState({
    labName: "",
    status: "sent" as "contacted" | "sent" | "received",
    expectedDate: "",
    notes: "",
  });

  const handleSaveNewLabCase = async () => {
    if (!selectedPatientIdForAddLab || !selectedCaseIdForAddLab) {
      Alert.alert(
        t("error"),
        language === "ar"
          ? "يرجى اختيار مريض وحالة علاجية أولاً"
          : "Please select a patient and a treatment case first",
      );
      return;
    }
    if (!addLabCaseForm.labName.trim()) {
      Alert.alert(
        t("error"),
        language === "ar"
          ? "يرجى إدخال اسم المختبر"
          : "Please enter lab name",
      );
      return;
    }
    try {
      await updateLabCase(selectedPatientIdForAddLab, selectedCaseIdForAddLab, {
        id: Math.random().toString(36).substring(2, 9),
        labName: addLabCaseForm.labName,
        status: addLabCaseForm.status,
        expectedDate: addLabCaseForm.expectedDate,
        notes: addLabCaseForm.notes,
        updatedAt: Date.now(),
      });

      // Reset fields and close modal
      setShowAddLabCaseModal(false);
      setSelectedPatientIdForAddLab("");
      setSelectedCaseIdForAddLab("");
      setAddLabPatientSearch("");
      setAddLabCaseForm({
        labName: "",
        status: "contacted",
        expectedDate: "",
        notes: "",
      });

      Alert.alert(
        t("success"),
        language === "ar"
          ? "تمت إضافة الحالة المخبرية بنجاح"
          : "Lab case added successfully",
      );
    } catch (err) {
      Alert.alert(
        t("error"),
        language === "ar" ? "فشل إضافة الحالة المخبرية" : "Failed to add lab case",
      );
    }
  };

  const allLabCases = useMemo(() => {
    const list: Array<{
      accountId: string;
      patientName: string;
      caseId: string;
      caseTitle: string;
      labCase: LabCase;
    }> = [];

    accounts.forEach((acc) => {
      if (acc.cases) {
        acc.cases.forEach((c) => {
          if (c.labCase) {
            list.push({
              accountId: acc.id,
              patientName: acc.patientName,
              caseId: c.id,
              caseTitle: c.title,
              labCase: c.labCase,
            });
          }
        });
      }
    });

    return list.sort(
      (a, b) => (b.labCase.updatedAt || 0) - (a.labCase.updatedAt || 0),
    );
  }, [accounts]);

  const filteredLabCases = useMemo(() => {
    return allLabCases.filter((item) => {
      if (
        labDashboardFilter !== "all" &&
        item.labCase.status !== labDashboardFilter
      ) {
        return false;
      }

      if (labDashboardSearch.trim()) {
        const queryStr = labDashboardSearch.toLowerCase();
        const pName = (item.patientName || "").toLowerCase();
        const lName = (item.labCase.labName || "").toLowerCase();
        const cTitle = (item.caseTitle || "").toLowerCase();
        return (
          pName.includes(queryStr) ||
          lName.includes(queryStr) ||
          cTitle.includes(queryStr)
        );
      }

      return true;
    });
  }, [allLabCases, labDashboardFilter, labDashboardSearch]);

  const handleSaveLabCaseFromDashboard = async () => {
    if (!editingLabCaseFromDashboard) return;
    const { accountId, caseId, labCase } = editingLabCaseFromDashboard;
    try {
      if (!labCase.labName.trim()) {
        Alert.alert(
          t("error"),
          language === "ar"
            ? "يرجى إدخال اسم المختبر"
            : "Please enter lab name",
        );
        return;
      }
      await updateLabCase(accountId, caseId, {
        ...labCase,
        updatedAt: Date.now(),
      });
      setEditingLabCaseFromDashboard(null);
      Alert.alert(
        t("success"),
        language === "ar"
          ? "تم تحديث الحالة المخبرية بنجاح"
          : "Lab case updated successfully",
      );
    } catch (err) {
      Alert.alert(
        t("error"),
        language === "ar" ? "فشل التحديث" : "Update failed",
      );
    }
  };

  // Stats Logic
  const [statDates, setStatDates] = useState({
    from: new Date(new Date().setMonth(new Date().getMonth() - 1)),
    to: new Date(new Date().setHours(23, 59, 59, 999)),
  });
  const [showFromPicker, setShowFromPicker] = useState(false);
  const [showToPicker, setShowToPicker] = useState(false);

  const [refreshing, setRefreshing] = useState(false);
  const [showStatsDetail, setShowStatsDetail] = useState<
    | "debtors"
    | "procedures"
    | "collected"
    | "potential"
    | "totalPatients"
    | "activePatients"
    | "completedCases"
    | "doctors"
    | "total_debts_all_time"
    | "assistant_patients"
    | "expense_breakdown"
    | null
  >(null);
  const [adminStats, setAdminStats] = useState<any>(null);

  const fetchAdminOrSuperStats = useCallback(async () => {
    if (!profile) return;
    try {
      if (profile.role === "super_admin") {
        const adminsSnap = await getDocs(
          query(collection(db, "users"), where("role", "==", "admin")),
        );
        const warehousesSnap = await getDocs(
          query(
            collection(db, "users"),
            where("role", "==", "warehouse"),
            where("isApproved", "==", true),
          ),
        );
        const doctorsSnap = await getDocs(
          query(
            collection(db, "users"),
            where("role", "==", "doctor"),
            where("isApproved", "==", true),
          ),
        );
        const allApprovedSnap = await getDocs(
          query(
            collection(db, "users"),
            where("isApproved", "==", true),
            where("role", "in", ["doctor", "warehouse"]),
          ),
        );

        const allApproved = allApprovedSnap.docs.map((d) => ({
          id: d.id,
          ...d.data(),
        }));

        const adminsData = adminsSnap.docs.map((d) => {
          const admin = d.data();
          const adminApprovedUsers = allApproved.filter(
            (u: any) => u.approvedBy === d.id,
          );
          return {
            id: d.id,
            fullName: admin.fullName,
            approvedTotal: adminApprovedUsers.length,
            approvedDoctors: adminApprovedUsers.filter(
              (u: any) => u.role === "doctor",
            ).length,
            approvedWarehouses: adminApprovedUsers.filter(
              (u: any) => u.role === "warehouse",
            ).length,
            details: adminApprovedUsers,
          };
        });

        setAdminStats({
          totalAdmins: adminsSnap.size,
          totalWarehouses: warehousesSnap.size,
          totalDoctors: doctorsSnap.size,
          admins: adminsData,
        });
      } else if (profile.role === "admin") {
        const myApprovals = await getDocs(
          query(
            collection(db, "users"),
            where("approvedBy", "==", profile.uid),
          ),
        );
        const warehousesSnap = await getDocs(
          query(
            collection(db, "users"),
            where("role", "==", "warehouse"),
            where("isApproved", "==", true),
          ),
        );
        const doctorsSnap = await getDocs(
          query(
            collection(db, "users"),
            where("role", "==", "doctor"),
            where("isApproved", "==", true),
          ),
        );

        setAdminStats({
          myApprovals: myApprovals.size,
          myApprovedList: myApprovals.docs.map((d) => ({
            id: d.id,
            ...d.data(),
          })),
          totalWarehouses: warehousesSnap.size,
          totalDoctors: doctorsSnap.size,
        });
      }
    } catch (e) {
      console.error("Error fetching admin or super_admin stats in profile:", e);
    }
  }, [profile]);

  useEffect(() => {
    if (
      statsMode &&
      (profile?.role === "admin" || profile?.role === "super_admin")
    ) {
      fetchAdminOrSuperStats();
    }
  }, [statsMode, profile, fetchAdminOrSuperStats]);

  const allDoctorsFinancials = useMemo(() => {
    if (profile?.role !== "doctor") return [];

    const fin = calculateFinancials(
      accounts,
      expenses,
      assistants,
      assistantDates.from,
      assistantDates.to,
    );

    // Map each doctorsFinancials entry to set localized Main Doctor name
    return fin.doctorsFinancials.map((doc) => {
      if (doc.isMain) {
        return {
          ...doc,
          name:
            language === "ar"
              ? "العيادة (الطبيب الرئيسي)"
              : "Clinic (Primary Doctor)",
        };
      }
      return doc;
    });
  }, [accounts, assistants, expenses, assistantDates, profile?.role, language]);

  const totalClinicSharesFromAssistants = useMemo(() => {
    return allDoctorsFinancials
      .filter((doc: any) => !doc.isMain)
      .reduce((sum: number, doc: any) => sum + Number(doc.ownerCut || 0), 0);
  }, [allDoctorsFinancials]);

  // Pre-compiled all-time statistics (one linear pass, indexed O(1) lookups for ultra-performance)
  const allTimeStats = useMemo(() => {
    let totalPatientDebts = 0;
    const debtorPatientsList: Array<{
      id: string;
      patientName: string;
      patientWhatsapp: string;
      totalDebt: number;
    }> = [];

    // Pre-aggregate expenses by assistantId
    const withdrawalsByAssistant: Record<string, number> = {};
    (expenses || []).forEach((e) => {
      if (e.category === "assistant_payment" && e.assistantId) {
        withdrawalsByAssistant[e.assistantId] = (withdrawalsByAssistant[e.assistantId] || 0) + Number(e.amount || 0);
      }
    });

    // Pre-aggregate earnings by assistantId
    const earningsByAssistant: Record<string, number> = {};
    const assistantMap: Record<string, any> = {};
    (assistants || []).forEach((ast) => {
      earningsByAssistant[ast.id] = 0;
      assistantMap[ast.id] = ast;
    });

    // Single-pass through all accounts & cases
    (accounts || []).forEach((acc) => {
      let accDebt = 0;
      const docId = acc.assignedDoctorId;
      const isMain = !docId || docId === "main";
      const ast = !isMain ? assistantMap[docId] : null;
      const commRate = ast ? Number(ast.commission || 0) : 0;

      (acc.cases || []).forEach((c) => {
        const totalCost = Number(c.totalCost || 0);
        const payments = c.payments || [];
        
        let totalPaidOnCase = 0;
        payments.forEach((p) => {
          const amt = Number(p.amount || 0);
          totalPaidOnCase += amt;
          // Assistant earn split
          if (!isMain && ast) {
            earningsByAssistant[ast.id] = (earningsByAssistant[ast.id] || 0) + amt * (commRate / 100);
          }
        });

        if (c.status === "active" || c.status === "completed") {
          const caseDebt = Math.max(0, totalCost - totalPaidOnCase);
          if (caseDebt > 0) {
            accDebt += caseDebt;
          }
        }
      });

      if (accDebt > 0) {
        debtorPatientsList.push({
          id: acc.id,
          patientName: acc.patientName,
          patientWhatsapp: acc.patientWhatsapp || "",
          totalDebt: accDebt,
        });
        totalPatientDebts += accDebt;
      }
    });

    // Calculate details for each assistant
    let totalAssistantOwed = 0;
    const assistantBalancesList = (assistants || []).map((ast) => {
      const earned = earningsByAssistant[ast.id] || 0;
      const withdrawn = withdrawalsByAssistant[ast.id] || 0;
      const balance = Math.max(0, earned - withdrawn);
      totalAssistantOwed += balance;
      return {
        id: ast.id,
        name: ast.name,
        commission: Number(ast.commission || 0),
        earned,
        withdrawn,
        balance,
      };
    });

    return {
      debtors: {
        total: totalPatientDebts,
        patients: debtorPatientsList.sort((a, b) => b.totalDebt - a.totalDebt),
      },
      assistantDues: {
        total: totalAssistantOwed,
        details: assistantBalancesList.sort((a, b) => b.balance - a.balance),
      },
    };
  }, [accounts, assistants, expenses]);

  // Highly optimized and mathematically precise doctor split & finance calculations
  // Recalculates ONLY when dependencies change, avoiding heavy database load
  const customFinancials = useMemo(() => {
    if (profile?.role !== "doctor") return { clinicOwner: { netCash: 0, debts: 0, totalExpected: 0 }, assistants: [] };

    const fromTime = new Date(assistantDates.from).setHours(0, 0, 0, 0);
    const toTime = new Date(assistantDates.to).setHours(23, 59, 59, 999);

    let clinicNetCash = 0;
    let mainDoctorDebts = 0;

    // Pre-aggregate period withdrawals
    const periodWithdrawalsByAssistant: Record<string, number> = {};
    (expenses || []).forEach((e) => {
      if (e.category === "assistant_payment" && e.assistantId) {
        const expTime = parseToDate(e.date).getTime();
        if (expTime >= fromTime && expTime <= toTime) {
          periodWithdrawalsByAssistant[e.assistantId] = (periodWithdrawalsByAssistant[e.assistantId] || 0) + Number(e.amount || 0);
        }
      }
    });

    // Pre-index assistant details
    const assistantMap: Record<string, any> = {};
    (assistants || []).forEach((ast) => {
      assistantMap[ast.id] = ast;
    });

    // Temporary variables for assistant metrics in period
    const assistantDebtsInPeriod: Record<string, number> = {};

    (accounts || []).forEach((acc) => {
      const docId = acc.assignedDoctorId;
      const isMain = !docId || docId === "main";

      (acc.cases || []).forEach((c) => {
        const caseCreatedTime = parseToDate(c.createdAt).getTime();
        const isCreatedInPeriod = caseCreatedTime >= fromTime && caseCreatedTime <= toTime;

        let totalPaidOnCase = 0;
        let paidInPeriodOnCase = 0;

        (c.payments || []).forEach((p) => {
          const payTime = parseToDate(p.date).getTime();
          const amt = Number(p.amount || 0);
          totalPaidOnCase += amt;
          if (payTime >= fromTime && payTime <= toTime) {
            paidInPeriodOnCase += amt;
          }
        });

        // Add to clinic net cash if payment made in period ( clinic owner receives the full payment amount! )
        if (paidInPeriodOnCase > 0) {
          clinicNetCash += paidInPeriodOnCase;
        }

        // Debt calculation for cases created in period (including active and completed with unpaid balances)
        if ((c.status === "active" || c.status === "completed") && isCreatedInPeriod) {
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

    // Build final assistant list
    const assistantDetails = (assistants || []).map((ast) => {
      const commRate = Number(ast.commission || 0);
      const periodWithdrawn = periodWithdrawalsByAssistant[ast.id] || 0;
      const debts = assistantDebtsInPeriod[ast.id] || 0;

      // Find the cumulative all-time remaining balance for this assistant from allTimeStats
      const allTimeInfo = allTimeStats.assistantDues.details.find(d => d.id === ast.id);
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
  }, [accounts, assistants, expenses, assistantDates, profile?.role, allTimeStats]);

  // Back Button Handling for Android Modals
  useEffect(() => {
    const onBackPress = () => {
      if (!isFocused) return false;

      if (showTemplateModal) {
        setShowTemplateModal(false);
        setShowSettingsModal(true);
        return true;
      }
      if (showOrdersModal) {
        setShowOrdersModal(false);
        setShowSettingsModal(true);
        return true;
      }
      if (showSettingsModal) {
        setShowSettingsModal(false);
        return true;
      }
      if (statsMode) {
        if (showStatsDetail) {
          setShowStatsDetail(null);
        } else {
          setStatsMode(false);
          setShowSettingsModal(true);
        }
        return true;
      }
      if (Platform.OS !== 'web') {
        const mainScreen = (profile?.role === 'admin' || profile?.role === 'super_admin') ? '/(tabs)/approvals' : '/(tabs)';
        router.replace(mainScreen);
        return true;
      }
      return false;
    };

    BackHandler.addEventListener("hardwareBackPress", onBackPress);
    return () =>
      BackHandler.removeEventListener("hardwareBackPress", onBackPress);
  }, [
    showTemplateModal,
    showOrdersModal,
    showSettingsModal,
    statsMode,
    showStatsDetail,
    isFocused,
    profile?.role
  ]);

  const handleAddOrUpdateAssistant = async () => {
    if (!assistantForm.name.trim() || !assistantForm.commission.trim()) {
      Alert.alert(
        language === "ar" ? "خطأ" : "Error",
        language === "ar"
          ? "الرجاء ملء جميع الحقول"
          : "Please fill in all fields",
      );
      return;
    }
    const commission = parseFloat(assistantForm.commission);
    if (isNaN(commission) || commission < 0 || commission > 100) {
      Alert.alert(
        language === "ar" ? "خطأ" : "Error",
        language === "ar"
          ? "يجب أن تكون النسبة المئوية بين 0 و 100"
          : "Commission must be between 0 and 100",
      );
      return;
    }

    try {
      if (editingAssistantId) {
        await updateAssistant(
          editingAssistantId,
          assistantForm.name.trim(),
          commission,
        );
        Alert.alert(
          language === "ar" ? "تم بنجاح" : "Success",
          language === "ar"
            ? "تم تحديث معلومات الطبيب المساعد بنجاح!"
            : "Assistant doctor updated successfully!",
        );
      } else {
        await addAssistant(assistantForm.name.trim(), commission);
        Alert.alert(
          language === "ar" ? "تم بنجاح" : "Success",
          language === "ar"
            ? "تم إضافة الطبيب المساعد بنجاح!"
            : "Assistant doctor added successfully!",
        );
      }
      setAssistantForm({ name: "", commission: "" });
      setEditingAssistantId(null);
      setShowDoctorFormModal(false);
    } catch (e) {
      Alert.alert(
        language === "ar" ? "خطأ" : "Error",
        language === "ar" ? "فشل في حفظ البيانات" : "Failed to save data",
      );
    }
  };

  const handleEditAssistant = (assistant: any) => {
    setEditingAssistantId(assistant.id);
    setAssistantForm({
      name: assistant.name,
      commission: String(assistant.commission),
    });
  };

  const handleDeleteAssistantConfirm = (assistantId: string) => {
    Alert.alert(
      language === "ar" ? "حذف الطبيب المساعد" : "Delete Assistant Doctor",
      language === "ar"
        ? "هل أنت متأكد من حذف هذا الطبيب؟ لن يفقد المرضى المخصصين له ولكن لن يعودوا مخصصين لأي مساعد."
        : "Are you sure you want to delete this doctor? Assigned patients will remain but their assignment will be empty.",
      [
        { text: language === "ar" ? "إلغاء" : "Cancel", style: "cancel" },
        {
          text: language === "ar" ? "حذف" : "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              await deleteAssistant(assistantId);
              if (selectedDrForReport === assistantId) {
                setSelectedDrForReport("main");
              }
              Alert.alert(
                language === "ar" ? "تم بنجاح" : "Success",
                language === "ar"
                  ? "تم حذف الطبيب المساعد"
                  : "Assistant doctor deleted successfully",
              );
            } catch (e) {
              Alert.alert(
                language === "ar" ? "خطأ" : "Error",
                language === "ar" ? "فشل في الحذف" : "Deletion failed",
              );
            }
          },
        },
      ],
    );
  };

  const fetchMyOrders = useCallback(
    async (force = false) => {
      if (!profile || profile.role !== "doctor") return;
      try {
        const CACHE_KEY = `cache_orders_${profile.uid}`;
        const CACHE_DURATION = 24 * 60 * 60 * 1000;

        const cachedStr = await AsyncStorage.getItem(CACHE_KEY);
        if (cachedStr && !force && !refreshing) {
          const { data, timestamp } = JSON.parse(cachedStr);
          if (Date.now() - timestamp < CACHE_DURATION) {
            setMyOrders(data);
            return;
          }
        }

        const q = query(
          collection(db, "orders"),
          where("doctorId", "==", profile.uid),
          orderBy("createdAt", "desc"),
        );
        const snap = await getDocs(q);
        const data = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        setMyOrders(data);
        await AsyncStorage.setItem(
          CACHE_KEY,
          JSON.stringify({ data, timestamp: Date.now() }),
        );
      } catch (e) {
        console.error(e);
      } finally {
        setRefreshing(false);
      }
    },
    [profile, refreshing],
  );

  useEffect(() => {
    if (showOrdersModal) fetchMyOrders();
  }, [showOrdersModal, fetchMyOrders]);

  const fetchWarehouseOrders = useCallback(async () => {
    if (!profile || profile.role !== "warehouse") return;
    try {
      const q = query(
        collection(db, "orders"),
        where("warehouseId", "==", profile.uid),
        orderBy("createdAt", "desc"),
      );
      const snap = await getDocs(q);
      const data = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      setWhOrders(data);
    } catch (e) {
      console.error(e);
    }
  }, [profile]);

  useEffect(() => {
    if (statsMode && profile?.role === "warehouse") fetchWarehouseOrders();
  }, [statsMode, profile, fetchWarehouseOrders]);

  const markOrderReceived = async (orderId: string) => {
    const order = myOrders.find((o) => o.id === orderId);
    if (!order) return;

    Alert.alert(
      language === "ar" ? "تأكيد الاستلام" : "Confirm Receipt",
      language === "ar"
        ? "هل أنت متأكد من استلام هذه الطلبية؟"
        : "Are you sure you have received this order?",
      [
        { text: language === "ar" ? "إلغاء" : "Cancel", style: "cancel" },
        {
          text: language === "ar" ? "تأكيد" : "Confirm",
          onPress: async () => {
            setOrderActionLoading(orderId);
            try {
              await updateDoc(doc(db, "orders", orderId), {
                status: "delivered",
                updatedAt: Date.now(),
              });
              Alert.alert(
                t("success"),
                language === "ar"
                  ? "تم استلام الطلبية بنجاح!"
                  : "Order received successfully!",
              );
              fetchMyOrders(true);
              try {
                await triggerOrderStatusNotification(orderId, "delivered");
              } catch (notifErr) {
                console.error(
                  "[Notification] Failed to trigger delivery notification:",
                  notifErr,
                );
              }
            } catch (e) {
              handleFirestoreError(e, OperationType.WRITE, `orders/${orderId}`);
            } finally {
              setOrderActionLoading(null);
            }
          },
        },
      ],
    );
  };

  const confirmReceiveAndMerge = () => {};

  const calculatedStats = useMemo(() => {
    let totalIncome = 0;
    let totalOwed = 0;
    let newPatients = 0;
    let casesCount = 0;
    let completedCases = 0;
    const procedureStats: { [key: string]: number } = {};
    const debtors: any[] = [];
    const collectedDetails: any[] = [];
    const activeCasePatients: any[] = [];
    const completedCasesList: any[] = [];
    const filteredPatients: any[] = [];

    if (profile?.role === "warehouse") {
      const warehouseStats: any = {
        currencySales: {} as { [key: string]: number },
        orderCount: 0,
        pendingCount: 0,
        deliveredCount: 0,
        rejectedCount: 0,
        doctors: new Set<string>(),
        doctorOrders: {} as { [key: string]: { count: number; name: string } },
        materialSales: {} as {
          [key: string]: { name: string; quantity: number; unit: string };
        },
      };

      whOrders.forEach((o) => {
        const isOrderInRange =
          o.createdAt >= statDates.from.getTime() &&
          o.createdAt <= statDates.to.getTime();
        if (isOrderInRange) {
          if (o.status === "rejected") {
            warehouseStats.rejectedCount++;
            return;
          }

          if (o.doctorId) {
            warehouseStats.doctors.add(o.doctorId);
            const docName = o.doctorName || "Doctor";
            if (!warehouseStats.doctorOrders[o.doctorId]) {
              warehouseStats.doctorOrders[o.doctorId] = {
                count: 0,
                name: docName,
              };
            }
            warehouseStats.doctorOrders[o.doctorId].count++;
          }

          if (o.status === "pending") {
            warehouseStats.pendingCount++;
            warehouseStats.orderCount++;
            return;
          }

          if (o.status === "delivered") {
            warehouseStats.deliveredCount++;
            o.items?.forEach((it: any) => {
              if (!warehouseStats.materialSales[it.name]) {
                warehouseStats.materialSales[it.name] = {
                  name: it.name,
                  quantity: 0,
                  unit: it.unit || "Piece",
                };
              }
              warehouseStats.materialSales[it.name].quantity +=
                it.quantity || 0;
            });
          }

          warehouseStats.orderCount++;

          if (o.totals) {
            Object.entries(o.totals).forEach(([cur, val]) => {
              warehouseStats.currencySales[cur] =
                (warehouseStats.currencySales[cur] || 0) + (val as number);
            });
          } else if (o.total) {
            // Legacy
            warehouseStats.currencySales["SYP"] =
              (warehouseStats.currencySales["SYP"] || 0) + o.total;
          }
        }
      });

      return {
        isWarehouse: true,
        ...warehouseStats,
        doctorCount: warehouseStats.doctors.size,
        doctorOrderList: Object.values(warehouseStats.doctorOrders).sort(
          (a: any, b: any) => b.count - a.count,
        ),
        materialSalesList: Object.values(warehouseStats.materialSales).sort(
          (a: any, b: any) => b.quantity - a.quantity,
        ),
      };
    }

    accounts.forEach((acc) => {
      let hasActiveCase = false;
      let hasAnyCaseInRange = false;

      acc.cases.forEach((c) => {
        const isCaseInRange =
          c.createdAt >= statDates.from.getTime() &&
          c.createdAt <= statDates.to.getTime();
        const paid = c.payments.reduce((s, p) => s + p.amount, 0);
        const debt = Math.max(0, c.totalCost - paid);

        if (isCaseInRange) {
          hasAnyCaseInRange = true;
          totalIncome += paid;
          totalOwed += debt;
          casesCount++;

          if (paid > 0) {
            collectedDetails.push({
              patient: acc.patientName,
              amount: paid,
              case: c.title,
            });
          }

          if (debt > 0) {
            debtors.push({ patient: acc.patientName, debt, case: c.title });
          }

          if (c.status === "completed" || debt <= 0) {
            completedCases++;
            completedCasesList.push({
              patient: acc.patientName,
              case: c.title,
              income: paid,
              debt: debt,
            });
          }
          const procName = c.title || "Procedure";
          procedureStats[procName] = (procedureStats[procName] || 0) + 1;
        }

        if (c.status !== "completed" && debt > 0) {
          hasActiveCase = true;
        }
      });

      if (hasAnyCaseInRange) {
        filteredPatients.push(acc);
      }

      if (hasActiveCase) {
        activeCasePatients.push(acc);
      }

      const accountDate = acc.updatedAt || 0;
      if (
        accountDate >= statDates.from.getTime() &&
        accountDate <= statDates.to.getTime()
      ) {
        newPatients++;
      }
    });

    const topProcedures = Object.entries(procedureStats)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 5);

    const totalPotential = totalIncome + totalOwed;
    const collectionRate =
      totalPotential > 0 ? (totalIncome / totalPotential) * 100 : 0;
    const returnedPatients = accounts.filter(
      (acc) => acc.cases.length > 1,
    ).length;
    const currencySymbol = getCurrencySymbol(profile, localCurrency);

    // Dynamic Period-Based Financial Calculations (Real Cash Flow)
    const fromTime = new Date(statDates.from).setHours(0, 0, 0, 0);
    const toTime = new Date(statDates.to).setHours(23, 59, 59, 999);

    let actualPaymentsPeriod = 0;
    accounts.forEach((acc) => {
      acc.cases.forEach((c) => {
        c.payments.forEach((p) => {
          const payTime = parseToDate(p.date).getTime();
          if (payTime >= fromTime && payTime <= toTime) {
            actualPaymentsPeriod += Number(p.amount || 0);
          }
        });
      });
    });

    let expensesPeriod = 0;
    const categoryBreakdown: { [key: string]: number } = {
      rent: 0,
      salary: 0,
      daily: 0,
      assistant_payment: 0,
      materials: 0,
      other: 0,
    };
    (expenses || []).forEach((e) => {
      const expTime = parseToDate(e.date).getTime();
      if (expTime >= fromTime && expTime <= toTime) {
        const amt = Number(e.amount || 0);
        expensesPeriod += amt;
        if (categoryBreakdown[e.category] !== undefined) {
          categoryBreakdown[e.category] += amt;
        } else {
          categoryBreakdown.other += amt;
        }
      }
    });

    const netProfitPeriod = actualPaymentsPeriod - expensesPeriod;

    // Assistant Patients Calculations
    const assistantPatientsList = accounts.filter(
      (acc) => acc.assignedDoctorId && acc.assignedDoctorId !== "main"
    );
    const assistantPatientsCount = assistantPatientsList.length;

    return {
      totalIncome,
      totalOwed,
      totalPotential,
      currencySymbol,
      totalPatientsCount: accounts.length,
      activePatientsCount: activeCasePatients.length,
      newPatients,
      casesCount,
      completedCases,
      topProcedures,
      debtors: debtors.sort((a, b) => b.debt - a.debt),
      collectedDetails: collectedDetails.sort((a, b) => b.amount - a.amount),
      completedCasesList: completedCasesList.sort(
        (a, b) => b.income - a.income,
      ),
      activePatientsList: activeCasePatients,
      filteredPatientsList: filteredPatients,
      avgIncome: newPatients > 0 ? totalIncome / newPatients : 0,
      collectionRate,
      returnedPatients,
      actualPaymentsPeriod,
      expensesPeriod,
      netProfitPeriod,
      categoryBreakdown,
      assistantPatientsCount,
      assistantPatientsList,
    };
  }, [accounts, statDates, profile, localCurrency, whOrders, expenses]);

  const saveTemplate = async () => {
    if (!newTemplate.name) return;
    const priceNum = parseFloat(templatePriceText) || 0;
    const sessionsNum = parseInt(templateSessionsText) || 0;
    try {
      if (editingTemplateId) {
        await updateTemplate(editingTemplateId, {
          name: newTemplate.name,
          materials: newTemplate.materials,
          basePrice: priceNum,
          expectedSessions: sessionsNum,
        });
      } else {
        await addTemplate({
          name: newTemplate.name,
          materials: newTemplate.materials,
          basePrice: priceNum,
          expectedSessions: sessionsNum,
        });
      }
      setShowTemplateModal(false);
      setShowSettingsModal(true);
      setNewTemplate({ name: "", materials: [], basePrice: 0 });
      setTemplatePriceText("");
      setTemplateSessionsText("");
      setEditingTemplateId(null);
    } catch (e) {
      Alert.alert(t("error"), t("error"));
    }
  };

  const handleUpdateProfile = async () => {
    if (!profile) return;
    setIsSavingProfile(true);
    try {
      await updateDoc(doc(db, "users", profile.uid), {
        fullName: editProfile.fullName,
        phone: editProfile.phone,
        address: editProfile.address,
        updatedAt: Date.now(),
      });
      setShowSettingsModal(false);
      Alert.alert(t("success"), t("success"));
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, `users/${profile.uid}`);
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleSaveLocalCurrency = async () => {
    setIsSavingCurrency(true);
    try {
      if (selectedLocalCurrency !== localCurrency) {
        await setLocalCurrency(selectedLocalCurrency);
      }
      if (selectedLanguage !== language) {
        await setLanguage(selectedLanguage);
      }
      setShowSettingsModal(false);
      Alert.alert(t("success"), t("success"));
    } catch (e) {
      Alert.alert(t("error"), t("error"));
    } finally {
      setIsSavingCurrency(false);
    }
  };

  const handleBackup = async () => {
    if (!profile) return;
    Alert.alert(t("backupSecurity"), t("backupExplanation"), [
      { text: t("backupBtn"), onPress: () => performBackup(false) },
      { text: t("cancel"), style: "cancel" },
    ]);
  };

  const performBackup = async (deleteAfter: boolean) => {
    if (!profile) return;
    setIsBackingUp(true);
    try {
      await BackupService.createBackup(profile.uid, deleteAfter);
      if (deleteAfter) {
        Alert.alert(t("success"), t("success"), [
          { text: t("close"), onPress: () => router.replace("/(auth)/login") },
        ]);
      } else {
        Alert.alert(t("success"), t("success"));
      }
    } catch (e) {
      Alert.alert(t("error"), t("error"));
    } finally {
      setIsBackingUp(false);
    }
  };

  const handleRestore = async () => {
    if (!profile) return;
    Alert.alert(
      language === "ar"
        ? "تنبيه استعادة النسخة الاحتياطية"
        : "Backup Restore Warning",
      language === "ar"
        ? "تنبيه هام جداً: الاستعادة ستقوم بحذف كافة بيانات العيادة الحالية (المواعيد، الطلبيات، مواد المخزن، سجلات وصور المرضى) واستبدالها بالكامل بمحتويات ملف النسخ الاحتياطي. هذه العملية نهائية ولا يمكن التراجع عنها. هل أنت متأكد من رغبتك في المتابعة؟"
        : "Crucial Warning: Restoring will permanently delete all current clinic data (appointments, orders, inventory items, patient records & images) and fully replace them with the backup file content. This action is final and irreversible. Are you sure you want to proceed?",
      [
        { text: language === "ar" ? "إلغاء" : "Cancel", style: "cancel" },
        {
          text:
            language === "ar"
              ? "تأكيد الحذف والاستعادة"
              : "Confirm & Overwrite",
          style: "destructive",
          onPress: async () => {
            setIsRestoring(true);
            try {
              const success = await BackupService.restoreBackup(profile.uid);
              if (success) {
                Alert.alert(
                  language === "ar" ? "تمت الاستعادة بنجاح" : "Success",
                  language === "ar"
                    ? "تم استعادة النسخة الاحتياطية وبدء تشغيل العيادة بالبيانات المستردة بنجاح!"
                    : "The backup has been restored and your clinic restarted with the recovered data!",
                  [
                    {
                      text: language === "ar" ? "الذهاب للرئيسية" : "Go Home",
                      onPress: () => router.replace("/"),
                    },
                  ],
                );
              }
            } catch (e: any) {
              Alert.alert(
                language === "ar" ? "خطأ في الاستعادة" : "Restore Error",
                e.message ||
                  (language === "ar"
                    ? "حدث خطأ غير متوقع أثناء الاستعادة"
                    : "An error occurred during restore"),
              );
            } finally {
              setIsRestoring(false);
            }
          },
        },
      ],
    );
  };

  const handleCleanStorage = async () => {
    Alert.alert(
      language === "ar" ? "تنظيف صور المرضى المهجورة" : "Clean Orphan Images",
      language === "ar"
        ? "سيتم فحص ذاكرة الهاتف ومقارنة الصور المخزنة مع قاعدة البيانات، وحذف جميع الصور القديمة غير المربوطة بمريض لإخلاء مساحة التخزين. هل تريد المتابعة؟"
        : "This will scan device storage, compare saved images with database records, and remove all unlinked orphan images to free space. Do you wish to continue?",
      [
        { text: language === "ar" ? "إلغاء" : "Cancel", style: "cancel" },
        {
          text: language === "ar" ? "بدء التنظيف" : "Start Clean",
          onPress: async () => {
            setIsCleaningStorage(true);
            try {
              const { cleanedCount, freedBytes } = await cleanOrphanImages();
              const freedMB = (freedBytes / (1024 * 1024)).toFixed(2);
              Alert.alert(
                language === "ar" ? "اكتمل التنظيف" : "Clean Completed",
                language === "ar"
                  ? `تم حذف ${cleanedCount} صورة مهجورة، وتوفير مساحة ${freedMB} ميجابايت.`
                  : `Successfully deleted ${cleanedCount} orphan images and freed ${freedMB} MB.`
              );
            } catch (e) {
              console.error("Error cleaning storage:", e);
              Alert.alert(
                language === "ar" ? "خطأ" : "Error",
                language === "ar" ? "حدث خطأ أثناء تنظيف الذاكرة" : "Failed to clean storage"
              );
            } finally {
              setIsCleaningStorage(false);
            }
          },
        },
      ]
    );
  };

  useEffect(() => {
    if (showSettingsModal && profile) {
      const p = {
        fullName: profile.fullName || "",
        phone: profile.phone || "",
        address: profile.address || "",
      } as any;
      setEditProfile(p);
      setInitialProfile(p);
      setSelectedLocalCurrency(localCurrency);
      setSelectedLanguage(language);
    }
  }, [showSettingsModal, profile, localCurrency, language]);

  const isProfileDirty = useMemo(() => {
    return (
      editProfile.fullName !== initialProfile.fullName ||
      editProfile.phone !== initialProfile.phone ||
      editProfile.address !== initialProfile.address
    );
  }, [editProfile, initialProfile]);

  const isCurrencyDirty = useMemo(() => {
    return (
      selectedLocalCurrency !== localCurrency || selectedLanguage !== language
    );
  }, [selectedLocalCurrency, localCurrency, selectedLanguage, language]);

  const handleDeleteTemplate = async (id: string) => {
    Alert.alert(t("deleteKey"), t("confirm"), [
      { text: t("cancel") },
      {
        text: t("deleteKey"),
        style: "destructive",
        onPress: async () => await deleteTemplate(id),
      },
    ]);
  };

  const handleEditTemplate = (tmp: any) => {
    setEditingTemplateId(tmp.id);
    setNewTemplate({
      name: tmp.name,
      materials: tmp.materials
        ? tmp.materials.map((m: any) => ({
            id: m.id,
            name: m.name,
            unit: m.unit,
            defaultQty: m.defaultQty,
          }))
        : [],
      basePrice: tmp.basePrice || 0,
    });
    setTemplatePriceText(tmp.basePrice ? tmp.basePrice.toString() : "");
    setTemplateSessionsText(
      tmp.expectedSessions ? tmp.expectedSessions.toString() : "",
    );
    setShowSettingsModal(false);
    setShowTemplateModal(true);
  };

  const addMaterialToTemplate = (item: any) => {
    if (newTemplate.materials.find((m) => m.id === item.id)) return;
    setNewTemplate({
      ...newTemplate,
      materials: [
        ...newTemplate.materials,
        { id: item.id, name: item.name, unit: item.unit, defaultQty: 1 },
      ],
    });
    setShowMaterialPicker(false);
  };

  if (!profile) return null;

  const handleLogout = async () => {
    Alert.alert(t("logout"), t("logoutConfirm"), [
      { text: t("cancel"), style: "cancel" },
      {
        text: t("logoutBtn"),
        onPress: async () => {
          await logout();
          router.replace("/(auth)/login");
        },
      },
    ]);
  };

  const roleColor = (() => {
    switch (profile.role) {
      case "super_admin":
        return "#4F46E5";
      case "admin":
        return "#F59E0B";
      case "doctor":
        return "#10B981";
      case "warehouse":
        return "#8B5CF6";
      default:
        return "#6B7280";
    }
  })();

  const getRoleLabel = (r: string) => {
    switch (r) {
      case "super_admin":
        return t("roleSuperAdmin");
      case "admin":
        return t("roleAdmin");
      case "doctor":
        return t("roleDoctor");
      case "warehouse":
        return t("roleWarehouse");
      default:
        return r;
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      {/* Dynamic Header */}
      <View style={styles.headerBackground} pointerEvents="none">
        <Image
          source={{
            uri: "https://images.unsplash.com/photo-1629909613654-28e377c37b09?w=1200&q=80",
          }}
          style={StyleSheet.absoluteFill}
          blurRadius={5}
        />
        <View
          style={{
            ...StyleSheet.absoluteFillObject,
            backgroundColor: "rgba(79, 70, 229, 0.7)",
          }}
        />

        <View style={styles.headerDecoration1} />
        <View style={styles.headerDecoration2} />

        <SafeAreaView>
          <View style={[styles.headerTop, { flexDirection: isRTL ? "row-reverse" : "row", justifyContent: "space-between", alignItems: "center" }]}>
            <View style={styles.headerTitleContainer}>
              <Text style={styles.headerTitle}>{t("profileTitle")}</Text>
              <View style={styles.badgeRow}>
                <Text style={styles.badgeText}>Account Details</Text>
                <Sparkles size={8} color="white" />
              </View>
            </View>
            <TouchableOpacity
              onPress={() => setThemePreference(isDark ? "light" : "dark")}
              style={{
                paddingHorizontal: 12,
                paddingVertical: 6,
                borderRadius: 20,
                backgroundColor: "rgba(255, 255, 255, 0.25)",
                flexDirection: "row",
                alignItems: "center",
                gap: 6,
              }}
            >
              {isDark ? <Sun size={16} color="#FEF08A" /> : <Moon size={16} color="#FFFFFF" />}
              <Text style={{ color: "white", fontSize: 12, fontWeight: "700" }}>
                {isDark ? (language === "ar" ? "نهاري" : "Light") : (language === "ar" ? "مظلم" : "Dark")}
              </Text>
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      </View>

      <ScrollView
        style={styles.flex1}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <View style={styles.content}>
          {/* Hero Profile Card */}
          <Card style={styles.profileCard}>
            <View style={styles.avatarContainer}>
              <View style={styles.avatarInner}>
                <Image
                  source={{
                    uri: `https://ui-avatars.com/api/?name=${encodeURIComponent(profile?.fullName || profile?.doctorName || "User")}&background=4F46E5&color=fff&size=200&bold=true`,
                  }}
                  style={{ width: "100%", height: "100%" }}
                />
              </View>
              <View style={styles.verificationBadge}>
                <BadgeCheck size={14} color="white" />
              </View>
            </View>

            <View style={styles.userInfo}>
              <Text style={styles.userName}>{profile.fullName || profile.doctorName || "User"}</Text>

              <View style={{ gap: 4, marginTop: 4, alignItems: isRTL ? "flex-end" : "flex-start" }}>
                {!!profile.email && (
                  <View style={{ flexDirection: isRTL ? "row-reverse" : "row", alignItems: "center", gap: 6 }}>
                    <Mail size={13} color="#64748B" />
                    <Text style={{ fontSize: 13, color: "#64748B", fontWeight: "600" }}>{profile.email}</Text>
                  </View>
                )}
                {(!!profile.phone || !!(profile as any).phoneNumber) && (
                  <View style={{ flexDirection: isRTL ? "row-reverse" : "row", alignItems: "center", gap: 6 }}>
                    <Phone size={13} color="#64748B" />
                    <Text style={{ fontSize: 13, color: "#64748B", fontWeight: "600" }}>{profile.phone || (profile as any).phoneNumber}</Text>
                  </View>
                )}
                {!!(profile as any).clinicName && (
                  <View style={{ flexDirection: isRTL ? "row-reverse" : "row", alignItems: "center", gap: 6 }}>
                    <Building size={13} color="#64748B" />
                    <Text style={{ fontSize: 13, color: "#64748B", fontWeight: "600" }}>{(profile as any).clinicName}</Text>
                  </View>
                )}
                {profile.role === "warehouse" && !!profile.address && (
                  <View style={{ flexDirection: isRTL ? "row-reverse" : "row", alignItems: "center", gap: 6 }}>
                    <MapPinIcon size={13} color="#64748B" />
                    <Text style={{ fontSize: 13, color: "#64748B", fontWeight: "600" }}>{profile.address}</Text>
                  </View>
                )}
              </View>

              <View style={styles.authBadge}>
                <Text style={styles.authBadgeText}>Authenticated User</Text>
              </View>

              <View
                style={[
                  styles.roleBadge,
                  {
                    backgroundColor: `${roleColor}15`,
                    borderColor: `${roleColor}20`,
                  },
                ]}
              >
                <Text style={[styles.roleBadgeText, { color: roleColor }]}>
                  {getRoleLabel(profile.role)}
                </Text>
              </View>
            </View>

            <View
              style={[
                styles.statsRow,
                { flexDirection: isRTL ? "row-reverse" : "row" },
              ]}
            >
              {profile.role === "doctor" ? (
                <>
                  <StatItem
                    icon={Users}
                    label={
                      language === "ar" ? "إدارة الأطباء 👥" : "Manage Docs 👥"
                    }
                    value={
                      assistants.length > 0
                        ? `${assistants.length} ${language === "ar" ? "أطباء" : "docs"}`
                        : language === "ar"
                          ? "إدارة"
                          : "Manage"
                    }
                    color="#10B981"
                    onPress={() => {
                      setShowAssistantsModal(true);
                    }}
                  />
                  <View style={styles.statsDivider} />
                  <StatItem
                    icon={Settings}
                    label={language === "ar" ? "الإعدادات ⚙️" : "Settings ⚙️"}
                    value={language === "ar" ? "تعديل" : "Edit"}
                    color="#4F46E5"
                    onPress={() => setShowSettingsModal(true)}
                  />
                  <View style={styles.statsDivider} />
                  <StatItem
                    icon={FlaskConical}
                    label={
                      language === "ar" ? "الحالات المخبرية 🔬" : "Lab Cases 🔬"
                    }
                    value={
                      allLabCases.length > 0
                        ? `${allLabCases.length} ${language === "ar" ? "حالات" : "cases"}`
                        : language === "ar"
                          ? "عرض"
                          : "View"
                    }
                    color="#D97706"
                    onPress={() => setShowLabDashboardModal(true)}
                  />
                </>
              ) : (
                <>
                  <StatItem
                    icon={Clock}
                    label={t("lastLogin")}
                    value={t("now")}
                    color="#4F46E5"
                  />
                  <View style={styles.statsDivider} />
                  <StatItem
                    icon={Settings}
                    label={t("displayStyle")}
                    value={t("edit")}
                    color="#4F46E5"
                    onPress={() => setShowSettingsModal(true)}
                  />
                  <View style={styles.statsDivider} />
                  <StatItem
                    icon={Activity}
                    label={t("activity")}
                    value={t("activeStatus")}
                    color="#10B981"
                  />
                </>
              )}
            </View>
          </Card>

          {/* Verification Status */}
          {!profile.isApproved && profile.role !== "super_admin" && (
            <View style={styles.alertBox}>
              <View style={styles.alertIconContainer}>
                <ShieldAlert size={24} color="#D97706" />
              </View>
              <View style={styles.flex1}>
                <Text style={styles.alertTitle}>{t("accountUnderReview")}</Text>
                <Text style={styles.alertDescription}>
                  {t("accountUnderReviewDesc")}
                </Text>
                <TouchableOpacity
                  onPress={handleLogout}
                  style={styles.alertLogoutBtn}
                >
                  <Text style={styles.alertLogoutText}>{t("backToLogin")}</Text>
                  <LogOut size={12} color="#D97706" />
                </TouchableOpacity>
              </View>
            </View>
          )}

          {/* Logout Action */}
          <View style={styles.footer}>
            <Button
              title={t("logout")}
              variant="secondary"
              icon={LogOut}
              onPress={handleLogout}
            />
            {/* Branding */}
            <View style={styles.branding}>
              <View style={styles.brandingDivider} />
              <Text style={styles.brandingText}>
                DentoApp Professional System{"\n"}Version 2.3.1 (Stable)
              </Text>
            </View>
          </View>
        </View>
      </ScrollView>

      <SettingsAndBackupModal
        visible={showSettingsModal}
        onClose={() => setShowSettingsModal(false)}
        language={language}
        setLanguage={setLanguage}
        localCurrency={localCurrency}
        setLocalCurrency={setLocalCurrency}
        onOpenTemplates={() => setShowTemplateModal(true)}
        onOpenStats={() => setStatsMode(true)}
        onSaveProfile={async (pData) => {
          if (!profile?.uid) return;
          try {
            const ref = doc(db, "users", profile.uid);
            const updatedFullName = (pData.doctorName || "").trim() || (pData.clinicName || "").trim() || profile.fullName || "User";
            await updateDoc(ref, {
              clinicName: (pData.clinicName || "").trim(),
              doctorName: (pData.doctorName || "").trim(),
              fullName: updatedFullName,
              name: updatedFullName,
              phone: (pData.phoneNumber || "").trim(),
              phoneNumber: (pData.phoneNumber || "").trim(),
              role: pData.role || profile.role,
              currency: pData.currency || localCurrency,
              language: pData.language || language,
              updatedAt: Date.now(),
            });
            if (pData.currency) await setLocalCurrency(pData.currency);
            if (pData.language) await setLanguage(pData.language);
          } catch (e) {
            console.error("Failed to update profile:", e);
          }
        }}
      />

      <AssistantDoctorModal
        visible={showAssistantsModal}
        onClose={() => setShowAssistantsModal(false)}
        language={language}
        currencySymbol={currencySymbol}
        allTimeStats={allTimeStats}
        customFinancials={customFinancials}
        assistantDates={assistantDates}
        setAssistantDates={setAssistantDates}
        onOpenDebtorsModal={() => {
          setDebtorsSearch("");
          setShowAllTimeDebtorsModal(true);
        }}
        onOpenAssistantDuesModal={() => {
          setAssistantDuesSearch("");
          setShowAllTimeAssistantsDuesModal(true);
        }}
      />


      <AllTimeDebtorsModal
        visible={showAllTimeDebtorsModal}
        onClose={() => setShowAllTimeDebtorsModal(false)}
        allTimeStats={allTimeStats}
        currencySymbol={currencySymbol}
        language={language}
        isRTL={isRTL}
      />

      <AllTimeAssistantsDuesModal
        visible={showAllTimeAssistantsDuesModal}
        onClose={() => setShowAllTimeAssistantsDuesModal(false)}
        allTimeStats={allTimeStats}
        currencySymbol={currencySymbol}
        language={language}
        isRTL={isRTL}
      />



      <TreatmentTemplateModal
        visible={showTemplateModal}
        onClose={() => {
          setShowTemplateModal(false);
          setShowSettingsModal(true);
        }}
        language={language}
        currencySymbol={currencySymbol}
      />

      {/* Material Picker Modal */}
      <Modal
        visible={showMaterialPicker}
        transparent
        animationType="fade"
        onRequestClose={() => setShowMaterialPicker(false)}
      >
        <View style={styles.pickerOverlay}>
          <Card style={styles.pickerContent}>
            <View
              style={[
                styles.pickerHeader,
                { flexDirection: isRTL ? "row-reverse" : "row" },
              ]}
            >
              <TouchableOpacity onPress={() => setShowMaterialPicker(false)}>
                <X size={20} color="#64748B" />
              </TouchableOpacity>
              <Text style={styles.pickerTitle}>
                {t("chooseMaterialFromStock")}
              </Text>
            </View>
            <View
              style={[
                styles.pickerSearch,
                { flexDirection: isRTL ? "row-reverse" : "row" },
              ]}
            >
              <Search size={16} color="#94A3B8" />
              <TextInput
                placeholder={t("searchMaterialPlaceholder")}
                style={[
                  styles.pickerSearchInput,
                  { textAlign: isRTL ? "right" : "left" },
                ]}
                value={searchMaterial}
                onChangeText={setSearchMaterial}
              />
            </View>
            <FlatList
              data={inventoryItems.filter((i) =>
                i.name.toLowerCase().includes(searchMaterial.toLowerCase()),
              )}
              keyExtractor={(i) => i.id}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={[
                    styles.pickerItem,
                    { flexDirection: isRTL ? "row-reverse" : "row" },
                  ]}
                  onPress={() => addMaterialToTemplate(item)}
                >
                  <Text style={styles.pickerItemUnit}>
                    {item.quantity} {item.unit || t("unitPiece")}
                  </Text>
                  <Text
                    style={[
                      styles.pickerItemName,
                      { textAlign: isRTL ? "right" : "left", flex: 1 },
                    ]}
                  >
                    {item.name}
                  </Text>
                </TouchableOpacity>
              )}
              style={{ maxHeight: 300 }}
            />
          </Card>
        </View>
      </Modal>

      {/* Stats Modal Improved */}
      <Modal
        visible={statsMode}
        animationType="slide"
        onRequestClose={() => {
          if (showStatsDetail) setShowStatsDetail(null);
          else {
            setStatsMode(false);
            setShowSettingsModal(true);
          }
        }}
      >
        <SafeAreaView style={styles.modalBg}>
          <View style={styles.modalHeader}>
            <TouchableOpacity
              onPress={() => {
                if (showStatsDetail) setShowStatsDetail(null);
                else {
                  setStatsMode(false);
                  setShowSettingsModal(true);
                }
              }}
            >
              <X size={24} color="#64748B" />
            </TouchableOpacity>
            <Text style={styles.modalTitle}>{t("financialAnalysisTitle")}</Text>
          </View>

          <ScrollView
            style={styles.flex1}
            contentContainerStyle={styles.modalPadding}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={() => {
                  setRefreshing(true);
                  if (profile?.role === "warehouse") fetchWarehouseOrders();
                  if (
                    profile?.role === "admin" ||
                    profile?.role === "super_admin"
                  )
                    fetchAdminOrSuperStats();
                  setTimeout(() => setRefreshing(false), 1000);
                }}
                colors={["#4F46E5"]}
              />
            }
          >
            {/* Date Range Picker inside Statistics overlay */}
            <Card style={styles.filterCard}>
              <Text
                style={[
                  styles.filterTitle,
                  { textAlign: isRTL ? "right" : "left" },
                ]}
              >
                {t("تحديد الفترة")}
              </Text>
              <View
                style={[
                  styles.filterRow,
                  { flexDirection: isRTL ? "row-reverse" : "row" },
                ]}
              >
                <TouchableOpacity
                  onPress={() => setShowFromPicker(true)}
                  style={styles.filterBox}
                >
                  <Text style={styles.filterLabel}>{t("من تاريخ")}</Text>
                  <Text style={styles.filterValue}>
                    {statDates.from.toLocaleDateString(
                      language === "ar"
                        ? "ar-SY"
                        : language === "tr"
                          ? "tr-TR"
                          : "en-US",
                    )}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => setShowToPicker(true)}
                  style={styles.filterBox}
                >
                  <Text style={styles.filterLabel}>{t("إلى تاريخ")}</Text>
                  <Text style={styles.filterValue}>
                    {statDates.to.toLocaleDateString(
                      language === "ar"
                        ? "ar-SY"
                        : language === "tr"
                          ? "tr-TR"
                          : "en-US",
                    )}
                  </Text>
                </TouchableOpacity>
              </View>
              {showFromPicker && (
                <DateTimePicker
                  value={statDates.from}
                  mode="date"
                  display="spinner"
                  onChange={(e, d) => {
                    setShowFromPicker(Platform.OS === "ios");
                    if (d) setStatDates((prev) => ({ ...prev, from: d }));
                  }}
                />
              )}
              {showToPicker && (
                <DateTimePicker
                  value={statDates.to}
                  mode="date"
                  display="spinner"
                  onChange={(e, d) => {
                    setShowToPicker(Platform.OS === "ios");
                    if (d) setStatDates((prev) => ({ ...prev, to: d }));
                  }}
                />
              )}
            </Card>

            <Card style={styles.padding24}>
              <Text
                style={[
                  styles.statsHeaderTitle,
                  { textAlign: isRTL ? "right" : "left" },
                ]}
              >
                {profile?.role === "super_admin"
                  ? language === "ar"
                    ? "إحصائيات الإدارة والمدراء"
                    : language === "tr"
                      ? "Sistem ve Yönetici İstatistikleri"
                      : "System & Admin Stats"
                  : profile?.role === "admin"
                    ? language === "ar"
                      ? "موافقاتي وإحصائيات النظام"
                      : language === "tr"
                        ? "Onaylarım ve Sistem İstatistikleri"
                        : "My Approvals & System Stats"
                    : profile?.role === "warehouse"
                      ? t("warehouseActivity")
                      : t("performanceTitle")}
              </Text>

              {profile?.role === "super_admin" ? (
                <View style={styles.statsGrid}>
                  <TouchableOpacity
                    style={styles.statBox}
                    onPress={() => setShowStatsDetail("collected")}
                  >
                    <Text
                      style={[
                        styles.statBoxLabel,
                        { textAlign: isRTL ? "right" : "left" },
                      ]}
                    >
                      {language === "ar"
                        ? "مدراء النظام"
                        : language === "tr"
                          ? "Sistem Yöneticileri"
                          : "System Admins"}
                    </Text>
                    <Text
                      style={[
                        styles.statBoxValue,
                        {
                          color: "#4F46E5",
                          fontSize: 18,
                          textAlign: isRTL ? "right" : "left",
                        },
                      ]}
                    >
                      {adminStats?.totalAdmins || 0}
                    </Text>
                    <Text
                      style={{
                        fontSize: 9,
                        color: "#94A3B8",
                        marginTop: 4,
                        textAlign: isRTL ? "right" : "left",
                      }}
                    >
                      {language === "ar"
                        ? "انقر لعرض قائمة مدراء النظام بالتفصيل"
                        : language === "tr"
                          ? "Sistem yöneticilerinin detaylı listesini görüntülemek için tıklayın"
                          : "Click to view the system administrators detailed list"}
                    </Text>
                  </TouchableOpacity>

                  <View
                    style={[
                      styles.statBoxRow,
                      { flexDirection: isRTL ? "row-reverse" : "row" },
                    ]}
                  >
                    <TouchableOpacity
                      style={[styles.statBoxSmall, { flex: 1 }]}
                      onPress={() => setShowStatsDetail("potential")}
                    >
                      <Text style={styles.statBoxLabel}>
                        {language === "ar"
                          ? "مستودعات فعالة"
                          : language === "tr"
                            ? "Aktif Depolar"
                            : "Active Warehouses"}
                      </Text>
                      <Text style={styles.statBoxValue}>
                        {adminStats?.totalWarehouses || 0}
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.statBoxSmall, { flex: 1 }]}
                      onPress={() => setShowStatsDetail("doctors")}
                    >
                      <Text style={styles.statBoxLabel}>
                        {language === "ar"
                          ? "أطباء مفعلين"
                          : language === "tr"
                            ? "Onaylı Doktorlar"
                            : "Approved Doctors"}
                      </Text>
                      <Text style={styles.statBoxValue}>
                        {adminStats?.totalDoctors || 0}
                      </Text>
                    </TouchableOpacity>
                  </View>

                  {adminStats?.admins && adminStats.admins.length > 0 && (
                    <View style={{ marginTop: 16, width: "100%" }}>
                      <Text
                        style={[
                          styles.statsDetailsTitle,
                          {
                            marginBottom: 8,
                            fontSize: 13,
                            textAlign: isRTL ? "right" : "left",
                          },
                        ]}
                      >
                        {language === "ar"
                          ? "مستويات تفعيل مدراء النظام"
                          : language === "tr"
                            ? "Yöneticilerin Onay Dağılımı"
                            : "Admins Approval Distribution"}
                      </Text>
                      {adminStats.admins.map((adm: any) => (
                        <View
                          key={adm.id}
                          style={{
                            backgroundColor: "#F8FAFC",
                            padding: 12,
                            borderRadius: 12,
                            marginBottom: 8,
                            borderWidth: 1,
                            borderColor: "#F1F5F9",
                          }}
                        >
                          <Text
                            style={{
                              fontSize: 13,
                              fontWeight: "bold",
                              color: "#0F172A",
                              textAlign: isRTL ? "right" : "left",
                            }}
                          >
                            {adm.fullName}
                          </Text>
                          <Text
                            style={{
                              fontSize: 11,
                              color: "#64748B",
                              marginTop: 2,
                              textAlign: isRTL ? "right" : "left",
                            }}
                          >
                            {language === "ar"
                              ? "مستودع"
                              : language === "tr"
                                ? "Depo"
                                : "Warehouse"}{" "}
                            {adm.approvedWarehouses} |{" "}
                            {language === "ar"
                              ? "طبيب"
                              : language === "tr"
                                ? "Doktor"
                                : "Doctor"}{" "}
                            {adm.approvedDoctors}
                          </Text>
                        </View>
                      ))}
                    </View>
                  )}
                </View>
              ) : profile?.role === "admin" ? (
                <View style={styles.statsGrid}>
                  <TouchableOpacity
                    style={styles.statBox}
                    onPress={() => setShowStatsDetail("collected")}
                  >
                    <Text
                      style={[
                        styles.statBoxLabel,
                        { textAlign: isRTL ? "right" : "left" },
                      ]}
                    >
                      {language === "ar"
                        ? "موافقاتي"
                        : language === "tr"
                          ? "Onaylarım"
                          : "My Approvals"}
                    </Text>
                    <Text
                      style={[
                        styles.statBoxValue,
                        {
                          color: "#10B981",
                          fontSize: 18,
                          textAlign: isRTL ? "right" : "left",
                        },
                      ]}
                    >
                      {adminStats?.myApprovals || 0}
                    </Text>
                    <Text
                      style={{
                        fontSize: 9,
                        color: "#94A3B8",
                        marginTop: 4,
                        textAlign: isRTL ? "right" : "left",
                      }}
                    >
                      {language === "ar"
                        ? "انقر لعرض قائمة الموافقات المعتمدة من قبلك بالتفصيل"
                        : language === "tr"
                          ? "Sizin tarafınızdan onaylanan hesap detaylarını görmek için tıklayın"
                          : "Click to see the list of accounts approved by you in detail"}
                    </Text>
                  </TouchableOpacity>

                  <View
                    style={[
                      styles.statBoxRow,
                      { flexDirection: isRTL ? "row-reverse" : "row" },
                    ]}
                  >
                    <TouchableOpacity
                      style={[styles.statBoxSmall, { flex: 1 }]}
                      onPress={() => setShowStatsDetail("potential")}
                    >
                      <Text style={styles.statBoxLabel}>
                        {language === "ar"
                          ? "إجمالي المستودعات"
                          : language === "tr"
                            ? "Toplam Depolar"
                            : "Total Warehouses"}
                      </Text>
                      <Text style={styles.statBoxValue}>
                        {adminStats?.totalWarehouses || 0}
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.statBoxSmall, { flex: 1 }]}
                      onPress={() => setShowStatsDetail("doctors")}
                    >
                      <Text style={styles.statBoxLabel}>
                        {language === "ar"
                          ? "إجمالي الأطباء"
                          : language === "tr"
                            ? "Toplam Doktorlar"
                            : "Total Doctors"}
                      </Text>
                      <Text style={styles.statBoxValue}>
                        {adminStats?.totalDoctors || 0}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ) : profile?.role === "warehouse" ? (
                <View style={styles.statsGrid}>
                  <TouchableOpacity
                    style={styles.statBox}
                    onPress={() => setShowStatsDetail("totalPatients")}
                  >
                    <Text
                      style={[
                        styles.statBoxLabel,
                        { textAlign: isRTL ? "right" : "left" },
                      ]}
                    >
                      {t("totalConfirmedSales")}
                    </Text>
                    {Object.entries(calculatedStats.currencySales || {}).map(
                      ([cur, val]: any) => (
                        <Text
                          key={cur}
                          style={[
                            styles.statBoxValue,
                            {
                              color: "#4F46E5",
                              fontSize: 18,
                              textAlign: isRTL ? "right" : "left",
                            },
                          ]}
                        >
                          {val.toLocaleString()}{" "}
                          {cur === "USD"
                            ? "$"
                            : cur === "TRY"
                              ? "TL"
                              : t("currencySyp")}
                        </Text>
                      ),
                    )}
                    {Object.keys(calculatedStats.currencySales || {}).length ===
                      0 && (
                      <Text
                        style={[
                          styles.statBoxValue,
                          { textAlign: isRTL ? "right" : "left" },
                        ]}
                      >
                        0 {getCurrencySymbol(profile, localCurrency)}
                      </Text>
                    )}
                    <Text
                      style={{
                        fontSize: 9,
                        color: "#94A3B8",
                        marginTop: 4,
                        textAlign: isRTL ? "right" : "left",
                      }}
                    >
                      {t("clickToSeeSalesDetails")}
                    </Text>
                  </TouchableOpacity>

                  <View
                    style={[
                      styles.statBoxRow,
                      { flexDirection: isRTL ? "row-reverse" : "row" },
                    ]}
                  >
                    <TouchableOpacity
                      style={[styles.statBoxSmall, { flex: 1 }]}
                      onPress={() => setShowStatsDetail("procedures")}
                    >
                      <Text style={styles.statBoxLabel}>
                        {t("orderCountLabel")}
                      </Text>
                      <Text style={styles.statBoxValue}>
                        {calculatedStats.orderCount}
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.statBoxSmall, { flex: 1 }]}
                      onPress={() => setShowStatsDetail("doctors")}
                    >
                      <Text style={styles.statBoxLabel}>
                        {t("doctorCountLabel")}
                      </Text>
                      <Text style={styles.statBoxValue}>
                        {calculatedStats.doctorCount}
                      </Text>
                    </TouchableOpacity>
                  </View>

                  <View
                    style={[
                      styles.statBoxRow,
                      { flexDirection: isRTL ? "row-reverse" : "row" },
                    ]}
                  >
                    <TouchableOpacity
                      style={[
                        styles.statBoxSmall,
                        { flex: 1, backgroundColor: "#FFFBEB" },
                      ]}
                      onPress={() => setShowStatsDetail("potential")}
                    >
                      <Text style={[styles.statBoxLabel, { color: "#D97706" }]}>
                        {t("totalPendingConfirmations")}
                      </Text>
                      <Text style={[styles.statBoxValue, { color: "#D97706" }]}>
                        {calculatedStats.pendingCount}
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[
                        styles.statBoxSmall,
                        { flex: 1, backgroundColor: "#ECFDF5" },
                      ]}
                      onPress={() => setShowStatsDetail("collected")}
                    >
                      <Text style={[styles.statBoxLabel, { color: "#059669" }]}>
                        {t("totalConfirmedDeliveries")}
                      </Text>
                      <Text style={[styles.statBoxValue, { color: "#059669" }]}>
                        {calculatedStats.deliveredCount}
                      </Text>
                    </TouchableOpacity>
                  </View>

                  <TouchableOpacity
                    style={[
                      styles.statBox,
                      { backgroundColor: "#FEF2F2", borderColor: "#FEE2E2" },
                    ]}
                    onPress={() => setShowStatsDetail("debtors")}
                  >
                    <Text
                      style={[
                        styles.statBoxLabel,
                        {
                          color: "#DC2626",
                          textAlign: isRTL ? "right" : "left",
                        },
                      ]}
                    >
                      {t("rejectedOrders")}
                    </Text>
                    <Text
                      style={[
                        styles.statBoxValue,
                        {
                          color: "#DC2626",
                          textAlign: isRTL ? "right" : "left",
                        },
                      ]}
                    >
                      {calculatedStats.rejectedCount}
                    </Text>
                    <Text
                      style={{
                        fontSize: 9,
                        color: "#F87171",
                        marginTop: 4,
                        textAlign: isRTL ? "right" : "left",
                      }}
                    >
                      {t("clickToSeeRejectedOrders")}
                    </Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <View style={{ gap: 16 }}>
                  {/* Segmented Control Tabs */}
                  <View
                    style={{
                      flexDirection: isRTL ? "row-reverse" : "row",
                      backgroundColor: "#F1F5F9",
                      borderRadius: 14,
                      padding: 4,
                      marginBottom: 10,
                      gap: 4,
                      borderWidth: 1,
                      borderColor: "#E2E8F0"
                    }}
                  >
                    <TouchableOpacity
                      onPress={() => setActiveStatsTab("financial")}
                      activeOpacity={0.7}
                      style={{
                        flex: 1,
                        flexDirection: isRTL ? "row-reverse" : "row",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: 6,
                        backgroundColor: activeStatsTab === "financial" ? "#FFFFFF" : "transparent",
                        paddingVertical: 12,
                        borderRadius: 10,
                        shadowColor: "#4F46E5",
                        shadowOffset: { width: 0, height: 2 },
                        shadowOpacity: activeStatsTab === "financial" ? 0.08 : 0,
                        shadowRadius: 4,
                        elevation: activeStatsTab === "financial" ? 2 : 0,
                        position: 'relative'
                      }}
                    >
                      <TrendingUp size={14} color={activeStatsTab === "financial" ? "#4F46E5" : "#64748B"} />
                      <Text
                        style={{
                          fontSize: 11,
                          fontWeight: "bold",
                          color: activeStatsTab === "financial" ? "#4F46E5" : "#64748B",
                        }}
                      >
                        {language === "ar" ? "المالية والأرباح" : "Financials"}
                      </Text>
                      {activeStatsTab === "financial" && (
                        <View style={{ position: "absolute", bottom: 3, width: 16, height: 3, borderRadius: 1.5, backgroundColor: "#4F46E5" }} />
                      )}
                    </TouchableOpacity>

                    <TouchableOpacity
                      onPress={() => setActiveStatsTab("clinical")}
                      activeOpacity={0.7}
                      style={{
                        flex: 1,
                        flexDirection: isRTL ? "row-reverse" : "row",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: 6,
                        backgroundColor: activeStatsTab === "clinical" ? "#FFFFFF" : "transparent",
                        paddingVertical: 12,
                        borderRadius: 10,
                        shadowColor: "#4F46E5",
                        shadowOffset: { width: 0, height: 2 },
                        shadowOpacity: activeStatsTab === "clinical" ? 0.08 : 0,
                        shadowRadius: 4,
                        elevation: activeStatsTab === "clinical" ? 2 : 0,
                        position: 'relative'
                      }}
                    >
                      <ClipboardList size={14} color={activeStatsTab === "clinical" ? "#4F46E5" : "#64748B"} />
                      <Text
                        style={{
                          fontSize: 11,
                          fontWeight: "bold",
                          color: activeStatsTab === "clinical" ? "#4F46E5" : "#64748B",
                        }}
                      >
                        {language === "ar" ? "الحالات والعيادة" : "Clinical"}
                      </Text>
                      {activeStatsTab === "clinical" && (
                        <View style={{ position: "absolute", bottom: 3, width: 16, height: 3, borderRadius: 1.5, backgroundColor: "#4F46E5" }} />
                      )}
                    </TouchableOpacity>

                    <TouchableOpacity
                      onPress={() => setActiveStatsTab("debts_partners")}
                      activeOpacity={0.7}
                      style={{
                        flex: 1,
                        flexDirection: isRTL ? "row-reverse" : "row",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: 6,
                        backgroundColor: activeStatsTab === "debts_partners" ? "#FFFFFF" : "transparent",
                        paddingVertical: 12,
                        borderRadius: 10,
                        shadowColor: "#4F46E5",
                        shadowOffset: { width: 0, height: 2 },
                        shadowOpacity: activeStatsTab === "debts_partners" ? 0.08 : 0,
                        shadowRadius: 4,
                        elevation: activeStatsTab === "debts_partners" ? 2 : 0,
                        position: 'relative'
                      }}
                    >
                      <Users size={14} color={activeStatsTab === "debts_partners" ? "#4F46E5" : "#64748B"} />
                      <Text
                        style={{
                          fontSize: 11,
                          fontWeight: "bold",
                          color: activeStatsTab === "debts_partners" ? "#4F46E5" : "#64748B",
                        }}
                      >
                        {language === "ar" ? "الديون والشركاء" : "All-Time"}
                      </Text>
                      {activeStatsTab === "debts_partners" && (
                        <View style={{ position: "absolute", bottom: 3, width: 16, height: 3, borderRadius: 1.5, backgroundColor: "#4F46E5" }} />
                      )}
                    </TouchableOpacity>
                  </View>

                  {/* Tab Contents */}
                  {activeStatsTab === "financial" && (
                    <View style={{ gap: 16 }}>
                      <Text style={{ fontSize: 13, fontWeight: "900", color: "#475569", textAlign: isRTL ? "right" : "left", marginBottom: 2 }}>
                        {language === "ar" ? "📊 التحليل المالي والربحية (الدفق النقدي للفترة)" : "📊 Financial Analysis & Profitability (Period Cash Flow)"}
                      </Text>

                      <TouchableOpacity
                        style={[styles.statBox, { borderColor: "#A7F3D0", backgroundColor: "#F0FDF4" }]}
                        onPress={() => setShowStatsDetail("collected")}
                        activeOpacity={0.7}
                      >
                        <View style={{ flexDirection: isRTL ? "row-reverse" : "row", justifyContent: "space-between", alignItems: "center" }}>
                          <View style={{ flexDirection: isRTL ? "row-reverse" : "row", alignItems: "center", gap: 8 }}>
                            <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: "#DCFCE7", alignItems: "center", justifyContent: "center" }}>
                              <TrendingUp size={16} color="#15803D" />
                            </View>
                            <View>
                              <Text style={{ fontSize: 11, fontWeight: "bold", color: "#15803D" }}>
                                {language === "ar" ? "المبالغ المحصلة فعلياً بالفترة" : "Actual Cash Receipts (Period)"}
                              </Text>
                              <Text style={{ fontSize: 9, color: "#166534", marginTop: 2 }}>
                                {language === "ar" ? "جميع دفعات المرضى خلال المدة المحددة" : "All patient payments collected in this period"}
                              </Text>
                            </View>
                          </View>
                          <ChevronRight size={14} color="#15803D" />
                        </View>
                        <Text style={[styles.statBoxValue, { color: "#15803D", marginTop: 8, textAlign: isRTL ? "right" : "left" }]}>
                          {calculatedStats.actualPaymentsPeriod.toLocaleString()}{" "}
                          {calculatedStats.currencySymbol}
                        </Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={[styles.statBox, { borderColor: "#FECACA", backgroundColor: "#FEF2F2" }]}
                        onPress={() => setShowStatsDetail("expense_breakdown")}
                        activeOpacity={0.7}
                      >
                        <View style={{ flexDirection: isRTL ? "row-reverse" : "row", justifyContent: "space-between", alignItems: "center" }}>
                          <View style={{ flexDirection: isRTL ? "row-reverse" : "row", alignItems: "center", gap: 8 }}>
                            <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: "#FEE2E2", alignItems: "center", justifyContent: "center" }}>
                              <MinusCircle size={16} color="#B91C1C" />
                            </View>
                            <View>
                              <Text style={{ fontSize: 11, fontWeight: "bold", color: "#B91C1C" }}>
                                {language === "ar" ? "إجمالي مصاريف العيادة بالفترة" : "Total Clinic Expenses (Period)"}
                              </Text>
                              <Text style={{ fontSize: 9, color: "#991B1B", marginTop: 2 }}>
                                {language === "ar" ? "الرواتب والمواد والإيجارات والمصاريف الأخرى" : "Salaries, materials, rent, and other expenses"}
                              </Text>
                            </View>
                          </View>
                          <ChevronRight size={14} color="#B91C1C" />
                        </View>
                        <Text style={[styles.statBoxValue, { color: "#B91C1C", marginTop: 8, textAlign: isRTL ? "right" : "left" }]}>
                          {calculatedStats.expensesPeriod.toLocaleString()}{" "}
                          {calculatedStats.currencySymbol}
                        </Text>
                      </TouchableOpacity>

                      {/* Clinic Net Profit - BRAND NEW, ULTRA GORGEOUS DESIGNED CARD */}
                      <View
                        style={{
                          borderRadius: 20,
                          borderWidth: 2,
                          padding: 18,
                          borderColor: calculatedStats.netProfitPeriod >= 0 ? "#10B981" : "#EF4444",
                          backgroundColor: calculatedStats.netProfitPeriod >= 0 ? "#ECFDF5" : "#FFF1F2",
                          shadowColor: calculatedStats.netProfitPeriod >= 0 ? "#10B981" : "#EF4444",
                          shadowOffset: { width: 0, height: 8 },
                          shadowOpacity: 0.15,
                          shadowRadius: 16,
                          elevation: 5,
                          position: 'relative',
                          overflow: 'hidden'
                        }}
                      >
                        {/* Decorative watermark overlay icon in background */}
                        <View style={{ position: 'absolute', right: isRTL ? undefined : -15, left: isRTL ? -15 : undefined, bottom: -15, opacity: 0.08 }}>
                          <Sparkles size={110} color={calculatedStats.netProfitPeriod >= 0 ? "#10B981" : "#EF4444"} />
                        </View>

                        {/* Top Hanging Badge for Financial Status */}
                        <View style={{
                          position: 'absolute',
                          top: 0,
                          right: isRTL ? undefined : 16,
                          left: isRTL ? 16 : undefined,
                          backgroundColor: calculatedStats.netProfitPeriod >= 0 ? "#10B981" : "#EF4444",
                          borderBottomLeftRadius: 8,
                          borderBottomRightRadius: 8,
                          paddingHorizontal: 10,
                          paddingVertical: 4
                        }}>
                          <Text style={{ fontSize: 8, fontWeight: 'bold', color: '#FFFFFF' }}>
                            {calculatedStats.netProfitPeriod >= 0 ? (language === "ar" ? "أداء مالي متميز" : "EXCELLENT PERFORMANCE") : (language === "ar" ? "تنبيه بالمصاريف" : "EXPENSE ALERT")}
                          </Text>
                        </View>

                        <View style={{ flexDirection: isRTL ? "row-reverse" : "row", justifyContent: "space-between", alignItems: "center" }}>
                          <View style={{ flexDirection: isRTL ? "row-reverse" : "row", alignItems: "center", gap: 10 }}>
                            <View style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: calculatedStats.netProfitPeriod >= 0 ? "#D1FAE5" : "#FEE2E2", alignItems: "center", justifyContent: "center" }}>
                              <Sparkles size={20} color={calculatedStats.netProfitPeriod >= 0 ? "#047857" : "#B91C1C"} />
                            </View>
                            <View style={{ flex: 1 }}>
                              <Text style={{ fontSize: 13, fontWeight: "900", color: calculatedStats.netProfitPeriod >= 0 ? "#047857" : "#B91C1C" }}>
                                {language === "ar" ? "💸 صافي ربح العيادة للفترة" : "💸 Period Net Clinic Profit"}
                              </Text>
                              <Text style={{ fontSize: 9, color: calculatedStats.netProfitPeriod >= 0 ? "#065F46" : "#991B1B", marginTop: 2, maxWidth: '90%' }}>
                                {language === "ar" ? "إجمالي الدخل المحصل فعلياً مطروحاً منه كافة المصاريف والرواتب" : "The clinic's remaining actual cash after all expenses and salaries"}
                              </Text>
                            </View>
                          </View>
                        </View>

                        <View style={{ marginTop: 16, borderTopWidth: 1, borderTopColor: calculatedStats.netProfitPeriod >= 0 ? "rgba(16, 185, 129, 0.25)" : "rgba(239, 68, 68, 0.25)", paddingTop: 12, flexDirection: isRTL ? "row-reverse" : "row", justifyContent: "space-between", alignItems: "baseline" }}>
                          <Text style={{ fontSize: 12, color: calculatedStats.netProfitPeriod >= 0 ? "#047857" : "#B91C1C", fontWeight: "bold" }}>
                            {language === "ar" ? "صافي الأرباح المتبقية:" : "Net Remaining Profit:"}
                          </Text>
                          <Text style={{ fontSize: 24, fontWeight: "900", color: calculatedStats.netProfitPeriod >= 0 ? "#047857" : "#B91C1C" }}>
                            {calculatedStats.netProfitPeriod >= 0 ? "+" : ""}{calculatedStats.netProfitPeriod.toLocaleString()}{" "}
                            {calculatedStats.currencySymbol}
                          </Text>
                        </View>
                      </View>

                      {/* Interactive Expense Donut Chart Section */}
                      <View style={{ marginTop: 8 }}>
                        <Text style={{ fontSize: 12, fontWeight: "800", color: "#475569", textAlign: isRTL ? "right" : "left", marginBottom: 8 }}>
                          {language === "ar" ? "📊 هيكل وتوزيع المصاريف (رسم بياني دائري)" : "📊 Expense Structure (Donut Chart)"}
                        </Text>
                        
                        <Card style={{ padding: 16, backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: "#E2E8F0", borderRadius: 16 }}>
                          {(() => {
                            const breakdown = calculatedStats.categoryBreakdown || {};
                            const totalExp = calculatedStats.expensesPeriod || 0;
                            const categoriesList = [
                              { key: 'rent', labelAr: 'إيجار العيادة', labelEn: 'Clinic Rent', color: '#1D4ED8', icon: MapPinIcon },
                              { key: 'salary', labelAr: 'رواتب موظفين', labelEn: 'Employee Salaries', color: '#6D28D9', icon: Users },
                              { key: 'daily', labelAr: 'مصاريف يومية', labelEn: 'Daily Expenses', color: '#B45309', icon: Clock },
                              { key: 'assistant_payment', labelAr: 'دفعة لطبيب مساعد', labelEn: 'Assistant Doctor Payment', color: '#047857', icon: UserPlus },
                              { key: 'materials', labelAr: 'فاتورة مشتريات مواد', labelEn: 'Material Purchase Invoice', color: '#BE123C', icon: Package },
                              { key: 'other', labelAr: 'مصاريف أخرى', labelEn: 'Other Expenses', color: '#475569', icon: Activity }
                            ];

                            if (totalExp === 0) {
                              return (
                                <View style={{ alignItems: "center", justifyContent: "center", paddingVertical: 24 }}>
                                  <View style={{ width: 100, height: 100, borderRadius: 50, borderStyle: 'dashed', borderWidth: 2, borderColor: '#CBD5E1', alignItems: "center", justifyContent: "center" }}>
                                    <Text style={{ fontSize: 10, color: '#94A3B8', textAlign: 'center', paddingHorizontal: 12 }}>
                                      {language === "ar" ? "لا توجد مصاريف مسجلة" : "No recorded expenses"}
                                    </Text>
                                  </View>
                                </View>
                              );
                            }

                            const activeCategories = categoriesList
                              .map(cat => ({
                                ...cat,
                                amount: breakdown[cat.key] || 0,
                              }))
                              .filter(cat => cat.amount > 0);

                            const radius = 35;
                            const strokeWidth = 12;
                            const cx = 50;
                            const cy = 50;
                            const circumference = 2 * Math.PI * radius; // ~219.91

                            let accumulatedPercentage = 0;

                            return (
                              <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', alignItems: 'center', justifyContent: 'space-around', marginVertical: 8, flexWrap: 'wrap', gap: 16 }}>
                                {/* SVG Donut */}
                                <View style={{ position: 'relative', width: 110, height: 110, alignItems: 'center', justifyContent: 'center' }}>
                                  <Svg width="110" height="110" viewBox="0 0 100 100">
                                    {/* Background Circle */}
                                    <Circle
                                      cx={cx}
                                      cy={cy}
                                      r={radius}
                                      fill="transparent"
                                      stroke="#F1F5F9"
                                      strokeWidth={strokeWidth}
                                    />
                                    <G rotation="-90" origin={`${cx}, ${cy}`}>
                                      {activeCategories.map((cat, index) => {
                                        const pct = (cat.amount / totalExp) * 100;
                                        const strokeDasharray = circumference;
                                        const strokeDashoffset = circumference - (pct / 100) * circumference;
                                        const rotationOffset = (accumulatedPercentage / 100) * 360;
                                        accumulatedPercentage += pct;

                                        return (
                                          <Circle
                                            key={cat.key}
                                            cx={cx}
                                            cy={cy}
                                            r={radius}
                                            fill="transparent"
                                            stroke={cat.color}
                                            strokeWidth={strokeWidth}
                                            strokeDasharray={`${circumference} ${circumference}`}
                                            strokeDashoffset={strokeDashoffset}
                                            transform={`rotate(${rotationOffset}, ${cx}, ${cy})`}
                                            strokeLinecap="round"
                                          />
                                        );
                                      })}
                                    </G>
                                  </Svg>
                                  {/* Center Label inside Donut */}
                                  <View style={{ position: 'absolute', alignItems: 'center', justifyContent: 'center', width: 60, height: 60, borderRadius: 30, backgroundColor: '#FFFFFF' }}>
                                    <Text style={{ fontSize: 8, color: '#64748B', fontWeight: 'bold' }}>
                                      {language === "ar" ? "المصاريف" : "Expenses"}
                                    </Text>
                                    <Text style={{ fontSize: 10, fontWeight: '900', color: '#0F172A', marginTop: 2 }} numberOfLines={1}>
                                      {totalExp.toLocaleString()}
                                    </Text>
                                  </View>
                                </View>

                                {/* Colored Legend Slices */}
                                <View style={{ flex: 1, minWidth: 140, gap: 6 }}>
                                  {activeCategories.map(cat => {
                                    const amt = cat.amount;
                                    const pct = Math.round((amt / totalExp) * 100);
                                    const IconComponent = cat.icon || Activity;
                                    return (
                                      <View key={cat.key} style={{ flexDirection: isRTL ? 'row-reverse' : 'row', alignItems: 'center', gap: 6, justifyContent: 'space-between', backgroundColor: '#F8FAFC', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, borderWidth: 1, borderColor: '#F1F5F9' }}>
                                        <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', alignItems: 'center', gap: 6, flex: 1 }}>
                                          <View style={{ width: 20, height: 20, borderRadius: 6, backgroundColor: `${cat.color}15`, alignItems: 'center', justifyContent: 'center' }}>
                                            <IconComponent size={11} color={cat.color} />
                                          </View>
                                          <Text style={{ fontSize: 10, color: '#334155', fontWeight: 'bold', flex: 1, textAlign: isRTL ? 'right' : 'left' }} numberOfLines={1}>
                                            {language === 'ar' ? cat.labelAr : cat.labelEn}
                                          </Text>
                                        </View>
                                        <Text style={{ fontSize: 10, color: '#475569', fontWeight: '800' }}>
                                          {pct}% <Text style={{ fontSize: 9, color: '#94A3B8', fontWeight: '600' }}>({amt.toLocaleString()})</Text>
                                        </Text>
                                      </View>
                                    );
                                  })}
                                </View>
                              </View>
                            );
                          })()}
                        </Card>
                      </View>
                    </View>
                  )}

                  {activeStatsTab === "clinical" && (
                    <View style={{ gap: 16 }}>
                      <Text style={{ fontSize: 13, fontWeight: "900", color: "#475569", textAlign: isRTL ? "right" : "left", marginBottom: 2 }}>
                        {language === "ar" ? "📁 تحليل الحالات والمعالجات (الفترة المحددة)" : "📁 Clinical & Treatment Analysis (Period)"}
                      </Text>

                      {/* Total Potential Work Value */}
                      <View style={[styles.statBox, { borderColor: "#E2E8F0" }]}>
                        <View style={{ flexDirection: isRTL ? "row-reverse" : "row", alignItems: "center", gap: 8 }}>
                          <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: "#F1F5F9", alignItems: "center", justifyContent: "center" }}>
                            <ClipboardList size={16} color="#475569" />
                          </View>
                          <View>
                            <Text style={styles.statBoxLabel}>
                              {t("totalOwedAmount")}
                            </Text>
                            <Text style={{ fontSize: 9, color: "#64748B", marginTop: 2 }}>
                              {t("totalWorkValueDesc")}
                            </Text>
                          </View>
                        </View>
                        <Text style={[styles.statBoxValue, { color: "#4F46E5", marginTop: 12, textAlign: isRTL ? "right" : "left" }]}>
                          {calculatedStats.totalPotential.toLocaleString()}{" "}
                          {calculatedStats.currencySymbol}
                        </Text>
                      </View>

                      {/* Completed Cases & Collection Percentage */}
                      <View style={[styles.statBoxRow, { flexDirection: isRTL ? "row-reverse" : "row", gap: 12 }]}>
                        <TouchableOpacity
                          style={[styles.statBoxSmall, { flex: 1, backgroundColor: "#ECFDF5", borderColor: "#A7F3D0" }]}
                          onPress={() => setShowStatsDetail("completedCases")}
                          activeOpacity={0.7}
                        >
                          <View style={{ flexDirection: isRTL ? "row-reverse" : "row", alignItems: "center", gap: 4 }}>
                            <Text style={[styles.statBoxLabel, { color: "#047857", fontSize: 11 }]}>
                              {t("completedCasesLabel")}
                            </Text>
                            <ChevronRight size={10} color="#10B981" />
                          </View>
                          <Text style={[styles.statBoxValue, { color: "#10B981", fontSize: 16, marginTop: 4 }]}>
                            {calculatedStats.completedCases}
                          </Text>
                        </TouchableOpacity>

                        <View style={[styles.statBoxSmall, { flex: 1, backgroundColor: "#EEF2FF", borderColor: "#C7D2FE" }]}>
                          <Text style={[styles.statBoxLabel, { color: "#4F46E5", fontSize: 11 }]}>
                            {t("collectionPercentage")}
                          </Text>
                          <Text style={[styles.statBoxValue, { color: "#4F46E5", fontSize: 16, marginTop: 4 }]}>
                            {Math.round(calculatedStats.collectionRate)}%
                          </Text>
                        </View>
                      </View>

                      {/* Total Patients & Active Cases */}
                      <View style={[styles.statBoxRow, { flexDirection: isRTL ? "row-reverse" : "row", gap: 12 }]}>
                        <TouchableOpacity
                          style={[styles.statBoxSmall, { flex: 1 }]}
                          onPress={() => setShowStatsDetail("totalPatients")}
                          activeOpacity={0.7}
                        >
                          <View style={{ flexDirection: isRTL ? "row-reverse" : "row", alignItems: "center", gap: 4 }}>
                            <Text style={[styles.statBoxLabel, { fontSize: 11 }]}>
                              {t("totalPatients")}
                            </Text>
                            <ChevronRight size={10} color="#64748B" />
                          </View>
                          <Text style={[styles.statBoxValue, { fontSize: 16, marginTop: 4 }]}>
                            {calculatedStats.totalPatientsCount}
                          </Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                          style={[styles.statBoxSmall, { flex: 1 }]}
                          onPress={() => setShowStatsDetail("activePatients")}
                          activeOpacity={0.7}
                        >
                          <View style={{ flexDirection: isRTL ? "row-reverse" : "row", alignItems: "center", gap: 4 }}>
                            <Text style={[styles.statBoxLabel, { fontSize: 11 }]}>
                              {t("activeCases")}
                            </Text>
                            <ChevronRight size={10} color="#64748B" />
                          </View>
                          <Text style={[styles.statBoxValue, { color: "#F59E0B", fontSize: 16, marginTop: 4 }]}>
                            {calculatedStats.activePatientsCount}
                          </Text>
                        </TouchableOpacity>
                      </View>

                      {/* Top Procedures List */}
                      <TouchableOpacity
                        style={styles.statsDetailsCard}
                        onPress={() => setShowStatsDetail("procedures")}
                        activeOpacity={0.7}
                      >
                        <View style={{ flexDirection: isRTL ? "row-reverse" : "row", justifyContent: "space-between", marginBottom: 12 }}>
                          <Text style={styles.statsDetailsTitle}>
                            {t("topProceduresLabel")}
                          </Text>
                          <ChevronRight size={14} color="#4F46E5" />
                        </View>
                        {(calculatedStats.topProcedures || []).length > 0 ? (
                          (calculatedStats.topProcedures || []).map(([name, count]: any, i: number) => (
                            <View key={i} style={[styles.statsDetailItem, { flexDirection: isRTL ? "row-reverse" : "row" }]}>
                              <Text style={styles.statsDetailCount}>
                                {count} {t("timesCount")}
                              </Text>
                              <Text style={[styles.statsDetailName, { flex: 1, textAlign: isRTL ? "right" : "left" }]}>
                                {name}
                              </Text>
                            </View>
                          ))
                        ) : (
                          <Text style={{ fontSize: 11, color: "#94A3B8", textAlign: "center", paddingVertical: 12 }}>
                            {language === "ar" ? "لا توجد معالجات مسجلة في هذه الفترة" : "No procedures registered in this period"}
                          </Text>
                        )}
                      </TouchableOpacity>
                    </View>
                  )}

                  {activeStatsTab === "debts_partners" && (
                    <View style={{ gap: 16 }}>
                      <Text style={{ fontSize: 13, fontWeight: "900", color: "#475569", textAlign: isRTL ? "right" : "left", marginBottom: 2 }}>
                        {language === "ar" ? "💼 الديون والشركاء (كافة الأوقات - تراكمي)" : "💼 Outstanding Debts & Assistants (All-Time)"}
                      </Text>

                      {/* Total Outstanding Debts All Time */}
                      <TouchableOpacity
                        style={[styles.statBox, { backgroundColor: "#FFF7ED", borderColor: "#FFEDD5" }]}
                        onPress={() => setShowStatsDetail("total_debts_all_time")}
                        activeOpacity={0.7}
                      >
                        <View style={{ flexDirection: isRTL ? "row-reverse" : "row", justifyContent: "space-between", alignItems: "center" }}>
                          <View style={{ flexDirection: isRTL ? "row-reverse" : "row", alignItems: "center", gap: 8 }}>
                            <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: "#FFEDD5", alignItems: "center", justifyContent: "center" }}>
                              <AlertTriangle size={16} color="#EA580C" />
                            </View>
                            <View>
                              <Text style={[styles.statBoxLabel, { color: "#EA580C", fontWeight: "900" }]}>
                                {language === "ar" ? "الديون الكلية المستحقة (كافة الأوقات)" : "Total Outstanding Debts (All-Time)"}
                              </Text>
                              <Text style={{ fontSize: 9, color: "#C2410C", marginTop: 2 }}>
                                {language === "ar" ? "الديون والذمم المالية المستحقة على المرضى" : "All unpaid patient balances across the clinic"}
                              </Text>
                            </View>
                          </View>
                          <ChevronRight size={14} color="#EA580C" />
                        </View>
                        <Text style={[styles.statBoxValue, { color: "#EA580C", marginTop: 12, textAlign: isRTL ? "right" : "left" }]}>
                          {allTimeStats.debtors.total.toLocaleString()}{" "}
                          {calculatedStats.currencySymbol}
                        </Text>
                        <Text style={{ fontSize: 9, color: "#F97316", marginTop: 6, textAlign: isRTL ? "right" : "left", borderStyle: "dashed", borderTopWidth: 1, borderTopColor: "#FED7AA", paddingTop: 6 }}>
                          {language === "ar" ? "💡 انقر هنا لعرض قائمة بجميع المرضى المدينين والمبالغ المتبقية عليهم بالتفصيل" : "💡 Click here to view the detailed list of debtor patients and their balances"}
                        </Text>
                      </TouchableOpacity>

                      {/* Assistant Doctors Patients count */}
                      <TouchableOpacity
                        style={[styles.statBox, { backgroundColor: "#EFF6FF", borderColor: "#DBEAFE" }]}
                        onPress={() => setShowStatsDetail("assistant_patients")}
                        activeOpacity={0.7}
                      >
                        <View style={{ flexDirection: isRTL ? "row-reverse" : "row", justifyContent: "space-between", alignItems: "center" }}>
                          <View style={{ flexDirection: isRTL ? "row-reverse" : "row", alignItems: "center", gap: 8 }}>
                            <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: "#DBEAFE", alignItems: "center", justifyContent: "center" }}>
                              <Users size={16} color="#2563EB" />
                            </View>
                            <View>
                              <Text style={[styles.statBoxLabel, { color: "#2563EB", fontWeight: "900" }]}>
                                {language === "ar" ? "المرضى لدى الأطباء المساعدين" : "Patients Assigned to Assistants"}
                              </Text>
                              <Text style={{ fontSize: 9, color: "#1D4ED8", marginTop: 2 }}>
                                {language === "ar" ? "الحالات والملفات الطبية للشركاء والأطباء المساعدين" : "Cases handled by assistant doctors in the clinic"}
                              </Text>
                            </View>
                          </View>
                          <ChevronRight size={14} color="#2563EB" />
                        </View>
                        <Text style={[styles.statBoxValue, { color: "#2563EB", marginTop: 12, textAlign: isRTL ? "right" : "left" }]}>
                          {calculatedStats.assistantPatientsCount} {language === "ar" ? "مرضى" : "patients"}
                        </Text>
                        <Text style={{ fontSize: 9, color: "#3B82F6", marginTop: 6, textAlign: isRTL ? "right" : "left", borderStyle: "dashed", borderTopWidth: 1, borderTopColor: "#BFDBFE", paddingTop: 6 }}>
                          {language === "ar" ? "💡 انقر هنا لعرض قائمة بالمرضى المسجلين تحت إشراف الأطباء المساعدين" : "💡 Click here to view patients registered under assistant doctors"}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  )}
                </View>
              )}
            </Card>
          </ScrollView>
        </SafeAreaView>

        <StatsDetailModal
          showStatsDetail={showStatsDetail}
          onClose={() => setShowStatsDetail(null)}
          profile={profile}
          adminStats={adminStats}
          calculatedStats={calculatedStats}
          whOrders={whOrders}
          accounts={accounts}
          allTimeStats={allTimeStats}
          assistants={assistants}
          language={language}
          t={t}
          isRTL={isRTL}
        />
      </Modal>

      <MyOrdersModal
        visible={showOrdersModal}
        onClose={() => {
          setShowOrdersModal(false);
          setShowSettingsModal(true);
        }}
        myOrders={myOrders}
        refreshing={refreshing}
        onRefresh={() => {
          setRefreshing(true);
          fetchMyOrders(true);
        }}
        onMarkReceived={markOrderReceived}
        orderActionLoading={orderActionLoading}
        language={language}
        t={t}
        isRTL={isRTL}
      />

      {activeOrderForMerge && (
        <InventoryMergeModal
          activeOrderForMerge={activeOrderForMerge}
          onClose={() => {
            setActiveOrderForMerge(null);
            setMergeMappings({});
          }}
          inventoryItems={inventoryItems}
          mergeMappings={mergeMappings}
          setMergeMappings={setMergeMappings}
          onConfirmReceiveAndMerge={confirmReceiveAndMerge}
          orderActionLoading={orderActionLoading}
          t={t}
          isRTL={isRTL}
        />
      )}





      {/* Central Laboratory Cases Dashboard Modal */}
      <Modal
        visible={showLabDashboardModal}
        animationType="slide"
        onRequestClose={() => setShowLabDashboardModal(false)}
      >
        <SafeAreaView style={styles.modalBg}>
          {/* Header */}
          <View
            style={[
              styles.modalHeader,
              {
                paddingHorizontal: 16,
                borderBottomWidth: 1,
                borderBottomColor: "#E2E8F0",
                paddingBottom: 12,
                flexDirection: isRTL ? "row-reverse" : "row",
                alignItems: "center",
              },
            ]}
          >
            <TouchableOpacity
              onPress={() => setShowLabDashboardModal(false)}
              style={{
                padding: 8,
                borderRadius: 20,
                backgroundColor: "#F1F5F9",
              }}
            >
              <X size={20} color="#64748B" />
            </TouchableOpacity>
            <View style={{ flex: 1 }} />
            <View style={{ alignItems: isRTL ? "flex-end" : "flex-start", flex: 2 }}>
              <Text
                style={{ fontSize: 18, fontWeight: "900", color: "#1E293B" }}
              >
                {language === "ar"
                  ? "لوحة الحالات المخبرية 🔬"
                  : "Lab Cases Dashboard 🔬"}
              </Text>
              <Text style={{ fontSize: 11, color: "#64748B" }}>
                {language === "ar"
                  ? "متابعة الطلبات وتواريخ التسليم والمقاسات"
                  : "Track active orders, delivery dates & shades"}
              </Text>
            </View>
            <TouchableOpacity
              onPress={() => setShowAddLabCaseModal(true)}
              style={{
                backgroundColor: "#D97706",
                paddingVertical: 8,
                paddingHorizontal: 12,
                borderRadius: 10,
                flexDirection: isRTL ? "row-reverse" : "row",
                alignItems: "center",
                gap: 4,
              }}
            >
              <Plus size={14} color="#FFF" />
              <Text style={{ color: "#FFF", fontSize: 12, fontWeight: "bold" }}>
                {language === "ar" ? "إضافة طلب ➕" : "Add Case ➕"}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Search and Quick Filters */}
          <View
            style={{
              padding: 16,
              backgroundColor: colors.background,
              borderBottomWidth: 1,
              borderBottomColor: colors.border,
            }}
          >
            <View
              style={{
                flexDirection: isRTL ? "row-reverse" : "row",
                alignItems: "center",
                backgroundColor: colors.inputBackground,
                borderRadius: 14,
                borderWidth: 1.5,
                borderColor: colors.border,
                paddingHorizontal: 12,
                height: 48,
                marginBottom: 12,
              }}
            >
              <Search size={18} color="#94A3B8" />
              <TextInput
                placeholder={
                  language === "ar"
                    ? "ابحث باسم المريض، اسم المختبر..."
                    : "Search by patient, lab name..."
                }
                value={labDashboardSearch}
                onChangeText={setLabDashboardSearch}
                placeholderTextColor={colors.textSecondary}
                style={{
                  flex: 1,
                  paddingHorizontal: 8,
                  textAlign: isRTL ? "right" : "left",
                  fontSize: 14,
                  color: colors.text,
                }}
              />
              {labDashboardSearch.length > 0 && (
                <TouchableOpacity onPress={() => setLabDashboardSearch("")}>
                  <X size={16} color="#94A3B8" />
                </TouchableOpacity>
              )}
            </View>

            {/* Filter Chips */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{
                flexDirection: isRTL ? "row-reverse" : "row",
                gap: 6,
                paddingHorizontal: 2,
              }}
            >
              {[
                { key: "all", labelAr: "الكل 📁", labelEn: "All 📁" },
                {
                  key: "sent",
                  labelAr: "اكتشاف حالة مخبرية 🧪",
                  labelEn: "Registered Case 🧪",
                },
                {
                  key: "contacted",
                  labelAr: "تم التواصل مع المخبري 📞",
                  labelEn: "Contacted Lab 📞",
                },
                {
                  key: "received",
                  labelAr: "تم الاستلام ✅",
                  labelEn: "Received ✅",
                },
              ].map((tab) => {
                const isSel = labDashboardFilter === tab.key;
                return (
                  <TouchableOpacity
                    key={tab.key}
                    onPress={() => setLabDashboardFilter(tab.key as any)}
                    style={{
                      paddingHorizontal: 12,
                      paddingVertical: 8,
                      borderRadius: 12,
                      backgroundColor: isSel ? colors.primary : colors.inputBackground,
                      borderWidth: 1,
                      borderColor: isSel ? colors.primary : colors.border,
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 11,
                        fontWeight: "900",
                        color: isSel ? "white" : colors.textSecondary,
                      }}
                    >
                      {language === "ar" ? tab.labelAr : tab.labelEn}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>

          {/* List of Cases */}
          <FlatList
            data={filteredLabCases}
            keyExtractor={(item) => `${item.accountId}-${item.caseId}`}
            contentContainerStyle={{ padding: 16, gap: 12 }}
            renderItem={({ item }) => {
              const status = item.labCase.status;
              const statusColor =
                status === "received"
                  ? "#065F46"
                  : status === "sent"
                    ? "#1E40AF"
                    : "#92400E";
              const statusBg =
                status === "received"
                  ? "#D1FAE5"
                  : status === "sent"
                    ? "#FFE4E6"
                    : "#FEF3C7";

              return (
                <Card
                  style={{
                    padding: 16,
                    borderLeftWidth: 4,
                    borderLeftColor:
                      status === "received"
                        ? "#10B981"
                        : status === "sent"
                          ? "#E11D48"
                          : "#F59E0B",
                  }}
                >
                  <View
                    style={{
                      flexDirection: isRTL ? "row-reverse" : "row",
                      justifyContent: "space-between",
                      alignItems: "flex-start",
                      marginBottom: 8,
                    }}
                  >
                    <View
                      style={{ alignItems: isRTL ? "flex-end" : "flex-start" }}
                    >
                      <Text
                        style={{
                          fontSize: 15,
                          fontWeight: "900",
                          color: colors.text,
                        }}
                      >
                        {item.patientName}
                      </Text>
                      <Text
                        style={{ fontSize: 12, color: colors.textSecondary, marginTop: 2 }}
                      >
                        {item.caseTitle}
                      </Text>
                    </View>
                    <View
                      style={{
                        backgroundColor: isDark ? (status === 'received' ? 'rgba(16, 185, 129, 0.2)' : status === 'sent' ? 'rgba(239, 68, 68, 0.2)' : 'rgba(245, 158, 11, 0.2)') : statusBg,
                        paddingHorizontal: 10,
                        paddingVertical: 4,
                        borderRadius: 12,
                      }}
                    >
                      <Text
                        style={{
                          fontSize: 10,
                          fontWeight: "900",
                          color: isDark ? (status === 'received' ? '#34D399' : status === 'sent' ? '#F87171' : '#FBBF24') : statusColor,
                        }}
                      >
                        {status === "contacted"
                          ? language === "ar"
                            ? "تم التواصل مع المخبري 📞"
                            : "Contacted Lab Tech 📞"
                          : status === "sent"
                            ? language === "ar"
                              ? "اكتشاف حالة مخبرية 🧪"
                              : "Registered Case 🧪"
                            : status === "received"
                              ? language === "ar"
                                ? "تم الاستلام ✅"
                                : "Received ✅"
                              : language === "ar"
                                ? "غير مطلوبة"
                                : "Not needed"}
                      </Text>
                    </View>
                  </View>

                  <View
                    style={{
                      borderTopWidth: 1,
                      borderTopColor: colors.border,
                      paddingTop: 8,
                      marginTop: 4,
                      gap: 4,
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 13,
                        color: colors.text,
                        textAlign: isRTL ? "right" : "left",
                      }}
                    >
                      <Text style={{ fontWeight: "bold", color: colors.textSecondary }}>
                        {language === "ar" ? "المخبر: " : "Lab: "}
                      </Text>
                      {item.labCase.labName}
                    </Text>

                    {item.labCase.expectedDate ? (
                      <Text
                        style={{
                          fontSize: 13,
                          color: colors.text,
                          textAlign: isRTL ? "right" : "left",
                        }}
                      >
                        <Text style={{ fontWeight: "bold", color: colors.textSecondary }}>
                          {language === "ar" ? "تاريخ التسليم: " : "Delivery: "}
                        </Text>
                        {item.labCase.expectedDate}
                      </Text>
                    ) : null}

                    {item.labCase.notes ? (
                      <Text
                        style={{
                          fontSize: 12,
                          color: colors.textSecondary,
                          fontStyle: "italic",
                          textAlign: isRTL ? "right" : "left",
                          backgroundColor: colors.inputBackground,
                          padding: 8,
                          borderRadius: 8,
                          marginTop: 4,
                        }}
                      >
                        {item.labCase.notes}
                      </Text>
                    ) : null}
                  </View>

                  <View
                    style={{
                      flexDirection: isRTL ? "row-reverse" : "row",
                      justifyContent: "space-between",
                      alignItems: "center",
                      marginTop: 12,
                      borderTopWidth: 1,
                      borderTopColor: "#F1F5F9",
                      paddingTop: 8,
                      gap: 8
                    }}
                  >
                    {/* Quick status progression button */}
                    {item.labCase.status !== 'received' ? (
                      <TouchableOpacity
                        onPress={() => {
                          if (item.labCase.status === 'sent') {
                            setQuickProgressingLabCase({ accountId: item.accountId, caseId: item.caseId, labCase: item.labCase });
                            setQuickProgressDate(new Date());
                            setShowQuickDatePicker(true);
                          } else if (item.labCase.status === 'contacted') {
                            handleQuickProgressLabStatus(item.accountId, item.caseId, item.labCase);
                          }
                        }}
                        style={{
                          flex: 1,
                          flexDirection: isRTL ? "row-reverse" : "row",
                          alignItems: "center",
                          justifyContent: "center",
                          gap: 6,
                          backgroundColor: item.labCase.status === 'sent' ? '#D97706' : '#10B981',
                          paddingHorizontal: 12,
                          paddingVertical: 8,
                          borderRadius: 8,
                        }}
                      >
                        <Text
                          style={{
                            fontSize: 11,
                            fontWeight: "bold",
                            color: "white",
                          }}
                        >
                          {item.labCase.status === 'sent'
                            ? (language === 'ar' ? '👉 تواصل 📞' : '👉 Contact 📞')
                            : (language === 'ar' ? '👉 تم الاستلام ✅' : '👉 Received ✅')}
                        </Text>
                      </TouchableOpacity>
                    ) : (
                      <View style={{ flex: 1, alignItems: isRTL ? 'flex-end' : 'flex-start' }}>
                        <Text style={{ fontSize: 11, color: '#10B981', fontWeight: 'bold' }}>
                          {language === 'ar' ? '✅ تم استلام الحالة' : '✅ Case Received'}
                        </Text>
                      </View>
                    )}

                    <TouchableOpacity
                      onPress={() => setEditingLabCaseFromDashboard(item)}
                      style={{
                        flexDirection: isRTL ? "row-reverse" : "row",
                        alignItems: "center",
                        gap: 6,
                        backgroundColor: "#EEF2FF",
                        paddingHorizontal: 12,
                        paddingVertical: 8,
                        borderRadius: 8,
                      }}
                    >
                      <Settings size={12} color="#4F46E5" />
                      <Text
                        style={{
                          fontSize: 12,
                          fontWeight: "900",
                          color: "#4F46E5",
                        }}
                      >
                        {language === "ar"
                          ? "تعديل ⚙️"
                          : "Edit ⚙️"}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </Card>
              );
            }}
            ListEmptyComponent={
              <View
                style={{
                  padding: 40,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <FlaskConical size={48} color="#CBD5E1" />
                <Text
                  style={{
                    fontSize: 14,
                    color: "#64748B",
                    fontWeight: "bold",
                    marginTop: 12,
                    textAlign: "center",
                  }}
                >
                  {language === "ar"
                    ? "لا توجد حالات مخبرية مطابقة للمواصفات"
                    : "No matching laboratory cases found"}
                </Text>
              </View>
            }
          />
        </SafeAreaView>
      </Modal>

      {/* Mini Edit Modal for Laboratory Case inside Dashboard */}
      <Modal
        visible={!!editingLabCaseFromDashboard}
        transparent
        animationType="fade"
        onRequestClose={() => setEditingLabCaseFromDashboard(null)}
      >
        <TouchableOpacity
          style={{
            flex: 1,
            backgroundColor: "rgba(0,0,0,0.5)",
            justifyContent: "center",
            padding: 20,
          }}
          activeOpacity={1}
          onPress={() => setEditingLabCaseFromDashboard(null)}
        >
          <TouchableWithoutFeedback>
            <Card
              style={{
                padding: 20,
                borderRadius: 24,
                backgroundColor: colors.cardBackground,
              }}
            >
              <View
                style={{
                  flexDirection: isRTL ? "row-reverse" : "row",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: 16,
                }}
              >
                <Text
                  style={{ fontSize: 16, fontWeight: "bold", color: colors.text }}
                >
                  {language === "ar"
                    ? "تحديث الحالة المخبرية 🔬"
                    : "Update Lab Case 🔬"}
                </Text>
                <TouchableOpacity
                  onPress={() => setEditingLabCaseFromDashboard(null)}
                >
                  <X size={20} color={colors.textSecondary} />
                </TouchableOpacity>
              </View>

              {editingLabCaseFromDashboard && (
                <ScrollView
                  showsVerticalScrollIndicator={false}
                  style={{ maxHeight: 350 }}
                >
                  <Text
                    style={{
                      fontSize: 13,
                      color: colors.textSecondary,
                      marginBottom: 8,
                      textAlign: isRTL ? "right" : "left",
                    }}
                  >
                    {language === "ar"
                      ? `المريض: ${editingLabCaseFromDashboard.patientName}`
                      : `Patient: ${editingLabCaseFromDashboard.patientName}`}
                  </Text>

                  {/* Lab Name Input */}
                  <Input
                    label={language === "ar" ? "اسم المختبر" : "Lab Name"}
                    value={editingLabCaseFromDashboard.labCase.labName}
                    onChangeText={(text) =>
                      setEditingLabCaseFromDashboard((prev) => {
                        if (!prev) return null;
                        return {
                          ...prev,
                          labCase: { ...prev.labCase, labName: text },
                        };
                      })
                    }
                    textAlign={isRTL ? "right" : "left"}
                  />

                  {/* Status Selection Chips */}
                  <View style={{ marginBottom: 16 }}>
                    <Text
                      style={{
                        fontSize: 13,
                        fontWeight: "700",
                        color: colors.textSecondary,
                        textAlign: isRTL ? "right" : "left",
                        marginBottom: 6,
                      }}
                    >
                      {language === "ar"
                        ? "حالة الطلب المخبري"
                        : "Lab Request Status"}
                    </Text>
                    <View style={{ gap: 8 }}>
                      {[
                        {
                          value: "sent",
                          labelAr: "1. اكتشاف حالة مخبرية 🧪",
                          labelEn: "1. Registered Case 🧪",
                        },
                        {
                          value: "contacted",
                          labelAr: "2. تم التواصل مع المخبري 📞",
                          labelEn: "2. Contacted Lab Tech 📞",
                        },
                        {
                          value: "received",
                          labelAr: "3. تم الاستلام ✅",
                          labelEn: "3. Received ✅",
                        },
                      ].map((opt) => {
                        const isSel =
                          editingLabCaseFromDashboard.labCase.status ===
                          opt.value;
                        return (
                          <TouchableOpacity
                            key={opt.value}
                            onPress={() =>
                              setEditingLabCaseFromDashboard((prev) => {
                                if (!prev) return null;
                                return {
                                  ...prev,
                                  labCase: {
                                    ...prev.labCase,
                                    status: opt.value as any,
                                  },
                                };
                              })
                            }
                            style={{
                              flexDirection: isRTL ? "row-reverse" : "row",
                              alignItems: "center",
                              padding: 10,
                              borderRadius: 10,
                              borderWidth: 1.5,
                              borderColor: isSel ? "#4F46E5" : colors.border,
                              backgroundColor: isSel ? (isDark ? '#312E81' : '#EEF2FF') : (isDark ? colors.surface : '#FFFFFF'),
                              gap: 8,
                            }}
                          >
                            <View
                              style={{
                                width: 16,
                                height: 16,
                                borderRadius: 8,
                                borderWidth: 2,
                                borderColor: isSel ? "#4F46E5" : colors.textSecondary,
                                justifyContent: "center",
                                alignItems: "center",
                              }}
                            >
                              {isSel && (
                                <View
                                  style={{
                                    width: 8,
                                    height: 8,
                                    borderRadius: 4,
                                    backgroundColor: "#4F46E5",
                                  }}
                                />
                              )}
                            </View>
                            <Text
                              style={{
                                fontSize: 12,
                                fontWeight: isSel ? "700" : "normal",
                                color: isSel ? (isDark ? '#A5B4FC' : '#4338CA') : colors.textSecondary,
                              }}
                            >
                              {language === "ar" ? opt.labelAr : opt.labelEn}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  </View>

                  {/* Expected Date - Calendar input */}
                  <View style={{ marginBottom: 16 }}>
                    <Text
                      style={{
                        fontSize: 13,
                        fontWeight: "700",
                        color: colors.textSecondary,
                        textAlign: isRTL ? "right" : "left",
                        marginBottom: 6,
                      }}
                    >
                      {language === "ar"
                        ? "تاريخ الوصول المتوقع 📅"
                        : "Expected Arrival Date 📅"}
                    </Text>
                    <TouchableOpacity
                      onPress={() => setShowExpectedDatePicker(true)}
                      style={{
                        flexDirection: isRTL ? "row-reverse" : "row",
                        alignItems: "center",
                        justifyContent: "space-between",
                        backgroundColor: colors.inputBackground,
                        borderWidth: 1.5,
                        borderColor: colors.border,
                        borderRadius: 12,
                        padding: 12,
                      }}
                    >
                      <Text
                        style={{
                          fontSize: 14,
                          color: editingLabCaseFromDashboard.labCase.expectedDate ? colors.text : colors.textSecondary,
                        }}
                      >
                        {editingLabCaseFromDashboard.labCase.expectedDate ||
                          (language === "ar"
                            ? "اختر التاريخ من التقويم..."
                            : "Select from calendar...")}
                      </Text>
                      <Calendar size={18} color={colors.textSecondary} />
                    </TouchableOpacity>
                  </View>

                  {showExpectedDatePicker && (
                    <DateTimePicker
                      value={
                        editingLabCaseFromDashboard.labCase.expectedDate
                          ? new Date(editingLabCaseFromDashboard.labCase.expectedDate)
                          : new Date()
                      }
                      mode="date"
                      display="spinner"
                      onChange={(e, d) => {
                        setShowExpectedDatePicker(Platform.OS === "ios");
                        if (d) {
                          const formatted = d.toISOString().split("T")[0];
                          setEditingLabCaseFromDashboard((prev) => {
                            if (!prev) return null;
                            return {
                              ...prev,
                              labCase: { ...prev.labCase, expectedDate: formatted },
                            };
                          });
                        }
                      }}
                    />
                  )}

                  {/* Notes Input */}
                  <View style={{ marginBottom: 16 }}>
                    <Text
                      style={{
                        fontSize: 13,
                        fontWeight: "700",
                        color: colors.textSecondary,
                        textAlign: isRTL ? "right" : "left",
                        marginBottom: 4,
                      }}
                    >
                      {language === "ar" ? "الملاحظات" : "Notes"}
                    </Text>
                    <TextInput
                      multiline
                      numberOfLines={3}
                      value={editingLabCaseFromDashboard.labCase.notes || ""}
                      onChangeText={(text) =>
                        setEditingLabCaseFromDashboard((prev) => {
                          if (!prev) return null;
                          return {
                            ...prev,
                            labCase: { ...prev.labCase, notes: text },
                          };
                        })
                      }
                      style={{
                        backgroundColor: colors.inputBackground,
                        borderWidth: 1,
                        borderColor: colors.border,
                        borderRadius: 12,
                        padding: 10,
                        height: 60,
                        textAlignVertical: "top",
                        textAlign: isRTL ? "right" : "left",
                        fontSize: 13,
                        color: colors.text,
                      }}
                    />
                  </View>
                </ScrollView>
              )}

              <View
                style={{
                  flexDirection: isRTL ? "row-reverse" : "row",
                  gap: 10,
                  marginTop: 16,
                }}
              >
                <Button
                  title={language === "ar" ? "إلغاء" : "Cancel"}
                  variant="secondary"
                  style={{ flex: 1 }}
                  onPress={() => setEditingLabCaseFromDashboard(null)}
                />
                <Button
                  title={language === "ar" ? "حفظ التغييرات" : "Save Changes"}
                  style={{ flex: 1.5 }}
                  onPress={handleSaveLabCaseFromDashboard}
                />
              </View>
            </Card>
          </TouchableWithoutFeedback>
        </TouchableOpacity>
      </Modal>

      {/* ADD NEW LABORATORY CASE MODAL (Searchable Patient selection, Case selection, Lab Form) */}
      <Modal
        visible={showAddLabCaseModal}
        animationType="fade"
        transparent
        onRequestClose={() => setShowAddLabCaseModal(false)}
      >
        <TouchableOpacity
          activeOpacity={1}
          style={{
            flex: 1,
            backgroundColor: "rgba(15, 23, 42, 0.6)",
            justifyContent: "center",
            padding: 16,
          }}
          onPress={() => setShowAddLabCaseModal(false)}
        >
          <TouchableWithoutFeedback>
            <View
              style={{
                maxHeight: "85%",
                backgroundColor: colors.cardBackground,
                borderRadius: 20,
                padding: 20,
                shadowColor: "#000",
                shadowOffset: { width: 0, height: 10 },
                shadowOpacity: 0.15,
                shadowRadius: 15,
                elevation: 10,
              }}
            >
            {/* Header */}
            <View
              style={{
                flexDirection: isRTL ? "row-reverse" : "row",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 16,
                borderBottomWidth: 1,
                borderBottomColor: colors.border,
                paddingBottom: 12,
              }}
            >
              <Text style={{ fontSize: 18, fontWeight: "900", color: colors.text }}>
                {language === "ar" ? "إضافة طلب مخبري جديد 🔬" : "Add New Lab Case 🔬"}
              </Text>
              <TouchableOpacity onPress={() => setShowAddLabCaseModal(false)}>
                <X size={20} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
              {/* Step 1: Patient Selection from Archive */}
              {!selectedPatientIdForAddLab ? (
                <View style={{ gap: 12 }}>
                  <Text style={{ fontSize: 13, fontWeight: "700", color: colors.textSecondary, textAlign: isRTL ? "right" : "left" }}>
                    {language === "ar" ? "1. ابحث واختر مريضاً من الأرشيف:" : "1. Search & Select Patient:"}
                  </Text>
                  <View
                    style={{
                      flexDirection: isRTL ? "row-reverse" : "row",
                      alignItems: "center",
                      backgroundColor: colors.inputBackground,
                      borderRadius: 12,
                      borderWidth: 1,
                      borderColor: colors.border,
                      paddingHorizontal: 12,
                      height: 44,
                    }}
                  >
                    <Search size={16} color={colors.textSecondary} />
                    <TextInput
                      placeholder={language === "ar" ? "ابحث باسم المريض..." : "Search patient by name..."}
                      placeholderTextColor={colors.textSecondary}
                      value={addLabPatientSearch}
                      onChangeText={setAddLabPatientSearch}
                      style={{
                        flex: 1,
                        paddingHorizontal: 8,
                        textAlign: isRTL ? "right" : "left",
                        fontSize: 13,
                        color: colors.text,
                      }}
                    />
                    {addLabPatientSearch.length > 0 && (
                      <TouchableOpacity onPress={() => setAddLabPatientSearch("")}>
                        <X size={14} color={colors.textSecondary} />
                      </TouchableOpacity>
                    )}
                  </View>

                  {/* Filtered patients list */}
                  <View style={{ maxHeight: 200, borderWidth: 1, borderColor: colors.border, borderRadius: 12, overflow: "hidden" }}>
                    <ScrollView nestedScrollEnabled style={{ backgroundColor: isDark ? colors.surface : "#F8FAFC" }}>
                      {accounts
                        .filter(acc =>
                          acc.patientName.toLowerCase().includes(addLabPatientSearch.toLowerCase())
                        )
                        .map(acc => (
                          <TouchableOpacity
                            key={acc.id}
                            onPress={() => {
                              setSelectedPatientIdForAddLab(acc.id);
                              // Auto select case if only 1 case is available
                              if (acc.cases && acc.cases.length === 1) {
                                setSelectedCaseIdForAddLab(acc.cases[0].id);
                              }
                            }}
                            style={{
                              padding: 12,
                              borderBottomWidth: 1,
                              borderBottomColor: colors.border,
                              flexDirection: isRTL ? "row-reverse" : "row",
                              alignItems: "center",
                              justifyContent: "space-between",
                            }}
                          >
                            <Text style={{ fontSize: 13, fontWeight: "700", color: colors.text }}>
                              {acc.patientName}
                            </Text>
                            <Text style={{ fontSize: 11, color: colors.textSecondary }}>
                              {language === "ar"
                                ? `${acc.cases?.length || 0} حالات`
                                : `${acc.cases?.length || 0} cases`}
                            </Text>
                          </TouchableOpacity>
                        ))}
                      {accounts.filter(acc =>
                        acc.patientName.toLowerCase().includes(addLabPatientSearch.toLowerCase())
                      ).length === 0 && (
                        <View style={{ padding: 16, alignItems: "center" }}>
                          <Text style={{ fontSize: 12, color: colors.textSecondary }}>
                            {language === "ar" ? "لا يوجد مرضى مطابقين" : "No matching patients"}
                          </Text>
                        </View>
                      )}
                    </ScrollView>
                  </View>
                </View>
              ) : (
                // Selected Patient Info Card
                <View style={{ gap: 16 }}>
                  <View
                    style={{
                      flexDirection: isRTL ? "row-reverse" : "row",
                      justifyContent: "space-between",
                      alignItems: "center",
                      backgroundColor: isDark ? '#1E1B4B' : '#EFF6FF',
                      padding: 12,
                      borderRadius: 12,
                      borderWidth: 1,
                      borderColor: isDark ? '#3730A3' : '#BFDBFE',
                    }}
                  >
                    <View style={{ alignItems: isRTL ? "flex-end" : "flex-start" }}>
                      <Text style={{ fontSize: 11, color: isDark ? '#93C5FD' : '#1D4ED8', fontWeight: "700" }}>
                        {language === "ar" ? "المريض المختار:" : "Selected Patient:"}
                      </Text>
                      <Text style={{ fontSize: 14, fontWeight: "800", color: isDark ? '#DBEAFE' : '#1E3A8A', marginTop: 2 }}>
                        {accounts.find(a => a.id === selectedPatientIdForAddLab)?.patientName}
                      </Text>
                    </View>
                    <TouchableOpacity
                      onPress={() => {
                        setSelectedPatientIdForAddLab("");
                        setSelectedCaseIdForAddLab("");
                      }}
                      style={{
                        backgroundColor: isDark ? '#312E81' : '#DBEAFE',
                        paddingVertical: 4,
                        paddingHorizontal: 8,
                        borderRadius: 8,
                      }}
                    >
                      <Text style={{ fontSize: 11, color: isDark ? '#93C5FD' : '#1D4ED8', fontWeight: "bold" }}>
                        {language === "ar" ? "تغيير 🔄" : "Change 🔄"}
                      </Text>
                    </TouchableOpacity>
                  </View>

                  {/* Step 2: Case Selection */}
                  {!selectedCaseIdForAddLab ? (
                    <View style={{ gap: 10 }}>
                      <Text style={{ fontSize: 13, fontWeight: "700", color: colors.textSecondary, textAlign: isRTL ? "right" : "left" }}>
                        {language === "ar" ? "2. اختر الحالة العلاجية التابعة للمريض:" : "2. Select Treatment Case:"}
                      </Text>
                      <View style={{ borderWidth: 1, borderColor: colors.border, borderRadius: 12, overflow: "hidden" }}>
                        {(accounts.find(a => a.id === selectedPatientIdForAddLab)?.cases || []).map(c => (
                          <TouchableOpacity
                            key={c.id}
                            onPress={() => setSelectedCaseIdForAddLab(c.id)}
                            style={{
                              padding: 12,
                              borderBottomWidth: 1,
                              borderBottomColor: colors.border,
                              backgroundColor: isDark ? colors.surface : "#F8FAFC",
                              flexDirection: isRTL ? "row-reverse" : "row",
                              justifyContent: "space-between",
                              alignItems: "center",
                            }}
                          >
                            <View style={{ alignItems: isRTL ? "flex-end" : "flex-start" }}>
                              <Text style={{ fontSize: 13, fontWeight: "700", color: colors.text }}>
                                {c.title}
                              </Text>
                              <Text style={{ fontSize: 11, color: colors.textSecondary, marginTop: 2 }}>
                                {language === "ar"
                                  ? `حالة: ${c.status === "active" ? "نشط" : "مغلق"}`
                                  : `Status: ${c.status}`}
                              </Text>
                            </View>
                            <Text style={{ fontSize: 12, fontWeight: "800", color: "#4F46E5" }}>
                              {c.totalCost.toLocaleString()} {currencySymbol}
                            </Text>
                          </TouchableOpacity>
                        ))}
                        {(accounts.find(a => a.id === selectedPatientIdForAddLab)?.cases || []).length === 0 && (
                          <View style={{ padding: 16, alignItems: "center" }}>
                            <Text style={{ fontSize: 12, color: colors.textSecondary }}>
                              {language === "ar" ? "لا توجد حالات علاجية لهذا المريض" : "No cases for this patient"}
                            </Text>
                          </View>
                        )}
                      </View>
                    </View>
                  ) : (
                    // Selected Case Info Card & Lab Form
                    <View style={{ gap: 14 }}>
                      <View
                        style={{
                          flexDirection: isRTL ? "row-reverse" : "row",
                          justifyContent: "space-between",
                          alignItems: "center",
                          backgroundColor: isDark ? '#064E3B' : '#F0FDF4',
                          padding: 12,
                          borderRadius: 12,
                          borderWidth: 1,
                          borderColor: isDark ? '#047857' : '#BBF7D0',
                        }}
                      >
                        <View style={{ alignItems: isRTL ? "flex-end" : "flex-start" }}>
                          <Text style={{ fontSize: 11, color: isDark ? '#6EE7B7' : '#15803D', fontWeight: "700" }}>
                            {language === "ar" ? "الحالة العلاجية المختارة:" : "Selected Case:"}
                          </Text>
                          <Text style={{ fontSize: 13, fontWeight: "800", color: isDark ? '#A7F3D0' : '#166534', marginTop: 2 }}>
                            {
                              (accounts.find(a => a.id === selectedPatientIdForAddLab)?.cases || []).find(
                                c => c.id === selectedCaseIdForAddLab,
                              )?.title
                            }
                          </Text>
                        </View>
                        <TouchableOpacity
                          onPress={() => setSelectedCaseIdForAddLab("")}
                          style={{
                            backgroundColor: isDark ? '#022C22' : '#DCFCE7',
                            paddingVertical: 4,
                            paddingHorizontal: 8,
                            borderRadius: 8,
                          }}
                        >
                          <Text style={{ fontSize: 11, color: isDark ? '#6EE7B7' : '#15803D', fontWeight: "bold" }}>
                            {language === "ar" ? "تغيير 🔄" : "Change 🔄"}
                          </Text>
                        </TouchableOpacity>
                      </View>

                      {/* Lab Name Input */}
                      <Input
                        label={language === "ar" ? "اسم المختبر / المخبري" : "Lab / Technician Name"}
                        placeholder={language === "ar" ? "مثال: مختبر دمشق التخصصي" : "e.g. Damascus Dental Lab"}
                        value={addLabCaseForm.labName}
                        onChangeText={text => setAddLabCaseForm(prev => ({ ...prev, labName: text }))}
                      />

                      {/* Lab Status Selector */}
                      <View>
                        <Text style={{ fontSize: 13, fontWeight: "700", color: colors.textSecondary, textAlign: isRTL ? "right" : "left", marginBottom: 6 }}>
                          {language === "ar" ? "حالة الطلب المخبري" : "Lab Request Status"}
                        </Text>
                        <View style={{ gap: 8 }}>
                          {[
                            { value: "sent", labelAr: "1. اكتشاف حالة مخبرية 🧪", labelEn: "1. Registered Case 🧪" },
                            { value: "contacted", labelAr: "2. تم التواصل مع المخبري 📞", labelEn: "2. Contacted Lab Tech 📞" },
                            { value: "received", labelAr: "3. تم الاستلام ✅", labelEn: "3. Received ✅" },
                          ].map(opt => {
                            const isSel = addLabCaseForm.status === opt.value;
                            return (
                              <TouchableOpacity
                                key={opt.value}
                                onPress={() => setAddLabCaseForm(prev => ({ ...prev, status: opt.value as any }))}
                                style={{
                                  flexDirection: isRTL ? "row-reverse" : "row",
                                  alignItems: "center",
                                  padding: 12,
                                  borderRadius: 10,
                                  borderWidth: 1.5,
                                  borderColor: isSel ? "#4F46E5" : colors.border,
                                  backgroundColor: isSel ? (isDark ? '#312E81' : '#EEF2FF') : (isDark ? colors.surface : '#FFFFFF'),
                                  gap: 8,
                                }}
                              >
                                <View
                                  style={{
                                    width: 16,
                                    height: 16,
                                    borderRadius: 8,
                                    borderWidth: 2,
                                    borderColor: isSel ? "#4F46E5" : colors.textSecondary,
                                    justifyContent: "center",
                                    alignItems: "center",
                                  }}
                                >
                                  {isSel && (
                                    <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: "#4F46E5" }} />
                                  )}
                                </View>
                                <Text style={{ fontSize: 13, fontWeight: isSel ? "700" : "normal", color: isSel ? (isDark ? '#A5B4FC' : '#4338CA') : colors.textSecondary, textAlign: isRTL ? "right" : "left" }}>
                                  {language === "ar" ? opt.labelAr : opt.labelEn}
                                </Text>
                              </TouchableOpacity>
                            );
                          })}
                        </View>
                      </View>

                      {/* Expected Date Input */}
                      <Input
                        label={language === "ar" ? "تاريخ الوصول المتوقع" : "Expected Arrival Date"}
                        placeholder={language === "ar" ? "مثال: بعد غد، الخميس القادم" : "e.g. Day after tomorrow, next Thursday"}
                        value={addLabCaseForm.expectedDate}
                        onChangeText={text => setAddLabCaseForm(prev => ({ ...prev, expectedDate: text }))}
                      />

                      {/* Notes Input */}
                      <View style={{ marginBottom: 12 }}>
                        <Text style={{ fontSize: 13, fontWeight: "700", color: colors.textSecondary, textAlign: isRTL ? "right" : "left", marginBottom: 4 }}>
                          {language === "ar" ? "تفاصيل وملاحظات الطلب" : "Order Details & Notes"}
                        </Text>
                        <TextInput
                          multiline
                          numberOfLines={3}
                          placeholder={language === "ar" ? "مثال: تلبيسة زيركون لون A2 للسن 11..." : "e.g. Zircon crown shade A2 for tooth 11..."}
                          placeholderTextColor={colors.textSecondary}
                          value={addLabCaseForm.notes}
                          onChangeText={text => setAddLabCaseForm(prev => ({ ...prev, notes: text }))}
                          style={{
                            backgroundColor: colors.inputBackground,
                            borderWidth: 1,
                            borderColor: colors.border,
                            borderRadius: 12,
                            padding: 12,
                            height: 70,
                            textAlignVertical: "top",
                            textAlign: isRTL ? "right" : "left",
                            color: colors.text,
                            fontSize: 14,
                          }}
                        />
                      </View>
                    </View>
                  )}
                </View>
              )}
            </ScrollView>

            {/* Footer buttons */}
            <View
              style={{
                flexDirection: isRTL ? "row-reverse" : "row",
                gap: 10,
                marginTop: 16,
                borderTopWidth: 1,
                borderTopColor: colors.border,
                paddingTop: 12,
              }}
            >
              <Button
                title={language === "ar" ? "إلغاء" : "Cancel"}
                variant="secondary"
                style={{ flex: 1 }}
                onPress={() => {
                  setShowAddLabCaseModal(false);
                  setSelectedPatientIdForAddLab("");
                  setSelectedCaseIdForAddLab("");
                  setAddLabPatientSearch("");
                  setAddLabCaseForm({
                    labName: "",
                    status: "contacted",
                    expectedDate: "",
                    notes: "",
                  });
                }}
              />
              {selectedPatientIdForAddLab && selectedCaseIdForAddLab && (
                <Button
                  title={language === "ar" ? "إضافة الطلب 🔬" : "Add Order 🔬"}
                  style={{ flex: 1.5 }}
                  onPress={handleSaveNewLabCase}
                />
              )}
            </View>
            </View>
          </TouchableWithoutFeedback>
        </TouchableOpacity>
      </Modal>

      {/* Quick Date Picker Modal for Quick Status Progression */}
      {showQuickDatePicker && (
        <DateTimePicker 
          value={quickProgressDate} 
          mode="date" 
          title={language === "ar" ? "تاريخ الاستلام المتوقع 📅" : "Expected Delivery Date 📅"}
          onChange={(event: any, d?: Date) => {
            setShowQuickDatePicker(false);
            if (event.type === 'set' && d) {
              setQuickProgressDate(d);
              if (quickProgressingLabCase) {
                const dateStr = d.toISOString().split("T")[0];
                handleQuickProgressLabStatus(
                  quickProgressingLabCase.accountId,
                  quickProgressingLabCase.caseId,
                  quickProgressingLabCase.labCase,
                  dateStr
                );
              }
            }
          }} 
        />
      )}
    </View>
  );
}

function StatItem({
  icon: Icon,
  label,
  value,
  color,
  onPress,
}: {
  icon: any;
  label: string;
  value: string;
  color: string;
  onPress?: () => void;
}) {
  return (
    <TouchableOpacity
      style={styles.statContainer}
      disabled={!onPress}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View
        style={[
          styles.statIconContainer,
          {
            backgroundColor: `${color}15`,
            borderColor: `${color}20`,
            borderWidth: 1,
          },
        ]}
      >
        <Icon size={18} color={color} />
      </View>
      <Text style={[styles.statLabel, { color }]}>{label}</Text>
      <Text style={styles.statValue}>{value}</Text>
    </TouchableOpacity>
  );
}

function DetailItem({
  icon: Icon,
  label,
  value,
  isLast,
}: {
  icon: any;
  label: string;
  value: string;
  isLast: boolean;
}) {
  return (
    <View style={[styles.detailItem, !isLast && styles.detailItemBorder]}>
      <View style={styles.detailInfo}>
        <Text style={styles.detailLabel}>{label}</Text>
        <Text style={styles.detailValue} numberOfLines={1}>
          {value}
        </Text>
      </View>
      <View style={styles.detailIconContainer}>
        <Icon size={18} color="#4F46E5" />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F8FAFC" },
  flex1: { flex: 1 },
  headerBackground: {
    height: 180,
    backgroundColor: "#0F172A",
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
    overflow: "hidden",
  },
  headerDecoration1: {
    position: "absolute",
    top: 0,
    right: 0,
    width: 200,
    height: 200,
    backgroundColor: "rgba(79, 70, 229, 0.2)",
    borderRadius: 999,
    marginRight: -60,
    marginTop: -60,
  },
  headerDecoration2: {
    position: "absolute",
    bottom: 0,
    left: 0,
    width: 100,
    height: 100,
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    borderRadius: 999,
    marginLeft: -30,
    marginBottom: -30,
  },
  headerTop: {
    paddingHorizontal: 24,
    paddingTop: Platform.OS === "ios" ? 10 : 30,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  headerTitleContainer: { alignItems: "flex-end", flex: 1 },
  headerTitle: { color: "white", fontSize: 18, fontWeight: "900" },
  badgeRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  badgeText: {
    fontSize: 8,
    fontWeight: "700",
    color: "#94A3B8",
    textDecorationLine: "underline",
    textTransform: "uppercase",
    letterSpacing: 1,
  },
  scrollContent: { paddingBottom: 160, paddingTop: 100 },
  content: { paddingHorizontal: 20 },
  profileCard: {
    alignItems: "center",
    paddingVertical: 24,
    shadowColor: "#4F46E5",
    shadowOpacity: 0.1,
    shadowRadius: 20,
    elevation: 8,
  },
  avatarContainer: {
    height: 88,
    width: 88,
    borderRadius: 32,
    backgroundColor: "#F8FAFC",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
    borderWidth: 3,
    borderColor: "white",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
    overflow: "visible",
    position: "relative",
  },
  avatarInner: {
    height: "100%",
    width: "100%",
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#EEF2FF",
    overflow: "hidden",
  },
  verificationBadge: {
    position: "absolute",
    bottom: -4,
    right: -4,
    height: 28,
    width: 28,
    backgroundColor: "#4F46E5",
    borderWidth: 3,
    borderColor: "white",
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  userInfo: { alignItems: "center" },
  userName: { fontSize: 20, fontWeight: "900", color: "#0F172A" },
  authBadge: {
    marginTop: 8,
    backgroundColor: "#ECFDF5",
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "#D1FAE5",
    shadowColor: "#10B981",
    shadowOpacity: 0.05,
    shadowRadius: 4,
    marginBottom: 12,
  },
  authBadgeText: {
    color: "#047857",
    fontSize: 9,
    fontWeight: "900",
    textTransform: "uppercase",
    letterSpacing: 1.5,
  },
  roleBadge: {
    paddingHorizontal: 20,
    paddingVertical: 6,
    borderRadius: 14,
    borderWidth: 1,
  },
  roleBadgeText: {
    fontSize: 11,
    fontWeight: "900",
    textTransform: "uppercase",
    letterSpacing: 1.5,
    textAlign: "center",
  },
  statsRow: {
    flexDirection: "row-reverse",
    width: "100%",
    marginTop: 24,
    borderTopWidth: 1,
    borderTopColor: "#F8FAFC",
    paddingTop: 16,
    justifyContent: "space-between",
    paddingHorizontal: 0,
    alignItems: "center",
  },
  statContainer: { alignItems: "center", flex: 1, justifyContent: "center" },
  statIconContainer: {
    height: 44,
    width: 44,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 6,
  },
  statLabel: {
    fontSize: 8,
    fontWeight: "900",
    color: "#94A3B8",
    marginBottom: 2,
    textTransform: "uppercase",
    letterSpacing: 0,
  },
  statValue: { fontSize: 11, fontWeight: "900", color: "#1E293B" },
  statsDivider: {
    width: 1,
    height: 32,
    backgroundColor: "#F1F5F9",
    marginTop: 4,
  },
  section: { marginTop: 24 },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: 8,
    marginBottom: 16,
    paddingHorizontal: 8,
  },
  sectionLabel: {
    fontSize: 10,
    fontWeight: "900",
    color: "#94A3B8",
    textTransform: "uppercase",
    letterSpacing: 2,
  },
  detailsCard: {
    backgroundColor: "white",
    borderRadius: 32,
    padding: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
    borderWidth: 1,
    borderColor: "#F1F5F9",
  },
  detailItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 16,
  },
  actionItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 16,
  },
  detailItemBorder: { borderBottomWidth: 1, borderBottomColor: "#F8FAFC" },
  detailInfo: { alignItems: "flex-end", flex: 1, paddingRight: 16 },
  detailLabel: {
    fontSize: 8,
    fontWeight: "900",
    color: "#CBD5E1",
    textTransform: "uppercase",
    letterSpacing: 2,
    textAlign: "right",
    marginBottom: 4,
  },
  detailValue: {
    fontSize: 14,
    fontWeight: "700",
    color: "#334155",
    textAlign: "right",
  },
  detailIconContainer: {
    height: 48,
    width: 48,
    backgroundColor: "#F8FAFC",
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#F8FAFC",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 1,
  },
  alertBox: {
    marginTop: 32,
    backgroundColor: "#FFFBEB",
    padding: 24,
    borderRadius: 32,
    flexDirection: "row",
    alignItems: "center",
    gap: 20,
    borderWidth: 1,
    borderColor: "#FEF3C7",
  },
  alertIconContainer: {
    height: 48,
    width: 48,
    backgroundColor: "#FEF3C7",
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  alertTitle: {
    fontSize: 14,
    fontWeight: "900",
    color: "#78350F",
    textAlign: "right",
  },
  alertDescription: {
    fontSize: 10,
    fontWeight: "500",
    color: "#D97706",
    textAlign: "right",
    marginTop: 4,
    lineHeight: 16,
  },
  alertLogoutBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: 6,
    marginTop: 12,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: "rgba(217, 119, 6, 0.1)",
  },
  alertLogoutText: { fontSize: 11, fontWeight: "900", color: "#D97706" },
  footer: { marginTop: 40 },
  modalBg: { flex: 1, backgroundColor: "#F8FAFC" },
  modalPadding: { padding: 24 },
  modalHeader: {
    flexDirection: "row-reverse",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 24,
    backgroundColor: "white",
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  modalTitle: { fontSize: 18, fontWeight: "900", color: "#1E293B" },
  inputLabel: {
    fontSize: 14,
    fontWeight: "700",
    color: "#64748B",
    marginBottom: 8,
    marginTop: 12,
    textAlign: "right",
  },
  padding24: { padding: 24 },
  materialsHeader: {
    flexDirection: "row-reverse",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 24,
    marginBottom: 12,
    flexWrap: "wrap",
    gap: 8,
  },
  materialsTitle: { fontSize: 13, fontWeight: "900", color: "#1E293B" },
  addMaterialBtn: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#4F46E5",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  addMaterialText: { color: "white", fontSize: 11, fontWeight: "800" },
  materialRow: {
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  materialName: {
    flex: 1,
    textAlign: "right",
    marginRight: 12,
    fontSize: 13,
    fontWeight: "700",
    color: "#334155",
  },
  qtyBox: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#F8FAFC",
    padding: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#F1F5F9",
  },
  qtyInput: {
    width: 40,
    textAlign: "center",
    fontWeight: "900",
    color: "#4F46E5",
    fontSize: 14,
  },
  qtyUnit: { fontSize: 10, color: "#94A3B8", fontWeight: "700" },
  pickerOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.4)",
    justifyContent: "center",
    padding: 24,
  },
  pickerContent: { padding: 24, maxHeight: "80%" },
  pickerHeader: {
    flexDirection: "row-reverse",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  pickerTitle: { fontSize: 16, fontWeight: "900", color: "#0F172A" },
  pickerSearch: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#F1F5F9",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    marginBottom: 16,
  },
  pickerSearchInput: {
    flex: 1,
    textAlign: "right",
    fontSize: 13,
    fontWeight: "700",
  },
  pickerItem: {
    flexDirection: "row-reverse",
    justifyContent: "space-between",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  pickerItemName: { fontSize: 14, fontWeight: "700", color: "#334155" },
  pickerItemUnit: { fontSize: 11, color: "#94A3B8", fontWeight: "700" },
  templateScroll: { paddingHorizontal: 24, gap: 12, paddingBottom: 8 },
  templateMiniCard: { width: 140, padding: 12, gap: 4 },
  templateMiniHeader: {
    flexDirection: "row-reverse",
    justifyContent: "space-between",
    alignItems: "center",
  },
  templateMiniTitle: { fontSize: 12, fontWeight: "900", color: "#1E293B" },
  templateMiniTags: { fontSize: 9, color: "#94A3B8", fontWeight: "800" },
  branding: { alignItems: "center", marginTop: 48, paddingBottom: 40 },
  brandingDivider: {
    height: 4,
    width: 48,
    backgroundColor: "#F1F5F9",
    borderRadius: 999,
    marginBottom: 16,
  },
  brandingText: {
    fontSize: 10,
    fontWeight: "900",
    color: "#CBD5E1",
    textTransform: "uppercase",
    letterSpacing: 6,
    textAlign: "center",
    lineHeight: 18,
  },
  statsHeaderTitle: {
    fontSize: 16,
    fontWeight: "900",
    color: "#1E293B",
    textAlign: "right",
    marginBottom: 16,
  },
  dateTimeRow: { flexDirection: "row-reverse", gap: 12, marginBottom: 24 },
  datePickerBtn: {
    flex: 1,
    backgroundColor: "#F1F5F9",
    padding: 12,
    borderRadius: 16,
    alignItems: "flex-end",
  },
  datePickerLabel: { fontSize: 10, color: "#94A3B8", fontWeight: "700" },
  datePickerValue: {
    fontSize: 14,
    color: "#4F46E5",
    fontWeight: "900",
    marginTop: 4,
  },
  statsGrid: { gap: 16, marginTop: 8 },
  statBox: {
    backgroundColor: "#F8FAFC",
    padding: 20,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: "#F1F5F9",
    alignItems: "center",
  },
  statBoxRow: { flexDirection: "row-reverse", gap: 16 },
  statBoxSmall: {
    backgroundColor: "#F8FAFC",
    padding: 16,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: "#F1F5F9",
    alignItems: "center",
  },
  statBoxLabel: {
    fontSize: 11,
    color: "#94A3B8",
    fontWeight: "800",
    marginBottom: 6,
  },
  statBoxValue: { fontSize: 20, fontWeight: "900", color: "#1E293B" },
  statsDetailsCard: {
    backgroundColor: "#F8FAFC",
    padding: 20,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: "#F1F5F9",
  },
  statsDetailsTitle: {
    fontSize: 13,
    fontWeight: "900",
    color: "#1E293B",
    textAlign: "right",
    marginBottom: 12,
  },
  statsDetailItem: {
    flexDirection: "row-reverse",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  statsDetailName: { fontSize: 13, color: "#64748B", fontWeight: "700" },
  statsDetailCount: { fontSize: 13, color: "#1E293B", fontWeight: "900" },
  statsDetailValue: { fontSize: 13, color: "#4F46E5", fontWeight: "900" },
  statsDetailDivider: {
    height: 1,
    backgroundColor: "#F1F5F9",
    marginVertical: 12,
  },
  emptyStatsText: {
    fontSize: 11,
    color: "#CBD5E1",
    textAlign: "center",
    marginVertical: 8,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "flex-end",
  },
  bottomSheetContent: {
    backgroundColor: "white",
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    padding: 24,
    paddingBottom: 40,
  },
  drillDownContainer: {
    backgroundColor: "#F0F9FF",
    borderRadius: 20,
    padding: 16,
    marginTop: -8,
    borderWidth: 1,
    borderColor: "#BAE6FD",
  },
  drillDownTitle: {
    fontSize: 12,
    fontWeight: "900",
    color: "#0369A1",
    textAlign: "right",
    marginBottom: 12,
  },
  drillDownItem: {
    flexDirection: "row-reverse",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  drillInfo: { flex: 1, alignItems: "flex-end" },
  drillName: { fontSize: 14, fontWeight: "900", color: "#1E293B" },
  drillSub: { fontSize: 11, color: "#94A3B8", fontWeight: "700", marginTop: 2 },
  drillDownName: { fontSize: 13, fontWeight: "800", color: "#1E293B" },
  drillDownSub: { fontSize: 9, color: "#64748B" },
  drillDownValue: { fontSize: 12, fontWeight: "900", color: "#EF4444" },
  drillValue: { fontSize: 13, fontWeight: "900" },
  orderCard: { padding: 20, marginBottom: 16 },
  orderHeaderRow: {
    flexDirection: "row-reverse",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  statusBadgeText: { fontSize: 10, color: "white", fontWeight: "900" },
  orderNumber: { fontSize: 12, fontWeight: "800", color: "#64748B" },
  orderWarehouseInfo: {
    backgroundColor: "#F8FAFC",
    padding: 12,
    borderRadius: 12,
    marginBottom: 12,
  },
  warehouseName: {
    fontSize: 14,
    fontWeight: "900",
    color: "#1E293B",
    textAlign: "right",
  },
  warehousePhone: {
    fontSize: 12,
    color: "#64748B",
    textAlign: "right",
    marginTop: 4,
  },
  orderItems: {
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
    marginBottom: 12,
  },
  orderItemText: {
    fontSize: 13,
    color: "#334155",
    textAlign: "right",
    marginBottom: 4,
  },
  orderFooter: {
    flexDirection: "row-reverse",
    justifyContent: "space-between",
    alignItems: "center",
  },
  orderTotal: { fontSize: 15, fontWeight: "900", color: "#4F46E5" },
  receivedBtn: { minWidth: 120 },
  addLocBtn: {
    backgroundColor: "#8B5CF6",
    padding: 12,
    borderRadius: 12,
    height: 48,
    justifyContent: "center",
    marginTop: 4,
  },
  locationRow: {
    flexDirection: "row-reverse",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  locationText: {
    fontSize: 14,
    fontWeight: "700",
    color: "#334155",
    textAlign: "right",
  },
  emptyState: { paddingVertical: 60, alignItems: "center" },
  emptyText: { color: "#CBD5E1", fontWeight: "700", marginTop: 12 },
  filterCard: {
    padding: 16,
    marginBottom: 24,
    backgroundColor: "white",
    borderRadius: 24,
    borderWidth: 1,
    borderColor: "#F1F5F9",
  },
  filterTitle: {
    fontSize: 13,
    fontWeight: "900",
    color: "#64748B",
    marginBottom: 12,
    textAlign: "right",
  },
  filterRow: { flexDirection: "row-reverse", gap: 12 },
  filterBox: {
    flex: 1,
    backgroundColor: "#F8FAFC",
    padding: 12,
    borderRadius: 12,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#F1F5F9",
  },
  filterLabel: { fontSize: 10, color: "#94A3B8", fontWeight: "800" },
  filterValue: {
    fontSize: 13,
    fontWeight: "900",
    color: "#0F172A",
    marginTop: 4,
  },
});
