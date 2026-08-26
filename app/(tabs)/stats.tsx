import React, { useState, useEffect, useMemo, useCallback } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  StyleSheet,
  ActivityIndicator,
  Platform,
  RefreshControl,
  StatusBar,
  Modal,
  FlatList,
  Alert,
} from "react-native";
import {
  BarChart3,
  TrendingUp,
  Users,
  DollarSign,
  Package,
  ShoppingCart,
  Star,
  Clock,
  ShieldCheck,
  ChevronRight,
  LayoutGrid,
  CheckCircle2,
  X,
  FileText,
  AlertTriangle,
  ChevronLeft,
  Calendar,
  Trash2,
  RefreshCw,
} from "lucide-react-native";
import { Card, Button, Input } from "../../components/UI";
import { useTheme } from "../../context/ThemeContext";
import { useAuth, getCurrencySymbol } from "../../context/AuthContext";
import { useData } from "../../context/DataContext";
import { useTranslation } from "../../utils/translations";
import { router } from 'expo-router';
import { useIsFocused } from '@react-navigation/native';
import {
  collection,
  query,
  where,
  getDocs,
  orderBy,
  limit,
  doc,
  updateDoc,
  deleteDoc,
} from "firebase/firestore";
import { db } from "../../services/firebase";
import * as FileSystem from "expo-file-system";
import AsyncStorage from "@react-native-async-storage/async-storage";
import DateTimePicker from "../../components/SafeDateTimePicker";
import { calculateFinancials } from "../../utils/finance";

const ACCOUNTS_FILE =
  Platform.OS === "web"
    ? "dento_accounts_v3"
    : `${FileSystem.documentDirectory || ""}dento_accounts_v3.json`;

const INVENTORY_FILE =
  Platform.OS === "web"
    ? "dento_inventory_v3"
    : `${FileSystem.documentDirectory || ""}dento_inventory_v3.json`;

const EXPENSES_FILE =
  Platform.OS === "web"
    ? "dento_expenses_v3"
    : `${FileSystem.documentDirectory || ""}dento_expenses_v3.json`;

const ASSISTANTS_FILE =
  Platform.OS === "web"
    ? "dento_assistants_v3"
    : `${FileSystem.documentDirectory || ""}dento_assistants_v3.json`;

export default function StatisticsScreen() {
  const { colors, isDark } = useTheme();

  // Dynamically apply theme colors to styles
  if ((styles as any).container) (styles as any).container = { ...(styles as any).container, backgroundColor: colors.background };
  if ((styles as any).appBar) (styles as any).appBar = { ...(styles as any).appBar, backgroundColor: colors.surface, borderBottomColor: colors.border };
  if ((styles as any).headerTitle) (styles as any).headerTitle = { ...(styles as any).headerTitle, color: colors.text };
  if ((styles as any).headerSubtitle) (styles as any).headerSubtitle = { ...(styles as any).headerSubtitle, color: colors.textSecondary };
  if ((styles as any).iconContainer) (styles as any).iconContainer = { ...(styles as any).iconContainer, backgroundColor: colors.inputBackground, borderColor: colors.border };
  if ((styles as any).filterCard) (styles as any).filterCard = { ...(styles as any).filterCard, backgroundColor: colors.surface, borderColor: colors.border };
  if ((styles as any).filterBox) (styles as any).filterBox = { ...(styles as any).filterBox, backgroundColor: colors.inputBackground, borderColor: colors.border };
  if ((styles as any).filterValue) (styles as any).filterValue = { ...(styles as any).filterValue, color: colors.text };
  if ((styles as any).statValue) (styles as any).statValue = { ...(styles as any).statValue, color: colors.text };
  if ((styles as any).sectionTitle) (styles as any).sectionTitle = { ...(styles as any).sectionTitle, color: colors.text };
  if ((styles as any).adminName) (styles as any).adminName = { ...(styles as any).adminName, color: colors.text };
  if ((styles as any).miniStat) (styles as any).miniStat = { ...(styles as any).miniStat, backgroundColor: colors.inputBackground };
  if ((styles as any).miniStatText) (styles as any).miniStatText = { ...(styles as any).miniStatText, color: colors.textSecondary };
  if ((styles as any).modalContent) (styles as any).modalContent = { ...(styles as any).modalContent, backgroundColor: colors.surface };
  if ((styles as any).modalTitle) (styles as any).modalTitle = { ...(styles as any).modalTitle, color: colors.text };
  if ((styles as any).drillDownItem) (styles as any).drillDownItem = { ...(styles as any).drillDownItem, borderBottomColor: colors.border };
  if ((styles as any).drillName) (styles as any).drillName = { ...(styles as any).drillName, color: colors.text };
  if ((styles as any).deleteConfirmContent) (styles as any).deleteConfirmContent = { ...(styles as any).deleteConfirmContent, backgroundColor: colors.surface };
  if ((styles as any).deleteConfirmTitle) (styles as any).deleteConfirmTitle = { ...(styles as any).deleteConfirmTitle, color: colors.text };
  if ((styles as any).deleteConfirmMessage) (styles as any).deleteConfirmMessage = { ...(styles as any).deleteConfirmMessage, backgroundColor: colors.inputBackground, color: colors.text };
  if ((styles as any).deleteBtnCancel) (styles as any).deleteBtnCancel = { ...(styles as any).deleteBtnCancel, backgroundColor: colors.inputBackground, borderColor: colors.border };
  if ((styles as any).deleteBtnCancelText) (styles as any).deleteBtnCancelText = { ...(styles as any).deleteBtnCancelText, color: colors.textSecondary };
  if ((styles as any).deleteAlertIconContainer) (styles as any).deleteAlertIconContainer = { ...(styles as any).deleteAlertIconContainer, backgroundColor: isDark ? '#450a0a' : '#FEE2E2' };

  const { profile, language } = useAuth();
  const isFocused = useIsFocused();
  const { fetchFinancialsForPeriod, assistants, inventory, accounts, expenses } = useData();
  const { t, isRTL } = useTranslation(language);

  // Calculate All-Time Debts List and Total (without date filter)
  const allTimeDebtsList = useMemo(() => {
    const list: { patientId: string; patientName: string; debt: number; cases: any[] }[] = [];
    (accounts || []).forEach(acc => {
      let patientDebt = 0;
      const patientCases: any[] = [];
      (acc.cases || []).forEach(c => {
        if (c.status === 'active' || c.status === 'completed') {
          const totalCost = Number(c.totalCost || 0);
          const totalPaid = (c.payments || []).reduce((sum, p) => sum + Number(p.amount || 0), 0);
          const debt = Math.max(0, totalCost - totalPaid);
          if (debt > 0) {
            patientDebt += debt;
            patientCases.push({
              caseId: c.id,
              title: c.title,
              totalCost,
              totalPaid,
              debt
            });
          }
        }
      });
      if (patientDebt > 0) {
        list.push({
          patientId: acc.id,
          patientName: acc.patientName,
          debt: patientDebt,
          cases: patientCases
        });
      }
    });
    return list.sort((a, b) => b.debt - a.debt);
  }, [accounts]);

  const totalDebtsAllTime = useMemo(() => {
    return allTimeDebtsList.reduce((sum, item) => sum + item.debt, 0);
  }, [allTimeDebtsList]);

  // Calculate All-Time Total Expenses (without date filter)
  const totalExpensesAllTime = useMemo(() => {
    return (expenses || []).reduce((sum, e) => sum + Number(e.amount || 0), 0);
  }, [expenses]);

  // Calculate All-Time Assistant Withdrawn Shares
  const totalAssistantWithdrawnAllTime = useMemo(() => {
    return (expenses || [])
      .filter(e => e.category === 'assistant_payment')
      .reduce((sum, e) => sum + Number(e.amount || 0), 0);
  }, [expenses]);

  // Dynamic RTL/LTR style overrides for StatisticsScreen
  const dir = isRTL ? "row-reverse" : "row";
  (styles as any).header = { ...(styles as any).header, flexDirection: dir };
  (styles as any).headerTitleContainer = {
    ...(styles as any).headerTitleContainer,
    alignItems: isRTL ? "flex-end" : "flex-start",
  };
  (styles as any).filterTitle = {
    ...(styles as any).filterTitle,
    textAlign: isRTL ? "right" : "left",
  };
  (styles as any).filterRow = {
    ...(styles as any).filterRow,
    flexDirection: dir,
  };
  (styles as any).summaryGrid = {
    ...(styles as any).summaryGrid,
    flexDirection: dir,
  };
  (styles as any).sectionTitle = {
    ...(styles as any).sectionTitle,
    textAlign: isRTL ? "right" : "left",
  };
  (styles as any).adminCard = {
    ...(styles as any).adminCard,
    flexDirection: dir,
  };
  (styles as any).adminInfo = {
    ...(styles as any).adminInfo,
    alignItems: isRTL ? "flex-end" : "flex-start",
  };
  (styles as any).adminStatsRow = {
    ...(styles as any).adminStatsRow,
    flexDirection: dir,
  };
  (styles as any).miniStat = {
    ...(styles as any).miniStat,
    flexDirection: dir,
  };
  (styles as any).modalHeader = {
    ...(styles as any).modalHeader,
    flexDirection: dir,
  };
  (styles as any).drillDownItem = {
    ...(styles as any).drillDownItem,
    flexDirection: dir,
  };
  (styles as any).drillInfo = {
    ...(styles as any).drillInfo,
    alignItems: isRTL ? "flex-end" : "flex-start",
  };

  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<any>({});
  const [refreshing, setRefreshing] = useState(false);
  const [cardLoading, setCardLoading] = useState<{ [key: string]: boolean }>({});

  const refreshUserStats = async () => {
    setCardLoading((prev) => ({ ...prev, users: true }));
    try {
      const usersSnap = await getDocs(collection(db, "users"));
      const allUsers = usersSnap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as any),
      }));

      const approvedAdmins = allUsers.filter(
        (u) => u.role === "admin" && u.isApproved === true,
      );
      const deactivatedAdmins = allUsers.filter(
        (u) =>
          u.role === "admin" && u.isApproved !== true && u.isRejected !== true && (u.isDeactivated === true || !!u.approvedBy),
      );
      const pendingAdmins = allUsers.filter(
        (u) =>
          u.role === "admin" && u.isApproved !== true && u.isRejected !== true && u.isDeactivated !== true && !u.approvedBy,
      );
      const approvedWarehouses = allUsers.filter(
        (u) => u.role === "warehouse" && u.isApproved === true,
      );
      const approvedDoctors = allUsers.filter(
        (u) => u.role === "doctor" && u.isApproved === true,
      );
      const rejectedDoctors = allUsers.filter(
        (u) => u.role === "doctor" && u.isRejected === true,
      );
      const rejectedWarehouses = allUsers.filter(
        (u) => u.role === "warehouse" && u.isRejected === true,
      );
      const deactivatedWarehouses = allUsers.filter(
        (u) =>
          u.role === "warehouse" && u.isApproved !== true && u.isRejected !== true && (u.isDeactivated === true || !!u.approvedBy),
      );
      const pendingWarehouses = allUsers.filter(
        (u) =>
          u.role === "warehouse" && u.isApproved !== true && u.isRejected !== true && u.isDeactivated !== true && !u.approvedBy,
      );
      const deactivatedDoctors = allUsers.filter(
        (u) =>
          u.role === "doctor" && u.isApproved !== true && u.isRejected !== true && (u.isDeactivated === true || !!u.approvedBy),
      );
      const pendingDoctors = allUsers.filter(
        (u) =>
          u.role === "doctor" && u.isApproved !== true && u.isRejected !== true && u.isDeactivated !== true && !u.approvedBy,
      );

      const adminsData = allUsers
        .filter((u) => u.role === "admin")
        .map((d) => {
          const adminApprovedUsers = allUsers.filter(
            (u: any) => u.approvedBy === d.id && u.isApproved === true,
          );
          return {
            id: d.id,
            fullName: d.fullName,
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

      const updated = {
        ...stats,
        totalAdmins: approvedAdmins.length,
        approvedAdmins,
        totalDeactivatedAdmins: deactivatedAdmins.length,
        deactivatedAdmins,
        totalPendingAdmins: pendingAdmins.length,
        pendingAdmins,
        totalWarehouses: approvedWarehouses.length,
        approvedWarehouses,
        totalDoctors: approvedDoctors.length,
        approvedDoctors,
        totalDeactivatedWarehouses: deactivatedWarehouses.length,
        deactivatedWarehouses,
        totalPendingWarehouses: pendingWarehouses.length,
        pendingWarehouses,
        totalDeactivatedDoctors: deactivatedDoctors.length,
        deactivatedDoctors,
        totalPendingDoctors: pendingDoctors.length,
        pendingDoctors,
        rejectedDoctorsCount: rejectedDoctors.length,
        rejectedDoctors,
        rejectedWarehousesCount: rejectedWarehouses.length,
        rejectedWarehouses,
        admins: adminsData,
      };
      await updateStats(updated);
    } catch (e) {
      console.error(e);
      if (Platform.OS === "web") {
        alert(language === "ar" ? "فشل تحديث البيانات" : "Failed to refresh details");
      } else {
        Alert.alert(t("خطأ"), language === "ar" ? "فشل تحديث البيانات" : "Failed to refresh details");
      }
    } finally {
      setCardLoading((prev) => ({ ...prev, users: false }));
    }
  };

  const refreshOrderStats = async () => {
    setCardLoading((prev) => ({ ...prev, orders: true }));
    try {
      const fromMillis = new Date(fromDate).setHours(0, 0, 0, 0);
      const toMillis = new Date(toDate).setHours(23, 59, 59, 999);

      const ordersSnap = await getDocs(
        query(
          collection(db, "orders"),
          where("createdAt", ">=", fromMillis),
          where("createdAt", "<=", toMillis),
        ),
      );
      const allOrders = ordersSnap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as any),
      }));

      const completedOrders = allOrders.filter((o) => o.status === "delivered");
      const incompleteOrders = allOrders.filter(
        (o) => o.status === "confirmed" || o.status === "on_the_way",
      );
      const rejectedOrders = allOrders.filter((o) => o.status === "rejected");
      const pendingOrders = allOrders.filter((o) => o.status === "pending");

      const updated = {
        ...stats,
        completedOrdersCount: completedOrders.length,
        completedOrders,
        incompleteOrdersCount: incompleteOrders.length,
        incompleteOrders,
        rejectedOrdersCount: rejectedOrders.length,
        rejectedOrders,
        pendingOrdersCount: pendingOrders.length,
        pendingOrders,
      };
      await updateStats(updated);
    } catch (e) {
      console.error(e);
      if (Platform.OS === "web") {
        alert(language === "ar" ? "فشل تحديث البيانات" : "Failed to refresh details");
      } else {
        Alert.alert(t("خطأ"), language === "ar" ? "فشل تحديث البيانات" : "Failed to refresh details");
      }
    } finally {
      setCardLoading((prev) => ({ ...prev, orders: false }));
    }
  };

  const updateStats = async (newStats: any) => {
    setStats(newStats);
    if (profile) {
      try {
        const cacheKey = `stats_cache_v1_${profile.role}_${profile.uid}`;
        await AsyncStorage.setItem(cacheKey, JSON.stringify({
          data: newStats,
          timestamp: Date.now()
        }));
      } catch (e) {
        console.warn("Failed to write stats cache:", e);
      }
    }
  };

  const [drillDown, setDrillDown] = useState<{
    title: string;
    items: any[];
  } | null>(null);
  const [fromDate, setFromDate] = useState(
    new Date(new Date().setMonth(new Date().getMonth() - 1)),
  );
  const [toDate, setToDate] = useState(new Date());
  const [showFromPicker, setShowFromPicker] = useState(false);
  const [showToPicker, setShowToPicker] = useState(false);

  // States for permanent account clearance with 5-second lock confirmation
  const [deleteTarget, setDeleteTarget] = useState<{
    id: string;
    fullName: string;
    type?: "user" | "order";
  } | null>(null);
  const [deleteTimer, setDeleteTimer] = useState<number>(0);
  const [isDeleting, setIsDeleting] = useState<boolean>(false);

  // Countdown timer effect
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    if (deleteTarget && deleteTimer > 0) {
      interval = setInterval(() => {
        setDeleteTimer((prev) => prev - 1);
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [deleteTarget, deleteTimer]);

  // Handle Android Back Button
  useEffect(() => {
    const backAction = () => {
      if (!isFocused) return false;

      if (deleteTarget) {
        setDeleteTarget(null);
        return true;
      }
      if (drillDown) {
        setDrillDown(null);
        return true;
      }
      if (Platform.OS !== 'web') {
        const mainScreen = (profile?.role === 'admin' || profile?.role === 'super_admin') ? '/(tabs)/approvals' : '/(tabs)';
        router.replace(mainScreen);
        return true;
      }
      return false;
    };

    if (Platform.OS !== 'web') {
      const { BackHandler } = require('react-native');
      const backHandler = BackHandler.addEventListener(
        'hardwareBackPress',
        backAction
      );
      return () => backHandler.remove();
    }
  }, [deleteTarget, drillDown, isFocused, profile?.role]);

  const loadStats = useCallback(async (force = false) => {
    if (!profile) return;
    setLoading(true);
    try {
      const cacheKey = `stats_cache_v1_${profile.role}_${profile.uid}`;
      if (!force && !refreshing) {
        const cached = await AsyncStorage.getItem(cacheKey);
        if (cached) {
          const { data, timestamp } = JSON.parse(cached);
          // 15-minute lease (900,000 ms)
          if (Date.now() - timestamp < 15 * 60 * 1000) {
            setStats(data);
            setLoading(false);
            setRefreshing(false);
            return;
          }
        }
      }

      if (profile.role === "super_admin") {
        await loadSuperAdminStats();
      } else if (profile.role === "admin") {
        await loadAdminStats();
      } else if (profile.role === "warehouse") {
        await loadWarehouseStats();
      } else if (profile.role === "doctor") {
        await loadDoctorStats();
      }
    } catch (e) {
      console.log("Error loading stats:", e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [profile, refreshing]);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  const onRefresh = () => {
    setRefreshing(true);
    loadStats(true);
  };

  const loadSuperAdminStats = async () => {
    const fromMillis = new Date(fromDate).setHours(0, 0, 0, 0);
    const toMillis = new Date(toDate).setHours(23, 59, 59, 999);

    // Fetch all users
    const usersSnap = await getDocs(collection(db, "users"));
    const allUsers = usersSnap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as any),
    }));

    // Fetch all orders in current date range
    const ordersSnap = await getDocs(
      query(
        collection(db, "orders"),
        where("createdAt", ">=", fromMillis),
        where("createdAt", "<=", toMillis),
      ),
    );
    const allOrders = ordersSnap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as any),
    }));

    // Fetch all firebase errors in current date range
    let firebaseErrorsList: any[] = [];
    try {
      const errorsSnap = await getDocs(
        query(
          collection(db, "firebase_errors"),
          where("timestamp", ">=", fromMillis),
          where("timestamp", "<=", toMillis),
        )
      );
      firebaseErrorsList = errorsSnap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as any),
      }));
    } catch (errErr) {
      console.log("Failed to load firebase errors:", errErr);
    }

    const approvedAdmins = allUsers.filter(
      (u) => u.role === "admin" && u.isApproved === true,
    );
    const deactivatedAdmins = allUsers.filter(
      (u) =>
        u.role === "admin" && u.isApproved !== true && u.isRejected !== true && (u.isDeactivated === true || !!u.approvedBy),
    );
    const pendingAdmins = allUsers.filter(
      (u) =>
        u.role === "admin" && u.isApproved !== true && u.isRejected !== true && u.isDeactivated !== true && !u.approvedBy,
    );

    const approvedWarehouses = allUsers.filter(
      (u) => u.role === "warehouse" && u.isApproved === true,
    );
    const approvedDoctors = allUsers.filter(
      (u) => u.role === "doctor" && u.isApproved === true,
    );

    const rejectedDoctors = allUsers.filter(
      (u) => u.role === "doctor" && u.isRejected === true,
    );
    const rejectedWarehouses = allUsers.filter(
      (u) => u.role === "warehouse" && u.isRejected === true,
    );
    const deactivatedWarehouses = allUsers.filter(
      (u) =>
        u.role === "warehouse" && u.isApproved !== true && u.isRejected !== true && (u.isDeactivated === true || !!u.approvedBy),
    );
    const pendingWarehouses = allUsers.filter(
      (u) =>
        u.role === "warehouse" && u.isApproved !== true && u.isRejected !== true && u.isDeactivated !== true && !u.approvedBy,
    );
    const deactivatedDoctors = allUsers.filter(
      (u) =>
        u.role === "doctor" && u.isApproved !== true && u.isRejected !== true && (u.isDeactivated === true || !!u.approvedBy),
    );
    const pendingDoctors = allUsers.filter(
      (u) =>
        u.role === "doctor" && u.isApproved !== true && u.isRejected !== true && u.isDeactivated !== true && !u.approvedBy,
    );

    const completedOrders = allOrders.filter((o) => o.status === "delivered");
    const incompleteOrders = allOrders.filter(
      (o) => o.status === "confirmed" || o.status === "on_the_way",
    );
    const rejectedOrders = allOrders.filter((o) => o.status === "rejected");
    const pendingOrders = allOrders.filter((o) => o.status === "pending");

    const adminsData = allUsers
      .filter((u) => u.role === "admin")
      .map((d) => {
        const adminApprovedUsers = allUsers.filter(
          (u: any) => u.approvedBy === d.id && u.isApproved === true,
        );
        return {
          id: d.id,
          fullName: d.fullName,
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

    updateStats({
      totalAdmins: approvedAdmins.length,
      approvedAdmins,
      totalDeactivatedAdmins: deactivatedAdmins.length,
      deactivatedAdmins,
      totalPendingAdmins: pendingAdmins.length,
      pendingAdmins,
      totalWarehouses: approvedWarehouses.length,
      approvedWarehouses,
      totalDoctors: approvedDoctors.length,
      approvedDoctors,
      totalDeactivatedWarehouses: deactivatedWarehouses.length,
      deactivatedWarehouses,
      totalPendingWarehouses: pendingWarehouses.length,
      pendingWarehouses,
      totalDeactivatedDoctors: deactivatedDoctors.length,
      deactivatedDoctors,
      totalPendingDoctors: pendingDoctors.length,
      pendingDoctors,
      rejectedDoctorsCount: rejectedDoctors.length,
      rejectedDoctors,
      rejectedWarehousesCount: rejectedWarehouses.length,
      rejectedWarehouses,

      completedOrdersCount: completedOrders.length,
      completedOrders,
      incompleteOrdersCount: incompleteOrders.length,
      incompleteOrders,
      rejectedOrdersCount: rejectedOrders.length,
      rejectedOrders,
      pendingOrdersCount: pendingOrders.length,
      pendingOrders,

      admins: adminsData,
      totalFirebaseErrors: firebaseErrorsList.length,
      firebaseErrors: firebaseErrorsList,
    });
  };

  const loadAdminStats = async () => {
    // 1. Get all users associated with this admin's approval actions (both active and previously approved/deactivated)
    const myApprovals = await getDocs(
      query(collection(db, "users"), where("approvedBy", "==", profile?.uid)),
    );
    const myApprovedList = myApprovals.docs.map((d) => ({
      id: d.id,
      ...(d.data() as any),
    }));

    const approvedDoctors = myApprovedList.filter((u) => u.role === "doctor");
    const approvedWarehouses = myApprovedList.filter(
      (u) => u.role === "warehouse",
    );

    // 2. Get rejected registration requests (rejected by this admin)
    const rejectedSnap = await getDocs(
      query(
        collection(db, "users"),
        where("isRejected", "==", true),
        where("rejectedBy", "==", profile?.uid),
      ),
    );
    const rejectedList = rejectedSnap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as any),
    }));
    const rejectedDoctors = rejectedList.filter((u) => u.role === "doctor");
    const rejectedWarehouses = rejectedList.filter(
      (u) => u.role === "warehouse",
    );

    // 3. Get all system orders during the selected date range for statistics
    const fromMillis = new Date(fromDate).setHours(0, 0, 0, 0);
    const toMillis = new Date(toDate).setHours(23, 59, 59, 999);

    const ordersSnap = await getDocs(
      query(
        collection(db, "orders"),
        where("createdAt", ">=", fromMillis),
        where("createdAt", "<=", toMillis),
      ),
    );
    const allOrders = ordersSnap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as any),
    }));

    updateStats({
      myApprovals: myApprovedList.length,
      myApprovedList,
      myApprovedDoctorsCount: approvedDoctors.filter(
        (u) => u.isApproved === true,
      ).length,
      myApprovedWarehousesCount: approvedWarehouses.filter(
        (u) => u.isApproved === true,
      ).length,
      myApprovedDoctors: approvedDoctors.filter((u) => u.isApproved === true),
      myApprovedWarehouses: approvedWarehouses.filter(
        (u) => u.isApproved === true,
      ),
      deactivatedDoctorsCount: approvedDoctors.filter(
        (u) => u.isApproved !== true && u.isRejected !== true,
      ).length,
      deactivatedWarehousesCount: approvedWarehouses.filter(
        (u) => u.isApproved !== true && u.isRejected !== true,
      ).length,
      deactivatedDoctors: approvedDoctors.filter(
        (u) => u.isApproved !== true && u.isRejected !== true,
      ),
      deactivatedWarehouses: approvedWarehouses.filter(
        (u) => u.isApproved !== true && u.isRejected !== true,
      ),
      rejectedDoctorsCount: rejectedDoctors.length,
      rejectedWarehousesCount: rejectedWarehouses.length,
      rejectedDoctors,
      rejectedWarehouses,
      allOrdersCount: allOrders.length,
      allOrders,
    });
  };

  const loadWarehouseStats = async () => {
    const fromMillis = new Date(fromDate).setHours(0, 0, 0, 0);
    const toMillis = new Date(toDate).setHours(23, 59, 59, 999);

    const ordersSnap = await getDocs(
      query(
        collection(db, "orders"),
        where("warehouseId", "==", profile?.uid),
        where("createdAt", ">=", fromMillis),
        where("createdAt", "<=", toMillis),
      ),
    );
    const itemsSnap = await getDocs(
      query(
        collection(db, "materials"),
        where("warehouseId", "==", profile?.uid),
      ),
    );

    const orders = ordersSnap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as any),
    }));

    // Revenue should only include confirmed/sent/delivered orders
    const totalRevenue = orders
      .filter((o: any) => o.status !== "rejected" && o.status !== "pending")
      .reduce((acc: number, curr: any) => acc + (curr.total || 0), 0);

    const completedOrders = orders.filter((o: any) => o.status === "delivered");
    const rejectedOrders = orders.filter((o: any) => o.status === "rejected");

    // Aggregate by doctor
    const doctorActivity: { [key: string]: { name: string; count: number } } =
      {};
    orders.forEach((o) => {
      if (o.status !== "rejected") {
        const docId = o.doctorId || "unknown";
        if (!doctorActivity[docId])
          doctorActivity[docId] = {
            name: o.doctorName || "طبيب غير معروف",
            count: 0,
          };
        doctorActivity[docId].count++;
      }
    });

    // Aggregate by material (Delivered only)
    const materialSalesAgg: {
      [key: string]: { name: string; quantity: number; unit: string };
    } = {};
    completedOrders.forEach((o) => {
      o.items?.forEach((it: any) => {
        if (!materialSalesAgg[it.name])
          materialSalesAgg[it.name] = {
            name: it.name,
            quantity: 0,
            unit: it.unit || "قطعة",
          };
        materialSalesAgg[it.name].quantity += it.quantity || 0;
      });
    });

    updateStats({
      totalRevenue,
      totalOrders: ordersSnap.size,
      ordersList: orders,
      doctorOrders: Object.values(doctorActivity).sort(
        (a, b) => b.count - a.count,
      ),
      materialSales: Object.values(materialSalesAgg).sort(
        (a, b) => b.quantity - a.quantity,
      ),
      completedOrders: completedOrders.length,
      completedList: completedOrders,
      rejectedCount: rejectedOrders.length,
      rejectedList: rejectedOrders,
      totalItems: itemsSnap.size,
      itemsList: itemsSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
    });
  };

  const loadDoctorStats = async () => {
    let localAccounts = [];
    let localExpenses = [];

    try {
      const result = await fetchFinancialsForPeriod(new Date(fromDate), new Date(toDate));
      localAccounts = result.accounts;
      localExpenses = result.expenses;
    } catch (e) {
      console.log("Local load error:", e);
    }

    const fromMillis = new Date(fromDate).setHours(0, 0, 0, 0);
    const toMillis = new Date(toDate).setHours(23, 59, 59, 999);

    const ordersSnap = await getDocs(
      query(
        collection(db, "orders"),
        where("doctorId", "==", profile?.uid),
        where("createdAt", ">=", fromMillis),
        where("createdAt", "<=", toMillis),
      ),
    );
    const orders = ordersSnap.docs.map((d) => ({ id: d.id, ...d.data() }));

    const fin = calculateFinancials(
      localAccounts,
      localExpenses,
      assistants,
      new Date(fromDate),
      new Date(toDate)
    );

    updateStats({
      totalOrders: ordersSnap.size,
      ordersList: orders,
      totalSpent: orders.reduce((acc, curr: any) => acc + (curr.total || 0), 0),
      patientCount: localAccounts.length,
      patientList: localAccounts,
      
      // Centralized financial variables
      totalOwed: fin.totalOwedDebt,
      previousOwedDebt: fin.previousOwedDebt,
      periodOwedDebt: fin.periodOwedDebt,
      periodRevenue: fin.periodRevenue,
      periodExpenses: fin.periodExpenses,
      periodNetProfit: fin.periodNetProfit,
      clinicDetails: fin.clinicDetails,
      assistantBalances: fin.assistantBalances,
      patientDebts: fin.patientDebts,

      inventoryCount: inventory.length,
      inventoryList: inventory,
      lowStockCount: inventory.filter(
        (i: any) => i.quantity <= i.minQuantity,
      ).length,
    });
  };

  const formatApprovedDate = (timestamp: any) => {
    if (!timestamp) return "";
    try {
      let dateObj: Date;
      if (typeof timestamp === "number") {
        dateObj = new Date(timestamp);
      } else if (typeof timestamp === "string") {
        if (/^\d+$/.test(timestamp)) {
          dateObj = new Date(parseInt(timestamp, 10));
        } else {
          dateObj = new Date(timestamp);
        }
      } else if (timestamp && typeof timestamp === "object") {
        if (typeof timestamp.toDate === "function") {
          dateObj = timestamp.toDate();
        } else if (typeof timestamp.seconds === "number") {
          dateObj = new Date(timestamp.seconds * 1000);
        } else if (typeof timestamp._seconds === "number") {
          dateObj = new Date(timestamp._seconds * 1000);
        } else if (typeof timestamp.getMilliseconds === "function") {
          dateObj = timestamp;
        } else {
          dateObj = new Date(timestamp);
        }
      } else {
        dateObj = new Date(timestamp);
      }

      if (!dateObj || isNaN(dateObj.getTime())) {
        return "";
      }
      return dateObj.toLocaleDateString(language === "ar" ? "ar-SY" : "en-US");
    } catch (e) {
      return "";
    }
  };

  const handleDeactivateUser = async (uid: string, fullName: string) => {
    if (Platform.OS === "web") {
      const confirm = window.confirm(
        `${t("هل أنت متأكد من إلغاء تفعيل حساب")} ${fullName}؟`,
      );
      if (confirm) {
        try {
          await updateDoc(doc(db, "users", uid), {
            isApproved: false,
            approvedAt: null,
            isDeactivated: true,
          });
          alert(t("تم إلغاء تفعيل الحساب"));
          setDrillDown(null);
          loadStats();
        } catch (e) {
          console.error(e);
          alert(t("فشلت عملية إلغاء التفعيل"));
        }
      }
    } else {
      Alert.alert(
        t("إلغاء تفعيل الحساب"),
        `${t("هل أنت متأكد من إلغاء تفعيل حساب")} ${fullName}؟`,
        [
          { text: t("إلغاء"), style: "cancel" },
          {
            text: t("تأكيد"),
            style: "destructive",
            onPress: async () => {
              try {
                await updateDoc(doc(db, "users", uid), {
                  isApproved: false,
                  approvedAt: null,
                  isDeactivated: true,
                });
                Alert.alert(t("تم بنجاح"), t("تم إلغاء تفعيل الحساب"));
                setDrillDown(null);
                loadStats();
              } catch (error) {
                console.error("Error deactivating user:", error);
                Alert.alert(t("خطأ"), t("فشلت عملية إلغاء التفعيل"));
              }
            },
          },
        ],
      );
    }
  };

  const handleActivateUser = async (uid: string, fullName: string) => {
    try {
      await updateDoc(doc(db, "users", uid), {
        isApproved: true,
        isRejected: false,
        rejectedBy: null,
        rejectedByName: null,
        rejectedAt: null,
        approvedBy: profile?.uid,
        approvedByName: profile?.fullName || "مشرف",
        approvedAt: Date.now(),
        isDeactivated: false,
      });
      if (Platform.OS === "web") {
        alert(t("تم تفعيل الحساب بنجاح"));
      } else {
        Alert.alert(t("تم بنجاح"), t("تم تفعيل الحساب بنجاح"));
      }
      setDrillDown(null);
      loadStats();
    } catch (e) {
      console.error(e);
      if (Platform.OS === "web") {
        alert(t("فشلت عملية تفعيل الحساب"));
      } else {
        Alert.alert(t("خطأ"), t("فشلت عملية تفعيل الحساب"));
      }
    }
  };

  const handleDeleteUser = async (uid: string) => {
    setIsDeleting(true);
    try {
      await deleteDoc(doc(db, "users", uid));
      if (Platform.OS === "web") {
        alert(
          language === "ar"
            ? "تم حذف الحساب والبيانات التابعة له بنجاح."
            : "Account deleted successfully.",
        );
      } else {
        Alert.alert(
          language === "ar" ? "تم بنجاح" : "Success",
          language === "ar"
            ? "تم حذف الحساب والبيانات التابعة له بنجاح."
            : "Account deleted successfully.",
        );
      }
      setDeleteTarget(null);
      setDrillDown(null);
      loadStats();
    } catch (error) {
      console.error("Error deleting user account:", error);
      if (Platform.OS === "web") {
        alert(
          language === "ar"
            ? "فشل حذف الحساب. يرجى التحقق من الصلاحيات والاتصال."
            : "Failed to delete account.",
        );
      } else {
        Alert.alert(
          language === "ar" ? "خطأ" : "Error",
          language === "ar"
            ? "فشل حذف الحساب. يرجى التحقق من الصلاحيات والاتصال."
            : "Failed to delete account.",
        );
      }
    } finally {
      setIsDeleting(false);
    }
  };

  const handleDeleteErrorLog = async (id: string) => {
    setIsDeleting(true);
    try {
      await deleteDoc(doc(db, "firebase_errors", id));
      if (drillDown) {
        setDrillDown({
          ...drillDown,
          items: (drillDown.items || []).filter((item: any) => item.id !== id),
        });
      }
      setStats((prev: any) => ({
        ...prev,
        totalFirebaseErrors: Math.max(0, (prev.totalFirebaseErrors || 0) - 1),
        firebaseErrors: (prev.firebaseErrors || []).filter((e: any) => e.id !== id),
      }));
      if (Platform.OS === "web") {
        alert(
          language === "ar"
            ? "تم حذف سجل الخطأ بنجاح."
            : "Error log deleted successfully.",
        );
      } else {
        Alert.alert(
          language === "ar" ? "تم بنجاح" : "Success",
          language === "ar"
            ? "تم حذف سجل الخطأ بنجاح."
            : "Error log deleted successfully.",
        );
      }
    } catch (error) {
      console.error("Error deleting error log:", error);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleDeleteOrder = async (orderId: string) => {
    setIsDeleting(true);
    try {
      await deleteDoc(doc(db, "orders", orderId));
      if (Platform.OS === "web") {
        alert(
          language === "ar"
            ? "تم حذف الطلبية بنجاح."
            : "Order deleted successfully.",
        );
      } else {
        Alert.alert(
          language === "ar" ? "تم بنجاح" : "Success",
          language === "ar"
            ? "تم حذف الطلبية بنجاح."
            : "Order deleted successfully.",
        );
      }
      setDeleteTarget(null);
      setDrillDown(null);
      loadStats();
    } catch (error) {
      console.error("Error deleting order:", error);
      if (Platform.OS === "web") {
        alert(
          language === "ar" ? "فشل حذف الطلبية." : "Failed to delete order.",
        );
      } else {
        Alert.alert(
          language === "ar" ? "خطأ" : "Error",
          language === "ar" ? "فشل حذف الطلبية." : "Failed to delete order.",
        );
      }
    } finally {
      setIsDeleting(false);
    }
  };

  const handleStatClick = (type: string) => {
    if (profile?.role === "super_admin") {
      if (type === "super_pending_admins") {
        setDrillDown({
          title:
            language === "ar" ? "المدراء بانتظار التفعيل" : "Admins Pending Approval",
          items: (stats.pendingAdmins || []).map((u: any) => ({
            id: u.id,
            fullName: u.fullName,
            phone: u.phone,
            email: u.email,
            approvedAt: u.createdAt || null,
            role: u.role,
            isApproved: false,
            isUserObj: true,
          })),
        });
      }
      if (type === "super_pending_warehouses") {
        setDrillDown({
          title:
            language === "ar" ? "المستودعات بانتظار التفعيل" : "Warehouses Pending Approval",
          items: (stats.pendingWarehouses || []).map((u: any) => ({
            id: u.id,
            fullName: u.fullName,
            phone: u.phone,
            email: u.email,
            approvedAt: u.createdAt || null,
            role: u.role,
            isApproved: false,
            isUserObj: true,
          })),
        });
      }
      if (type === "super_pending_doctors") {
        setDrillDown({
          title:
            language === "ar" ? "الأطباء بانتظار التفعيل" : "Doctors Pending Approval",
          items: (stats.pendingDoctors || []).map((u: any) => ({
            id: u.id,
            fullName: u.fullName,
            phone: u.phone,
            email: u.email,
            approvedAt: u.createdAt || null,
            role: u.role,
            isApproved: false,
            isUserObj: true,
          })),
        });
      }
      if (type === "approved_admins") {
        setDrillDown({
          title:
            language === "ar" ? "المدراء الموافق عليهم" : "Approved Admins",
          items: (stats.approvedAdmins || []).map((u: any) => ({
            id: u.id,
            fullName: u.fullName,
            phone: u.phone,
            email: u.email,
            approvedAt: u.approvedAt || u.createdAt || null,
            role: u.role,
            isApproved: true,
            isUserObj: true,
          })),
        });
      }
      if (type === "deactivated_admins") {
        setDrillDown({
          title:
            language === "ar" ? "المدراء الملغى تفعيلهم" : "Deactivated Admins",
          items: (stats.deactivatedAdmins || []).map((u: any) => ({
            id: u.id,
            fullName: u.fullName,
            phone: u.phone,
            email: u.email,
            approvedAt: u.approvedAt || u.createdAt || null,
            role: u.role,
            isApproved: false,
            isUserObj: true,
          })),
        });
      }
      if (type === "super_warehouses") {
        setDrillDown({
          title:
            language === "ar" ? "المستودعات المفعلة" : "Approved Warehouses",
          items: (stats.approvedWarehouses || []).map((u: any) => ({
            id: u.id,
            fullName: u.fullName,
            phone: u.phone,
            email: u.email,
            approvedAt: u.approvedAt || u.createdAt || null,
            approvedByName: u.approvedByName || null,
            role: u.role,
            isApproved: true,
            isUserObj: true,
          })),
        });
      }
      if (type === "super_doctors") {
        setDrillDown({
          title: language === "ar" ? "الأطباء المفعلين" : "Approved Doctors",
          items: (stats.approvedDoctors || []).map((u: any) => ({
            id: u.id,
            fullName: u.fullName,
            phone: u.phone,
            email: u.email,
            approvedAt: u.approvedAt || u.createdAt || null,
            approvedByName: u.approvedByName || null,
            role: u.role,
            isApproved: true,
            isUserObj: true,
          })),
        });
      }
      if (type === "super_rejected_doctors") {
        setDrillDown({
          title:
            language === "ar"
              ? "طلبات الأطباء المرفوضة"
              : "Rejected Doctor Requests",
          items: (stats.rejectedDoctors || []).map((u: any) => ({
            id: u.id,
            fullName: u.fullName,
            phone: u.phone,
            email: u.email,
            rejectedAt: u.rejectedAt || u.updatedAt || null,
            rejectedByName: u.rejectedByName || null,
            role: u.role,
            isApproved: false,
            isRejectedObj: true,
            isUserObj: true,
          })),
        });
      }
      if (type === "super_rejected_warehouses") {
        setDrillDown({
          title:
            language === "ar"
              ? "طلبات المستودعات المرفوضة"
              : "Rejected Warehouse Requests",
          items: (stats.rejectedWarehouses || []).map((u: any) => ({
            id: u.id,
            fullName: u.fullName,
            phone: u.phone,
            email: u.email,
            rejectedAt: u.rejectedAt || u.updatedAt || null,
            rejectedByName: u.rejectedByName || null,
            role: u.role,
            isApproved: false,
            isRejectedObj: true,
            isUserObj: true,
          })),
        });
      }
      if (type === "super_deactivated_warehouses") {
        setDrillDown({
          title:
            language === "ar" ? "المستودعات الملغى تفعيلها" : "Deactivated Warehouses",
          items: (stats.deactivatedWarehouses || []).map((u: any) => ({
            id: u.id,
            fullName: u.fullName,
            phone: u.phone,
            email: u.email,
            approvedAt: u.approvedAt || u.createdAt || null,
            approvedByName: u.approvedByName || null,
            role: u.role,
            isApproved: false,
            isUserObj: true,
          })),
        });
      }
      if (type === "super_deactivated_doctors") {
        setDrillDown({
          title:
            language === "ar" ? "الأطباء الملغى تفعيلهم" : "Deactivated Doctors",
          items: (stats.deactivatedDoctors || []).map((u: any) => ({
            id: u.id,
            fullName: u.fullName,
            phone: u.phone,
            email: u.email,
            approvedAt: u.approvedAt || u.createdAt || null,
            approvedByName: u.approvedByName || null,
            role: u.role,
            isApproved: false,
            isUserObj: true,
          })),
        });
      }
      if (type === "completed_orders") {
        setDrillDown({
          title: language === "ar" ? "الطلبيات المكتملة" : "Completed Orders",
          items: (stats.completedOrders || []).map((o: any) => ({
            id: o.id,
            name: `${language === "ar" ? "طلب" : "Order"} #${o.id.slice(-6)}`,
            isOrderObj: true,
            status: o.status,
            total: o.total,
            totals: o.totals,
            items: o.items || [],
            doctorName: o.doctorName || "طبيب",
            warehouseName: o.warehouseName || "مستودع",
            createdAt: o.createdAt,
          })),
        });
      }
      if (type === "incomplete_orders") {
        setDrillDown({
          title:
            language === "ar"
              ? "طلبيات قيد المعالجة (غير مكتملة)"
              : "Active (Incomplete) Orders",
          items: (stats.incompleteOrders || []).map((o: any) => ({
            id: o.id,
            name: `${language === "ar" ? "طلب" : "Order"} #${o.id.slice(-6)}`,
            isOrderObj: true,
            status: o.status,
            total: o.total,
            totals: o.totals,
            items: o.items || [],
            doctorName: o.doctorName || "طبيب",
            warehouseName: o.warehouseName || "مستودع",
            createdAt: o.createdAt,
          })),
        });
      }
      if (type === "rejected_orders") {
        setDrillDown({
          title: language === "ar" ? "الطلبيات المرفوضة" : "Rejected Orders",
          items: (stats.rejectedOrders || []).map((o: any) => ({
            id: o.id,
            name: `${language === "ar" ? "طلب" : "Order"} #${o.id.slice(-6)}`,
            isOrderObj: true,
            status: o.status,
            total: o.total,
            totals: o.totals,
            items: o.items || [],
            doctorName: o.doctorName || "طبيب",
            warehouseName: o.warehouseName || "مستودع",
            rejectReason: o.rejectReason || "",
            createdAt: o.createdAt,
          })),
        });
      }
      if (type === "pending_orders") {
        setDrillDown({
          title: language === "ar" ? "الطلبيات المعلقة" : "Pending Orders",
          items: (stats.pendingOrders || []).map((o: any) => ({
            id: o.id,
            name: `${language === "ar" ? "طلب" : "Order"} #${o.id.slice(-6)}`,
            isOrderObj: true,
            status: o.status,
            total: o.total,
            totals: o.totals,
            items: o.items || [],
            doctorName: o.doctorName || "طبيب",
            warehouseName: o.warehouseName || "مستودع",
            createdAt: o.createdAt,
          })),
        });
      }
      if (type === "firebase_errors") {
        setDrillDown({
          title: language === "ar" ? "سجلات أخطاء قاعدة البيانات" : "Firestore Error Logs",
          items: (stats.firebaseErrors || []).map((e: any) => ({
            id: e.id,
            name: e.error || "Unknown Error",
            isErrorObj: true,
            operationType: e.operationType,
            path: e.path,
            platform: e.platform || "unknown",
            timestamp: e.timestamp,
            authInfo: e.authInfo,
          })),
        });
      }
    } else if (profile?.role === "admin") {
      if (type === "approved_warehouses") {
        setDrillDown({
          title: t("مستودعات وافقت عليها"),
          items: (stats.myApprovedWarehouses || []).map((u: any) => ({
            id: u.id,
            fullName: u.fullName,
            phone: u.phone,
            email: u.email,
            approvedAt: u.approvedAt || u.createdAt || null,
            role: u.role,
            isApproved: u.isApproved,
            isUserObj: true,
          })),
        });
      }
      if (type === "approved_doctors") {
        setDrillDown({
          title: language === "ar" ? "أطباء وافقت عليهم" : "Approved Doctors",
          items: (stats.myApprovedDoctors || []).map((u: any) => ({
            id: u.id,
            fullName: u.fullName,
            phone: u.phone,
            email: u.email,
            approvedAt: u.approvedAt || u.createdAt || null,
            role: u.role,
            isApproved: u.isApproved,
            isUserObj: true,
          })),
        });
      }
      if (type === "deactivated_doctors") {
        setDrillDown({
          title:
            language === "ar" ? "أطباء ملغى تفعيلهم" : "Deactivated Doctors",
          items: (stats.deactivatedDoctors || []).map((u: any) => ({
            id: u.id,
            fullName: u.fullName,
            phone: u.phone,
            email: u.email,
            approvedAt: u.approvedAt || u.createdAt || null,
            role: u.role,
            isApproved: false,
            isUserObj: true,
          })),
        });
      }
      if (type === "deactivated_warehouses") {
        setDrillDown({
          title:
            language === "ar"
              ? "مستودعات ملغى تفعيلها"
              : "Deactivated Warehouses",
          items: (stats.deactivatedWarehouses || []).map((u: any) => ({
            id: u.id,
            fullName: u.fullName,
            phone: u.phone,
            email: u.email,
            approvedAt: u.approvedAt || u.createdAt || null,
            role: u.role,
            isApproved: false,
            isUserObj: true,
          })),
        });
      }
      if (type === "rejected_doctors") {
        setDrillDown({
          title:
            language === "ar"
              ? "طلبات أطباء مرفوضة"
              : "Rejected Doctor Requests",
          items: (stats.rejectedDoctors || []).map((u: any) => ({
            id: u.id,
            fullName: u.fullName,
            phone: u.phone,
            email: u.email,
            approvedAt: u.rejectedAt || u.createdAt || null,
            role: u.role,
            isApproved: false,
            isRejectedObj: true,
            isUserObj: true,
          })),
        });
      }
      if (type === "rejected_warehouses") {
        setDrillDown({
          title:
            language === "ar"
              ? "طلبات مستودعات مرفوضة"
              : "Rejected Warehouse Requests",
          items: (stats.rejectedWarehouses || []).map((u: any) => ({
            id: u.id,
            fullName: u.fullName,
            phone: u.phone,
            email: u.email,
            approvedAt: u.rejectedAt || u.createdAt || null,
            role: u.role,
            isApproved: false,
            isRejectedObj: true,
            isUserObj: true,
          })),
        });
      }
      if (type === "admin_orders") {
        setDrillDown({
          title:
            language === "ar"
              ? "إحصائيات طلبيات النظام"
              : "System Orders Summary",
          items: (stats.allOrders || []).map((o: any) => ({
            fullName: `${language === "ar" ? "طلب من" : "Order by"}: ${o.doctorName || t("طبيب")} ➜ ${o.warehouseName || t("مستودع")}`,
            sub: `${language === "ar" ? "الحالة" : "Status"}: ${language === "ar" ? (o.status === "pending" ? "بانتظار التأكيد" : o.status === "confirmed" ? "مؤكدة" : o.status === "on_the_way" ? "في الطريق" : o.status === "delivered" ? "واصلة" : "مرفوضة") : o.status}\n${language === "ar" ? "المواد المطلوبة" : "Requested Items"}: ${o.items?.map((it: any) => `${it.name} (${it.quantity} ${it.unit || (language === "ar" ? "قطعة" : "pcs")})`).join(", ")}`,
            date: new Date(o.createdAt).toLocaleDateString(
              language === "ar" ? "ar-SY" : "en-US",
            ),
          })),
        });
      }
    } else if (profile?.role === "doctor") {
      if (type === "patients")
        setDrillDown({
          title: t("سجل المرضى"),
          items: stats.patientList.map((p: any) => ({
            name: p.patientName,
            sub: `${t("نشط منذ ")}${new Date(p.updatedAt).toLocaleDateString(language === "ar" ? "ar-SY" : "en-US")}`,
          })),
        });
      if (type === "inventory")
        setDrillDown({
          title: t("المخزن"),
          items: stats.inventoryList.map((i: any) => ({
            name: i.name,
            sub: `${t("الكمية: ")}${i.quantity} ${i.unit}`,
            alert: i.quantity <= i.minQuantity,
          })),
        });
      if (type === "orders")
        setDrillDown({
          title: t("طلباتي"),
          items: stats.ordersList.map((o: any) => ({
            name: o.warehouseName,
            sub: `${t("التكلفة: ")}${o.total.toLocaleString()} ${getCurrencySymbol(profile)}`,
            date: new Date(o.createdAt).toLocaleDateString(
              language === "ar" ? "ar-SY" : "en-US",
            ),
          })),
        });
      if (type === "debt")
        setDrillDown({
          title: t("ديون المرضى"),
          items: (stats.patientDebts || []).map((pd: any) => ({
            name: pd.patientName,
            sub: `${language === "ar" ? "الديون السابقة المدوّرة" : "Pre-Period Carried-Over"}: ${pd.previousDebt.toLocaleString()} ${getCurrencySymbol(profile)}\n` +
                 `${language === "ar" ? "ديون الفترة الحالية" : "Current Period Debt"}: ${pd.periodDebt.toLocaleString()} ${getCurrencySymbol(profile)}\n` +
                 `${language === "ar" ? "إجمالي المستحقات" : "Total Debt"}: ${pd.totalDebt.toLocaleString()} ${getCurrencySymbol(profile)}`,
          })),
        });
      if (type === "assistant_withdrawn") {
        const assistantPayments = expenses.filter(e => e.category === 'assistant_payment');
        setDrillDown({
          title: language === "ar" ? "حصص الطبيب المساعد المسحوبة" : "Assistant Doctor Withdrawals",
          items: assistantPayments.map((e: any) => {
            const astName = assistants.find(a => a.id === e.assistantId)?.name || (language === "ar" ? "طبيب مساعد" : "Assistant Doctor");
            return {
              name: astName,
              sub: `${e.note || (language === "ar" ? "سحب دفعة ماليّة" : "Withdrawal")}\n${language === "ar" ? "المبلغ: " : "Amount: "}${e.amount.toLocaleString()} ${getCurrencySymbol(profile)}`,
              date: new Date(e.date).toLocaleDateString(language === "ar" ? "ar-SY" : "en-US"),
            };
          }),
        });
      }
      if (type === "total_debts_all_time") {
        setDrillDown({
          title: language === "ar" ? "الديون الكلية (كافة الأوقات)" : "Total All-Time Debts",
          items: allTimeDebtsList.map((item) => ({
            name: item.patientName,
            sub: item.cases.map(c => `${c.title}: ${c.debt.toLocaleString()} ${getCurrencySymbol(profile)} (${language === "ar" ? "من أصل " : "out of "}${c.totalCost.toLocaleString()})`).join('\n'),
          })),
        });
      }
      if (type === "total_expenses_all_time") {
        setDrillDown({
          title: language === "ar" ? "المصاريف الكلية (كافة الأوقات)" : "Total All-Time Expenses",
          items: expenses.map((e: any) => {
            let catName = e.category;
            if (language === "ar") {
              if (e.category === 'rent') catName = 'إيجار';
              else if (e.category === 'salary') catName = 'رواتب';
              else if (e.category === 'daily') catName = 'يوميّة';
              else if (e.category === 'assistant_payment') catName = 'دفعات المساعدين';
              else if (e.category === 'materials') catName = 'مواد ومستلزمات';
              else catName = 'أخرى';
            } else {
              if (e.category === 'rent') catName = 'Rent';
              else if (e.category === 'salary') catName = 'Salaries';
              else if (e.category === 'daily') catName = 'Daily';
              else if (e.category === 'assistant_payment') catName = 'Assistant Payments';
              else if (e.category === 'materials') catName = 'Materials & Supplies';
              else catName = 'Other';
            }
            return {
              name: `${catName}${e.note ? ` - ${e.note}` : ''}`,
              sub: `${language === "ar" ? "المبلغ: " : "Amount: "}${e.amount.toLocaleString()} ${getCurrencySymbol(profile)}`,
              date: new Date(e.date).toLocaleDateString(language === "ar" ? "ar-SY" : "en-US"),
            };
          }),
        });
      }
    } else if (profile?.role === "warehouse") {
      if (type === "orders")
        setDrillDown({
          title: t("كل الطلبيات"),
          items: stats.ordersList.map((o: any) => ({
            name: o.doctorName,
            sub: `${t("المبلغ: ")}${o.total.toLocaleString()} ${getCurrencySymbol(profile)}`,
            status: o.status,
          })),
        });
      if (type === "revenue")
        setDrillDown({
          title: t("تفاصيل الحصيلة (المؤكدة)"),
          items: stats.ordersList
            .filter(
              (o: any) => o.status !== "rejected" && o.status !== "pending",
            )
            .map((o: any) => ({
              name: o.doctorName,
              sub: `${o.total.toLocaleString()} ${getCurrencySymbol(profile)} - ${new Date(o.createdAt).toLocaleDateString(language === "ar" ? "ar-SY" : "en-US")}`,
            })),
        });
      if (type === "completed")
        setDrillDown({
          title: t("طلبيات مكتملة"),
          items: stats.completedList.map((o: any) => ({
            name: o.doctorName,
            sub: `${t("القيمة: ")}${o.total.toLocaleString()} ${getCurrencySymbol(profile)}`,
          })),
        });
      if (type === "items")
        setDrillDown({
          title: t("المواد المسجلة"),
          items: stats.itemsList.map((i: any) => ({
            name: i.name,
            sub: i.category,
          })),
        });
      if (type === "rejected")
        setDrillDown({
          title: t("الطلبات المرفوضة"),
          items: stats.rejectedList.map((o: any) => ({
            name: o.doctorName,
            sub: `${t("السبب: ")}${o.rejectReason || t("غير محدد")}`,
            date: new Date(o.createdAt).toLocaleDateString(
              language === "ar" ? "ar-SY" : "en-US",
            ),
            alert: true,
          })),
        });
    }
  };

  if (loading && !refreshing) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#4F46E5" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />
      <SafeAreaView style={styles.appBar}>
        <View
          style={[
            styles.header,
            {
              flexDirection: isRTL ? "row-reverse" : "row",
              justifyContent: "flex-start",
              gap: 12,
            },
          ]}
        >
          <View style={styles.iconContainer}>
            <BarChart3 size={20} color="#4F46E5" />
          </View>
          <View
            style={[
              styles.headerTitleContainer,
              { alignItems: isRTL ? "flex-end" : "flex-start" },
            ]}
          >
            <Text style={styles.headerTitle}>{t("stats")}</Text>
            <Text style={styles.headerSubtitle}>Insights & Performance</Text>
          </View>
        </View>
      </SafeAreaView>

      <ScrollView
        style={styles.flex1}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={["#4F46E5"]}
          />
        }
      >
        <View style={styles.content}>
          {/* Date Range Picker */}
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
                  {fromDate.toLocaleDateString(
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
                  {toDate.toLocaleDateString(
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
                value={fromDate}
                mode="date"
                display="spinner"
                onChange={(e, d) => {
                  setShowFromPicker(Platform.OS === "ios");
                  if (d) setFromDate(d);
                }}
              />
            )}
            {showToPicker && (
              <DateTimePicker
                value={toDate}
                mode="date"
                display="spinner"
                onChange={(e, d) => {
                  setShowToPicker(Platform.OS === "ios");
                  if (d) setToDate(d);
                }}
              />
            )}
            <Button
              title={t("تحديث الإحصائيات")}
              size="small"
              onPress={() => loadStats(true)}
              style={{ marginTop: 12 }}
            />
          </Card>

          <View
            style={[
              styles.summaryGrid,
              { flexDirection: isRTL ? "row-reverse" : "row" },
            ]}
          >
            {profile?.role === "warehouse" ? (
              <>
                <StatCard
                  label={t("المبيعات المؤكدة")}
                  value={`${stats.totalRevenue?.toLocaleString()} ${getCurrencySymbol(profile)}`}
                  icon={DollarSign}
                  color="#10B981"
                  onPress={() => handleStatClick("revenue")}
                />
                <StatCard
                  label={t("إجمالي الطلبيات")}
                  value={stats.totalOrders}
                  icon={ShoppingCart}
                  color="#4F46E5"
                  onPress={() => handleStatClick("orders")}
                />
                <StatCard
                  label={t("تم تسليمها")}
                  value={stats.completedOrders}
                  icon={CheckCircle2}
                  color="#8B5CF6"
                  onPress={() => handleStatClick("completed")}
                />
                <StatCard
                  label={t("طلبات مرفوضة")}
                  value={stats.rejectedCount}
                  icon={X}
                  color="#EF4444"
                  onPress={() => handleStatClick("rejected")}
                />
                <StatCard
                  label={t("المواد المتوفرة")}
                  value={stats.totalItems}
                  icon={Package}
                  color="#F59E0B"
                  onPress={() => handleStatClick("items")}
                />
              </>
            ) : profile?.role === "super_admin" ? (
              <>
                {/* Section 1: User Accounts */}
                <View style={{ width: "100%", marginVertical: 8 }} id="super-admin-users-sec">
                  <View
                    style={{
                      flexDirection: isRTL ? "row-reverse" : "row",
                      justifyContent: "space-between",
                      alignItems: "center",
                      marginBottom: 12,
                      paddingHorizontal: 4,
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 14,
                        fontWeight: "bold",
                        color: "#475569",
                      }}
                    >
                      {language === "ar" ? "إحصائيات حسابات المستخدمين" : "User Accounts Statistics"}
                    </Text>
                    <TouchableOpacity
                      onPress={refreshUserStats}
                      disabled={cardLoading.users}
                      style={{
                        paddingHorizontal: 8,
                        paddingVertical: 5,
                        backgroundColor: "#F1F5F9",
                        borderRadius: 6,
                        flexDirection: isRTL ? "row-reverse" : "row",
                        alignItems: "center",
                        gap: 4,
                      }}
                      id="refresh-users-btn"
                    >
                      <RefreshCw size={12} color={cardLoading.users ? "#94A3B8" : "#4F46E5"} />
                      <Text style={{ fontSize: 10, color: cardLoading.users ? "#94A3B8" : "#4F46E5", fontWeight: "600" }}>
                        {cardLoading.users ? (language === "ar" ? "جاري التحديث..." : "Refreshing...") : (language === "ar" ? "تحديث" : "Refresh")}
                      </Text>
                    </TouchableOpacity>
                  </View>

                  <View
                    style={{
                      flexDirection: isRTL ? "row-reverse" : "row",
                      flexWrap: "wrap",
                      gap: 16,
                      marginBottom: 16,
                    }}
                  >
                    <StatCard
                      label={
                        language === "ar"
                          ? "المدراء الموافق عليهم"
                          : "Approved Admins"
                      }
                      value={stats.totalAdmins}
                      icon={ShieldCheck}
                      color="#4F46E5"
                      onPress={() => handleStatClick("approved_admins")}
                    />
                    <StatCard
                      label={
                        language === "ar"
                          ? "المدراء بانتظار التفعيل"
                          : "Admins Pending Approval"
                      }
                      value={stats.totalPendingAdmins || 0}
                      icon={Clock}
                      color="#4F46E5"
                      onPress={() => handleStatClick("super_pending_admins")}
                    />
                    <StatCard
                      label={
                        language === "ar"
                          ? "المدراء الملغى تفعيلهم"
                          : "Deactivated Admins"
                      }
                      value={stats.totalDeactivatedAdmins}
                      icon={X}
                      color="#E11D48"
                      onPress={() => handleStatClick("deactivated_admins")}
                    />
                    <StatCard
                      label={
                        language === "ar"
                          ? "المستودعات المفعلة"
                          : "Approved Warehouses"
                      }
                      value={stats.totalWarehouses}
                      icon={Package}
                      color="#10B981"
                      onPress={() => handleStatClick("super_warehouses")}
                    />
                    <StatCard
                      label={
                        language === "ar"
                          ? "المستودعات بانتظار التفعيل"
                          : "Warehouses Pending Approval"
                      }
                      value={stats.totalPendingWarehouses || 0}
                      icon={Clock}
                      color="#10B981"
                      onPress={() => handleStatClick("super_pending_warehouses")}
                    />
                    <StatCard
                      label={
                        language === "ar"
                          ? "المستودعات الملغى تفعيلها"
                          : "Deactivated Warehouses"
                      }
                      value={stats.totalDeactivatedWarehouses || 0}
                      icon={X}
                      color="#EF4444"
                      onPress={() => handleStatClick("super_deactivated_warehouses")}
                    />
                    <StatCard
                      label={
                        language === "ar" ? "الأطباء المفعلين" : "Approved Doctors"
                      }
                      value={stats.totalDoctors}
                      icon={Users}
                      color="#F59E0B"
                      onPress={() => handleStatClick("super_doctors")}
                    />
                    <StatCard
                      label={
                        language === "ar"
                          ? "الأطباء بانتظار التفعيل"
                          : "Doctors Pending Approval"
                      }
                      value={stats.totalPendingDoctors || 0}
                      icon={Clock}
                      color="#F59E0B"
                      onPress={() => handleStatClick("super_pending_doctors")}
                    />
                    <StatCard
                      label={
                        language === "ar"
                          ? "الأطباء الملغى تفعيلهم"
                          : "Deactivated Doctors"
                      }
                      value={stats.totalDeactivatedDoctors || 0}
                      icon={X}
                      color="#F43F5E"
                      onPress={() => handleStatClick("super_deactivated_doctors")}
                    />
                    <StatCard
                      label={
                        language === "ar" ? "طلبات الأطباء المرفوضة" : "Rejected Doctor Requests"
                      }
                      value={stats.rejectedDoctorsCount}
                      icon={X}
                      color="#E11D48"
                      onPress={() => handleStatClick("super_rejected_doctors")}
                    />
                    <StatCard
                      label={
                        language === "ar" ? "طلبات المستودعات المرفوضة" : "Rejected Warehouse Requests"
                      }
                      value={stats.rejectedWarehousesCount}
                      icon={X}
                      color="#EF4444"
                      onPress={() => handleStatClick("super_rejected_warehouses")}
                    />
                  </View>
                </View>

                {/* Section 2: Order Activity */}
                <View style={{ width: "100%", marginVertical: 8, marginTop: 16 }} id="super-admin-orders-sec">
                  <View
                    style={{
                      flexDirection: isRTL ? "row-reverse" : "row",
                      justifyContent: "space-between",
                      alignItems: "center",
                      marginBottom: 12,
                      paddingHorizontal: 4,
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 14,
                        fontWeight: "bold",
                        color: "#475569",
                      }}
                    >
                      {language === "ar" ? "إحصائيات طلبيات النظام" : "System Orders Statistics"}
                    </Text>
                    <TouchableOpacity
                      onPress={refreshOrderStats}
                      disabled={cardLoading.orders}
                      style={{
                        paddingHorizontal: 8,
                        paddingVertical: 5,
                        backgroundColor: "#F1F5F9",
                        borderRadius: 6,
                        flexDirection: isRTL ? "row-reverse" : "row",
                        alignItems: "center",
                        gap: 4,
                      }}
                      id="refresh-orders-btn"
                    >
                      <RefreshCw size={12} color={cardLoading.orders ? "#94A3B8" : "#4F46E5"} />
                      <Text style={{ fontSize: 10, color: cardLoading.orders ? "#94A3B8" : "#4F46E5", fontWeight: "600" }}>
                        {cardLoading.orders ? (language === "ar" ? "جاري التحديث..." : "Refreshing...") : (language === "ar" ? "تحديث" : "Refresh")}
                      </Text>
                    </TouchableOpacity>
                  </View>

                  <View
                    style={{
                      flexDirection: isRTL ? "row-reverse" : "row",
                      flexWrap: "wrap",
                      gap: 16,
                      marginBottom: 24,
                    }}
                  >
                    <StatCard
                      label={
                        language === "ar" ? "الطلبيات المكتملة" : "Completed Orders"
                      }
                      value={stats.completedOrdersCount}
                      icon={CheckCircle2}
                      color="#10B981"
                      onPress={() => handleStatClick("completed_orders")}
                    />
                    <StatCard
                      label={
                        language === "ar" ? "طلبيات قيد المعالجة" : "Active Orders"
                      }
                      value={stats.incompleteOrdersCount}
                      icon={Clock}
                      color="#8B5CF6"
                      onPress={() => handleStatClick("incomplete_orders")}
                    />
                    <StatCard
                      label={
                        language === "ar" ? "الطلبيات المرفوضة" : "Rejected Orders"
                      }
                      value={stats.rejectedOrdersCount}
                      icon={X}
                      color="#EF4444"
                      onPress={() => handleStatClick("rejected_orders")}
                    />
                    <StatCard
                      label={
                        language === "ar" ? "الطلبيات المعلقة" : "Pending Orders"
                      }
                      value={stats.pendingOrdersCount}
                      icon={ShoppingCart}
                      color="#F59E0B"
                      onPress={() => handleStatClick("pending_orders")}
                    />
                  </View>
                </View>

                {/* Section 3: Firebase Error Logs & Monitoring */}
                <View style={{ width: "100%", marginVertical: 8, marginTop: 16 }} id="super-admin-errors-sec">
                  <View
                    style={{
                      flexDirection: isRTL ? "row-reverse" : "row",
                      justifyContent: "space-between",
                      alignItems: "center",
                      marginBottom: 12,
                      paddingHorizontal: 4,
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 14,
                        fontWeight: "bold",
                        color: "#475569",
                      }}
                    >
                      {language === "ar" ? "مراقبة سلامة النظام وأخطاء فايربيز" : "System Health & Firebase Error Logs"}
                    </Text>
                  </View>

                  <View
                    style={{
                      flexDirection: isRTL ? "row-reverse" : "row",
                      flexWrap: "wrap",
                      gap: 16,
                      marginBottom: 24,
                    }}
                  >
                    <StatCard
                      label={
                        language === "ar" ? "الأخطاء المسجلة بقاعدة البيانات" : "Logged Firestore Errors"
                      }
                      value={stats.totalFirebaseErrors || 0}
                      icon={AlertTriangle}
                      color="#DC2626"
                      onPress={() => handleStatClick("firebase_errors")}
                    />
                  </View>
                </View>
              </>
            ) : profile?.role === "admin" ? (
              <>
                <StatCard
                  label={
                    language === "ar" ? "أطباء مفعلين" : "Approved Doctors"
                  }
                  value={stats.myApprovedDoctorsCount}
                  icon={Users}
                  color="#10B981"
                  onPress={() => handleStatClick("approved_doctors")}
                />
                <StatCard
                  label={
                    language === "ar" ? "مستودعات مفعلة" : "Approved Warehouses"
                  }
                  value={stats.myApprovedWarehousesCount}
                  icon={Package}
                  color="#4F46E5"
                  onPress={() => handleStatClick("approved_warehouses")}
                />
                <StatCard
                  label={
                    language === "ar"
                      ? "أطباء ملغى تفعيلهم"
                      : "Deactivated Doctors"
                  }
                  value={stats.deactivatedDoctorsCount}
                  icon={Users}
                  color="#F59E0B"
                  onPress={() => handleStatClick("deactivated_doctors")}
                />
                <StatCard
                  label={
                    language === "ar"
                      ? "مستودعات ملغى تفعيلها"
                      : "Deactivated Warehouses"
                  }
                  value={stats.deactivatedWarehousesCount}
                  icon={Package}
                  color="#E11D48"
                  onPress={() => handleStatClick("deactivated_warehouses")}
                />
                <StatCard
                  label={
                    language === "ar"
                      ? "طلبات أطباء مرفوضة"
                      : "Rejected Doctors"
                  }
                  value={stats.rejectedDoctorsCount}
                  icon={X}
                  color="#EF4444"
                  onPress={() => handleStatClick("rejected_doctors")}
                />
                <StatCard
                  label={
                    language === "ar"
                      ? "طلبات مستودعات مرفوضة"
                      : "Rejected Warehouses"
                  }
                  value={stats.rejectedWarehousesCount}
                  icon={X}
                  color="#E11D48"
                  onPress={() => handleStatClick("rejected_warehouses")}
                />
                <StatCard
                  label={
                    language === "ar" ? "إجمالي طلبيات النظام" : "System Orders"
                  }
                  value={stats.allOrdersCount}
                  icon={ShoppingCart}
                  color="#8B5CF6"
                  onPress={() => handleStatClick("admin_orders")}
                />
              </>
            ) : (
              <>
                {profile?.role === "doctor" ? (
                  <>
                    <StatCard
                      label={language === "ar" ? "إيرادات العيادة (الفترة)" : "Clinic Revenue (Period)"}
                      value={`${(stats.periodRevenue || 0).toLocaleString()} ${getCurrencySymbol(profile)}`}
                      icon={DollarSign}
                      color="#10B981"
                    />
                    <StatCard
                      label={language === "ar" ? "مصاريف العيادة (الفترة)" : "Clinic Expenses (Period)"}
                      value={`${(stats.periodExpenses || 0).toLocaleString()} ${getCurrencySymbol(profile)}`}
                      icon={FileText}
                      color="#EF4444"
                    />
                    <StatCard
                      label={language === "ar" ? "صافي ربح العيادة" : "Net Profit (Period)"}
                      value={`${(stats.periodNetProfit || 0).toLocaleString()} ${getCurrencySymbol(profile)}`}
                      icon={TrendingUp}
                      color={(stats.periodNetProfit || 0) >= 0 ? "#10B981" : "#EF4444"}
                    />
                    <StatCard
                      label={language === "ar" ? "الديون السابقة المدوّرة" : "Carried-Over Debts (Pre-Period)"}
                      value={`${(stats.previousOwedDebt || 0).toLocaleString()} ${getCurrencySymbol(profile)}`}
                      icon={Clock}
                      color="#F59E0B"
                      onPress={() => handleStatClick("debt")}
                    />
                    <StatCard
                      label={language === "ar" ? "ديون جديدة بالفترة" : "New Debts (Period)"}
                      value={`${(stats.periodOwedDebt || 0).toLocaleString()} ${getCurrencySymbol(profile)}`}
                      icon={FileText}
                      color="#EC4899"
                      onPress={() => handleStatClick("debt")}
                    />
                    <StatCard
                      label={language === "ar" ? "إجمالي الديون المستحقة" : "Total Outstanding Debts"}
                      value={`${(stats.totalOwed || 0).toLocaleString()} ${getCurrencySymbol(profile)}`}
                      icon={AlertTriangle}
                      color="#D97706"
                      onPress={() => handleStatClick("debt")}
                    />
                    <StatCard
                      label={language === "ar" ? "حصص الطبيب المساعد المسحوبة" : "Assistant Doctor Withdrawals"}
                      value={`${totalAssistantWithdrawnAllTime.toLocaleString()} ${getCurrencySymbol(profile)}`}
                      icon={FileText}
                      color="#3B82F6"
                      onPress={() => handleStatClick("assistant_withdrawn")}
                    />
                    <StatCard
                      label={language === "ar" ? "الديون الكلية (كافة الأوقات)" : "Total Debts (All-Time)"}
                      value={`${totalDebtsAllTime.toLocaleString()} ${getCurrencySymbol(profile)}`}
                      icon={AlertTriangle}
                      color="#EA580C"
                      onPress={() => handleStatClick("total_debts_all_time")}
                    />
                    <StatCard
                      label={language === "ar" ? "المصاريف الكلية (كافة الأوقات)" : "Total Expenses (All-Time)"}
                      value={`${totalExpensesAllTime.toLocaleString()} ${getCurrencySymbol(profile)}`}
                      icon={FileText}
                      color="#DC2626"
                      onPress={() => handleStatClick("total_expenses_all_time")}
                    />
                    <StatCard
                      label={t("إجمالي المرضى")}
                      value={stats.patientCount}
                      icon={Users}
                      color="#4F46E5"
                      onPress={() => handleStatClick("patients")}
                    />
                    <StatCard
                      label={t("طلبات الشراء")}
                      value={stats.totalOrders}
                      icon={ShoppingCart}
                      color="#6366F1"
                      onPress={() => handleStatClick("orders")}
                    />
                    <StatCard
                      label={t("المخزن")}
                      value={stats.inventoryCount}
                      icon={Package}
                      color="#8B5CF6"
                      onPress={() => handleStatClick("inventory")}
                    />
                    {stats.lowStockCount > 0 && (
                      <StatCard
                        label={t("نواقص مخزن")}
                        value={stats.lowStockCount}
                        icon={AlertTriangle}
                        color="#EF4444"
                        onPress={() => handleStatClick("inventory")}
                      />
                    )}
                  </>
                ) : (
                  <>
                    <StatCard
                      label={t("إجمالي المدفوعات")}
                      value={`${stats.totalSpent?.toLocaleString()} ${getCurrencySymbol(profile)}`}
                      icon={DollarSign}
                      color="#10B981"
                    />
                    <StatCard
                      label={t("طلبات الشراء")}
                      value={stats.totalOrders}
                      icon={ShoppingCart}
                      color="#4F46E5"
                      onPress={() => handleStatClick("orders")}
                    />
                    <StatCard
                      label={t("إجمالي المرضى")}
                      value={stats.patientCount}
                      icon={Users}
                      color="#F59E0B"
                      onPress={() => handleStatClick("patients")}
                    />
                    <StatCard
                      label={t("ديون مرضى")}
                      value={`${stats.totalOwed?.toLocaleString()} ${getCurrencySymbol(profile)}`}
                      icon={FileText}
                      color="#EF4444"
                      onPress={() => handleStatClick("debt")}
                    />
                    <StatCard
                      label={t("المخزن")}
                      value={stats.inventoryCount}
                      icon={Package}
                      color="#8B5CF6"
                      onPress={() => handleStatClick("inventory")}
                    />
                    {stats.lowStockCount > 0 && (
                      <StatCard
                        label={t("نواقص مخزن")}
                        value={stats.lowStockCount}
                        icon={AlertTriangle}
                        color="#EF4444"
                        onPress={() => handleStatClick("inventory")}
                      />
                    )}
                  </>
                )}
              </>
            )}
          </View>

          {profile?.role === "super_admin" && stats.admins && (
            <View style={styles.detailsSection}>
              <Text
                style={[
                  styles.sectionTitle,
                  { textAlign: isRTL ? "right" : "left" },
                ]}
              >
                {t("أداء مدراء النظام")}
              </Text>
              <View style={styles.listContainer}>
                {stats.admins.map((adm: any) => (
                  <TouchableOpacity
                    key={adm.id}
                    onPress={() =>
                      setDrillDown({
                        title: `${t("موافقات ")}${adm.fullName}`,
                        items: adm.details,
                      })
                    }
                  >
                    <Card
                      style={[
                        styles.adminCard,
                        { flexDirection: isRTL ? "row-reverse" : "row" },
                      ]}
                    >
                      <View
                        style={[
                          styles.adminInfo,
                          { alignItems: isRTL ? "flex-end" : "flex-start" },
                        ]}
                      >
                        <Text style={styles.adminName}>{adm.fullName}</Text>
                        <View
                          style={[
                            styles.adminStatsRow,
                            { flexDirection: isRTL ? "row-reverse" : "row" },
                          ]}
                        >
                          <View
                            style={[
                              styles.miniStat,
                              { flexDirection: isRTL ? "row-reverse" : "row" },
                            ]}
                          >
                            <Package size={10} color="#6366F1" />
                            <Text style={styles.miniStatText}>
                              {adm.approvedWarehouses} {t("مستودع")}
                            </Text>
                          </View>
                          <View
                            style={[
                              styles.miniStat,
                              { flexDirection: isRTL ? "row-reverse" : "row" },
                            ]}
                          >
                            <Users size={10} color="#F59E0B" />
                            <Text style={styles.miniStatText}>
                              {adm.approvedDoctors} {t("طبيب")}
                            </Text>
                          </View>
                        </View>
                        <Text
                          style={[
                            styles.adminSub,
                            { textAlign: isRTL ? "right" : "left" },
                          ]}
                        >
                          {t("إجمالي التفعيلات: ")}
                          {adm.approvedTotal}
                        </Text>
                      </View>
                      {isRTL ? (
                        <ChevronLeft size={20} color="#CBD5E1" />
                      ) : (
                        <ChevronRight size={20} color="#CBD5E1" />
                      )}
                    </Card>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          )}
        </View>
      </ScrollView>

      {/* Drill Down Modal */}
      <Modal visible={!!drillDown} transparent animationType="slide" onRequestClose={() => setDrillDown(null)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View
              style={[
                styles.modalHeader,
                { flexDirection: isRTL ? "row-reverse" : "row" },
              ]}
            >
              <Text style={styles.modalTitle}>{drillDown?.title}</Text>
              <TouchableOpacity onPress={() => setDrillDown(null)}>
                <X size={24} color="#64748B" />
              </TouchableOpacity>
            </View>
            <FlatList
              data={drillDown?.items}
              keyExtractor={(item, index) => index.toString()}
              renderItem={({ item }) => {
                if (item.isErrorObj) {
                  const errDate = item.timestamp
                    ? new Date(item.timestamp).toLocaleDateString(
                        language === "ar" ? "ar-SY" : "en-US",
                        {
                          year: "numeric",
                          month: "short",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                          second: "2-digit",
                        },
                      )
                    : "";

                  return (
                    <View
                      style={[
                        styles.drillDownItem,
                        { display: "flex", flexDirection: "column", gap: 8, padding: 12 },
                      ]}
                    >
                      <View
                        style={{
                          flexDirection: isRTL ? "row-reverse" : "row",
                          justifyContent: "space-between",
                          alignItems: "center",
                        }}
                      >
                        <Text
                          style={[
                            styles.drillName,
                            { color: "#DC2626", fontWeight: "bold", flex: 1, fontSize: 13, textAlign: isRTL ? "right" : "left" },
                          ]}
                        >
                          ⚠️ {item.name}
                        </Text>
                        <TouchableOpacity
                          onPress={() => {
                            if (Platform.OS === "web") {
                              if (confirm(language === "ar" ? "هل أنت متأكد من حذف هذا السجل نهائياً؟" : "Are you sure you want to delete this error log permanently?")) {
                                handleDeleteErrorLog(item.id);
                              }
                            } else {
                              Alert.alert(
                                language === "ar" ? "تأكيد الحذف" : "Confirm Delete",
                                language === "ar" ? "هل أنت متأكد من حذف هذا السجل نهائياً؟" : "Are you sure you want to delete this error log permanently?",
                                [
                                  { text: language === "ar" ? "إلغاء" : "Cancel", style: "cancel" },
                                  { text: language === "ar" ? "حذف" : "Delete", style: "destructive", onPress: () => handleDeleteErrorLog(item.id) }
                                ]
                              );
                            }
                          }}
                          style={{
                            backgroundColor: "#FEE2E2",
                            paddingHorizontal: 8,
                            paddingVertical: 4,
                            borderRadius: 6,
                            borderWidth: 1,
                            borderColor: "#FCA5A5",
                            flexDirection: isRTL ? "row-reverse" : "row",
                            alignItems: "center",
                            gap: 4,
                            marginLeft: isRTL ? 0 : 8,
                            marginRight: isRTL ? 8 : 0,
                          }}
                        >
                          <Trash2 size={12} color="#EF4444" />
                          <Text
                            style={{
                              color: "#EF4444",
                              fontSize: 10,
                              fontWeight: "bold",
                            }}
                          >
                            {language === "ar" ? "مسح" : "Delete"}
                          </Text>
                        </TouchableOpacity>
                      </View>

                      <View
                        style={{
                          gap: 4,
                          alignItems: isRTL ? "flex-end" : "flex-start",
                          paddingLeft: isRTL ? 0 : 4,
                          paddingRight: isRTL ? 4 : 0,
                        }}
                      >
                        <Text style={{ fontSize: 11, color: "#475569" }}>
                          {language === "ar" ? "تاريخ الحدوث:" : "Occurred at:"} {errDate}
                        </Text>
                        {item.path ? (
                          <Text style={{ fontSize: 11, color: "#1E293B", fontWeight: "600" }}>
                            {language === "ar" ? "المسار:" : "Path:"} <Text style={{ fontFamily: "monospace", color: "#2563EB" }}>{item.path}</Text>
                          </Text>
                        ) : null}
                        <Text style={{ fontSize: 11, color: "#1E293B", fontWeight: "600" }}>
                          {language === "ar" ? "العملية:" : "Operation:"} <Text style={{ color: "#3B82F6", fontWeight: "bold" }}>{item.operationType?.toUpperCase()}</Text>
                        </Text>
                        <Text style={{ fontSize: 11, color: "#1E293B" }}>
                          {language === "ar" ? "رمز النظام الأساسي:" : "Platform:"} <Text style={{ color: "#84CC16", fontWeight: "bold" }}>{item.platform}</Text>
                        </Text>
                        
                        {item.authInfo?.userId ? (
                          <View style={{ marginTop: 4, padding: 6, backgroundColor: "#F8FAFC", borderRadius: 4, width: "100%", borderWidth: 1, borderColor: "#E2E8F0" }}>
                            <Text style={{ fontSize: 10, color: "#64748B", fontWeight: "bold" }}>
                              👤 {language === "ar" ? "معلومات هوية المستخدم:" : "User Context Info:"}
                            </Text>
                            <Text style={{ fontSize: 10, color: "#334155", fontFamily: "monospace" }}>
                              UID: {item.authInfo.userId}
                            </Text>
                            {item.authInfo.email ? (
                              <Text style={{ fontSize: 10, color: "#334155" }}>
                                {language === "ar" ? "البريد الإلكتروني:" : "Email:"} {item.authInfo.email}
                              </Text>
                            ) : null}
                          </View>
                        ) : (
                          <Text style={{ fontSize: 11, color: "#64748B", fontStyle: "italic" }}>
                            👤 {language === "ar" ? "المستخدم غير مسجل الدخول" : "User Not Logged In"}
                          </Text>
                        )}
                      </View>
                    </View>
                  );
                }

                if (item.isUserObj) {
                  return (
                    <View
                      style={[
                        styles.drillDownItem,
                        {
                          flexDirection: isRTL ? "row-reverse" : "row",
                          justifyContent: "space-between",
                          alignItems: "center",
                        },
                      ]}
                    >
                      <View
                        style={[
                          styles.drillInfo,
                          {
                            flex: 1,
                            alignItems: isRTL ? "flex-end" : "flex-start",
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.drillName,
                            { textAlign: isRTL ? "right" : "left" },
                          ]}
                        >
                          {item.fullName}
                        </Text>
                        <Text
                          style={[
                            styles.drillSub,
                            { textAlign: isRTL ? "right" : "left" },
                          ]}
                        >
                          {item.phone || item.email}
                        </Text>
                        {!item.isRejectedObj && item.approvedAt && (
                          <Text
                            style={{
                              fontSize: 11,
                              color: "#6366F1",
                              marginTop: 4,
                              fontWeight: "700",
                            }}
                          >
                            {t("تاريخ التفعيل")}:{" "}
                            {formatApprovedDate(item.approvedAt)}
                          </Text>
                        )}
                        {!item.isRejectedObj && item.approvedByName && (
                          <Text
                            style={{
                              fontSize: 11,
                              color: "#10B981",
                              marginTop: 2,
                              fontWeight: "600",
                            }}
                          >
                            {language === "ar"
                              ? `المشرف المسؤول: ${item.approvedByName}`
                              : `Approved By: ${item.approvedByName}`}
                          </Text>
                        )}
                        {item.isRejectedObj && item.rejectedAt && (
                          <Text
                            style={{
                              fontSize: 11,
                              color: "#EF4444",
                              marginTop: 4,
                              fontWeight: "700",
                            }}
                          >
                            {language === "ar" ? "تاريخ الرفض" : "Rejection Date"}:{" "}
                            {formatApprovedDate(item.rejectedAt)}
                          </Text>
                        )}
                        {item.isRejectedObj && item.rejectedByName && (
                          <Text
                            style={{
                              fontSize: 11,
                              color: "#DC2626",
                              marginTop: 2,
                              fontWeight: "600",
                            }}
                          >
                            {language === "ar"
                              ? `المدير الرافض: ${item.rejectedByName}`
                              : `Rejected By: ${item.rejectedByName}`}
                          </Text>
                        )}
                      </View>
                      {(profile?.role === "admin" ||
                        profile?.role === "super_admin") && (
                        <View
                          style={{
                            flexDirection: isRTL ? "row-reverse" : "row",
                            gap: 6,
                            alignItems: "center",
                          }}
                        >
                          {item.isApproved ? (
                            <TouchableOpacity
                              onPress={() =>
                                handleDeactivateUser(item.id, item.fullName)
                              }
                              style={{
                                backgroundColor: "#FFFBEB",
                                paddingHorizontal: 10,
                                paddingVertical: 6,
                                borderRadius: 8,
                                borderWidth: 1,
                                borderColor: "#FDE68A",
                                justifyContent: "center",
                                alignItems: "center",
                              }}
                            >
                              <Text
                                style={{
                                  color: "#D97706",
                                  fontSize: 11,
                                  fontWeight: "bold",
                                }}
                              >
                                {t("إلغاء التفعيل")}
                              </Text>
                            </TouchableOpacity>
                          ) : (
                            <TouchableOpacity
                              onPress={() =>
                                handleActivateUser(item.id, item.fullName)
                              }
                              style={{
                                backgroundColor: "#ECFDF5",
                                paddingHorizontal: 10,
                                paddingVertical: 6,
                                borderRadius: 8,
                                borderWidth: 1,
                                borderColor: "#A7F3D0",
                                justifyContent: "center",
                                alignItems: "center",
                              }}
                            >
                              <Text
                                style={{
                                  color: "#059669",
                                  fontSize: 11,
                                  fontWeight: "bold",
                                }}
                              >
                                {language === "ar" ? "تفعيل" : "Activate"}
                              </Text>
                            </TouchableOpacity>
                          )}

                          <TouchableOpacity
                            onPress={() => {
                              setDeleteTarget({
                                id: item.id,
                                fullName: item.fullName,
                                type: "user",
                              });
                              setDeleteTimer(5);
                            }}
                            style={{
                              backgroundColor: "#FEE2E2",
                              paddingHorizontal: 10,
                              paddingVertical: 6,
                              borderRadius: 8,
                              borderWidth: 1,
                              borderColor: "#FCA5A5",
                              justifyContent: "center",
                              alignItems: "center",
                            }}
                          >
                            <Text
                              style={{
                                color: "#EF4444",
                                fontSize: 11,
                                fontWeight: "bold",
                              }}
                            >
                              {language === "ar" ? "حذف نهائي" : "Delete"}
                            </Text>
                          </TouchableOpacity>
                        </View>
                      )}
                    </View>
                  );
                }

                if (item.isOrderObj) {
                  const orderDate = item.createdAt
                    ? new Date(item.createdAt).toLocaleDateString(
                        language === "ar" ? "ar-SY" : "en-US",
                        {
                          year: "numeric",
                          month: "short",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        },
                      )
                    : "";

                  let stallMessage = "";
                  if (item.status === "pending") {
                    stallMessage =
                      language === "ar"
                        ? "متوقفة عند: انتظار موافقة المستودع"
                        : "Stalled at: Waiting for warehouse approval";
                  } else if (item.status === "confirmed") {
                    stallMessage =
                      language === "ar"
                        ? "متوقفة عند: لم يتم شحنها بعد"
                        : "Stalled at: Confirmed, waiting for shipment";
                  } else if (item.status === "on_the_way") {
                    stallMessage =
                      language === "ar"
                        ? "متوقفة عند: في الطريق، بانتظار استلام الطبيب"
                        : "Stalled at: Out for delivery, waiting for doctor receipt";
                  }

                  return (
                    <View
                      style={[
                        styles.drillDownItem,
                        { display: "flex", flexDirection: "column", gap: 8 },
                      ]}
                    >
                      <View
                        style={{
                          flexDirection: isRTL ? "row-reverse" : "row",
                          justifyContent: "space-between",
                          alignItems: "center",
                        }}
                      >
                        <Text
                          style={[
                            styles.drillName,
                            { color: "#4F46E5", fontWeight: "bold" },
                          ]}
                        >
                          {item.name}
                        </Text>
                        <TouchableOpacity
                          onPress={() => {
                            setDeleteTarget({
                              id: item.id,
                              fullName: item.name,
                              type: "order",
                            });
                            setDeleteTimer(5);
                          }}
                          style={{
                            backgroundColor: "#FEE2E2",
                            paddingHorizontal: 10,
                            paddingVertical: 6,
                            borderRadius: 8,
                            borderWidth: 1,
                            borderColor: "#FCA5A5",
                            flexDirection: isRTL ? "row-reverse" : "row",
                            alignItems: "center",
                            gap: 4,
                          }}
                        >
                          <Trash2 size={12} color="#EF4444" />
                          <Text
                            style={{
                              color: "#EF4444",
                              fontSize: 11,
                              fontWeight: "bold",
                            }}
                          >
                            {language === "ar" ? "حذف نهائي" : "Delete"}
                          </Text>
                        </TouchableOpacity>
                      </View>

                      <View
                        style={{
                          gap: 4,
                          alignItems: isRTL ? "flex-end" : "flex-start",
                        }}
                      >
                        <View
                          style={{
                            flexDirection: isRTL ? "row-reverse" : "row",
                            gap: 4,
                          }}
                        >
                          <Text
                            style={{
                              fontSize: 12,
                              fontWeight: "bold",
                              color: "#374151",
                            }}
                          >
                            {language === "ar" ? "الطبيب:" : "Doctor:"}
                          </Text>
                          <Text style={{ fontSize: 12, color: "#4B5563" }}>
                            {item.doctorName}
                          </Text>
                        </View>
                        <View
                          style={{
                            flexDirection: isRTL ? "row-reverse" : "row",
                            gap: 4,
                          }}
                        >
                          <Text
                            style={{
                              fontSize: 12,
                              fontWeight: "bold",
                              color: "#374151",
                            }}
                          >
                            {language === "ar" ? "المستودع:" : "Warehouse:"}
                          </Text>
                          <Text style={{ fontSize: 12, color: "#4B5563" }}>
                            {item.warehouseName}
                          </Text>
                        </View>
                        <View
                          style={{
                            flexDirection: isRTL ? "row-reverse" : "row",
                            gap: 4,
                          }}
                        >
                          <Text style={{ fontSize: 11, color: "#9CA3AF" }}>
                            {orderDate}
                          </Text>
                        </View>
                      </View>

                      {/* Items Breakdown */}
                      <View
                        style={{
                          backgroundColor: "#F9FAFB",
                          padding: 10,
                          borderRadius: 8,
                          borderWidth: 1,
                          borderColor: "#E5E7EB",
                          marginTop: 4,
                        }}
                      >
                        <Text
                          style={{
                            fontSize: 11,
                            fontWeight: "bold",
                            color: "#4B5563",
                            marginBottom: 4,
                            textAlign: isRTL ? "right" : "left",
                          }}
                        >
                          {language === "ar"
                            ? "محتويات الطلب:"
                            : "Order Contents:"}
                        </Text>
                        {(item.items || []).map((it: any, index: number) => (
                          <View
                            key={index}
                            style={{
                              flexDirection: isRTL ? "row-reverse" : "row",
                              justifyContent: "space-between",
                              paddingVertical: 2,
                            }}
                          >
                            <Text style={{ fontSize: 11, color: "#374151" }}>
                              • {it.name}
                            </Text>
                            <Text style={{ fontSize: 11, color: "#6B7280" }}>
                              {it.quantity}{" "}
                              {it.unit ||
                                (language === "ar" ? "قطعة" : "pcs")}{" "}
                              x {it.price?.toLocaleString()}
                            </Text>
                          </View>
                        ))}
                        <View
                          style={{
                            height: 1,
                            backgroundColor: "#E5E7EB",
                            marginVertical: 6,
                          }}
                        />
                        <View
                          style={{
                            flexDirection: isRTL ? "row-reverse" : "row",
                            justifyContent: "space-between",
                          }}
                        >
                          <Text
                            style={{
                              fontSize: 12,
                              fontWeight: "bold",
                              color: "#111827",
                            }}
                          >
                            {language === "ar"
                              ? "الإجمالي المالي:"
                              : "Financial Total:"}
                          </Text>
                          <Text
                            style={{
                              fontSize: 12,
                              fontWeight: "bold",
                              color: "#10B981",
                            }}
                          >
                            {item.totals ? (
                              Object.entries(item.totals).map(([cur, val]: any) => {
                                const codes: { [key: string]: string } = { SYP: language === "ar" ? "ل.س" : "SYP", USD: "$", TRY: "TL" };
                                return `${(val as number).toLocaleString()} ${codes[cur] || cur}`;
                              }).join(' + ')
                            ) : `${(item.total || 0).toLocaleString()} ${language === "ar" ? "ل.س" : "SYP"}`}
                          </Text>
                        </View>
                      </View>

                      {/* Status and Stall Info */}
                      <View
                        style={{
                          flexDirection: isRTL ? "row-reverse" : "row",
                          flexWrap: "wrap",
                          gap: 6,
                          alignItems: "center",
                          marginTop: 4,
                        }}
                      >
                        <View
                          style={{
                            backgroundColor:
                              item.status === "delivered"
                                ? "#D1FAE5"
                                : item.status === "rejected"
                                  ? "#FEE2E2"
                                  : "#FEF3C7",
                            paddingHorizontal: 8,
                            paddingVertical: 3,
                            borderRadius: 4,
                          }}
                        >
                          <Text
                            style={{
                              fontSize: 10,
                              fontWeight: "bold",
                              color:
                                item.status === "delivered"
                                  ? "#065F46"
                                  : item.status === "rejected"
                                    ? "#991B1B"
                                    : "#92400E",
                            }}
                          >
                            {language === "ar"
                              ? item.status === "delivered"
                                ? "مكتملة"
                                : item.status === "rejected"
                                  ? "مرفوضة"
                                  : item.status === "pending"
                                    ? "معلقة / بانتظار استلام المستودع"
                                    : "نشطة / قيد المعالجة"
                              : item.status.toUpperCase()}
                          </Text>
                        </View>
                        {stallMessage ? (
                          <Text
                            style={{
                              fontSize: 11,
                              color: "#D97706",
                              fontWeight: "500",
                            }}
                          >
                            {stallMessage}
                          </Text>
                        ) : null}
                        {item.status === "rejected" && item.rejectReason ? (
                          <Text
                            style={{
                              fontSize: 11,
                              color: "#EF4444",
                              fontWeight: "500",
                              width: "100%",
                              textAlign: isRTL ? "right" : "left",
                            }}
                          >
                            {language === "ar" ? "سبب الرفض: " : "Reason: "}{" "}
                            {item.rejectReason}
                          </Text>
                        ) : null}
                      </View>
                    </View>
                  );
                }

                return (
                  <View
                    style={[
                      styles.drillDownItem,
                      { flexDirection: isRTL ? "row-reverse" : "row" },
                    ]}
                  >
                    <View
                      style={[
                        styles.drillInfo,
                        { alignItems: isRTL ? "flex-end" : "flex-start" },
                      ]}
                    >
                      <Text
                        style={[
                          styles.drillName,
                          { textAlign: isRTL ? "right" : "left" },
                        ]}
                      >
                        {item.fullName || item.name}
                      </Text>
                      <Text
                        style={[
                          styles.drillSub,
                          { textAlign: isRTL ? "right" : "left" },
                        ]}
                      >
                        {item.sub || item.role || item.status || item.date}
                      </Text>
                    </View>
                    {item.alert && <AlertTriangle size={16} color="#EF4444" />}
                  </View>
                );
              }}
              contentContainerStyle={{ paddingBottom: 24 }}
            />
          </View>
        </View>
      </Modal>

      {/* Permanent Account Deletion Confirmation Modal with 5-second lock */}
      <Modal visible={!!deleteTarget} transparent animationType="fade" onRequestClose={() => setDeleteTarget(null)}>
        <View style={styles.deleteConfirmOverlay}>
          <View style={styles.deleteConfirmContent}>
            <View style={styles.deleteAlertIconContainer}>
              <AlertTriangle size={36} color="#EF4444" />
            </View>
            <Text style={styles.deleteConfirmTitle}>
              {deleteTarget?.type === "order"
                ? language === "ar"
                  ? "تأكيد الحذف النهائي للطلب"
                  : "Confirm Order Deletion"
                : language === "ar"
                  ? "تأكيد الحذف النهائي للملف"
                  : "Confirm Permanent Deletion"}
            </Text>
            <Text
              style={[
                styles.deleteConfirmMessage,
                { textAlign: isRTL ? "right" : "left" },
              ]}
            >
              {language === "ar"
                ? `تنبيه هام ومؤكد بالمسح!\n\nأنت على وشك حذف ملف المستخدم:\n« ${deleteTarget?.fullName || ""} »\n\nهذا الإجراء سيقوم بإزالة حسابه وبطاقته بالكامل وبشكل نهائي من قاعدة البيانات. لن يتمكن المستخدم بعد ذلك من الدخول مجدداً للنظام، ولا يمكن التراجع عن هذا القرار تحت أي ظرف.`
                : `CRITICAL WARNING!\n\nYou are about to permanently delete the account of:\n"${deleteTarget?.fullName || ""}"\n\nThis will completely purge their profile and credentials from the system. They won't be able to log in again, and this action CANNOT be undone.`}
            </Text>

            <View
              style={[
                styles.deleteConfirmActions,
                { flexDirection: isRTL ? "row-reverse" : "row" },
              ]}
            >
              <TouchableOpacity
                onPress={() => {
                  if (deleteTimer === 0 && deleteTarget) {
                    deleteTarget.type === "order"
                      ? handleDeleteOrder(deleteTarget.id)
                      : handleDeleteUser(deleteTarget.id);
                  }
                }}
                disabled={deleteTimer > 0 || isDeleting}
                style={[
                  styles.deleteBtnConfirm,
                  deleteTimer > 0 || isDeleting
                    ? styles.deleteBtnConfirmDisabled
                    : styles.deleteBtnConfirmActive,
                ]}
              >
                {isDeleting ? (
                  <ActivityIndicator size="small" color="white" />
                ) : (
                  <Text style={styles.deleteBtnConfirmText}>
                    {deleteTimer > 0
                      ? language === "ar"
                        ? `الرجاء الانتظار (${deleteTimer}ث)`
                        : `Wait (${deleteTimer}s)`
                      : language === "ar"
                        ? "أؤكد الحذف نهائياً"
                        : "Yes, Delete Permanently"}
                  </Text>
                )}
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => setDeleteTarget(null)}
                disabled={isDeleting}
                style={styles.deleteBtnCancel}
              >
                <Text style={styles.deleteBtnCancelText}>
                  {language === "ar" ? "تراجع وإلغاء" : "Cancel"}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

function StatCard({ label, value, icon: Icon, color, onPress }: any) {
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.7}
      style={styles.statCardWrapper}
    >
      <Card style={styles.statCard}>
        <View style={[styles.iconBox, { backgroundColor: `${color}10` }]}>
          <Icon size={20} color={color} />
        </View>
        <Text style={styles.statValue} numberOfLines={1}>
          {value}
        </Text>
        <Text style={styles.statLabel}>{label}</Text>
      </Card>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F8FAFC" },
  flex1: { flex: 1 },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  appBar: {
    backgroundColor: "#FFFFFF",
    borderBottomWidth: 1.5,
    borderBottomColor: "#F1F5F9",
    elevation: 2,
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.02,
    shadowRadius: 8,
  },
  header: {
    paddingHorizontal: 16,
    paddingTop: Platform.OS === "ios" ? 8 : 14,
    paddingBottom: 10,
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "space-between",
    height: 60,
  },
  iconContainer: {
    height: 40,
    width: 40,
    backgroundColor: "#F1F5F9",
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  headerTitleContainer: { 
    alignItems: "flex-end",
    justifyContent: "center",
  },
  headerTitle: { 
    fontSize: 18, 
    fontWeight: "800", 
    color: "#0F172A",
    letterSpacing: -0.3,
  },
  headerSubtitle: {
    fontSize: 10,
    fontWeight: "600",
    color: "#64748B",
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginTop: 2,
  },
  scrollContent: { paddingBottom: 40 },
  content: { padding: 24 },
  filterCard: { padding: 16, marginBottom: 24, backgroundColor: "white" },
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
  summaryGrid: {
    flexDirection: "row-reverse",
    flexWrap: "wrap",
    gap: 16,
    marginBottom: 32,
  },
  statCardWrapper: { width: "47%" },
  statCard: { padding: 20, alignItems: "center" },
  iconBox: {
    width: 48,
    height: 48,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  statValue: {
    fontSize: 13,
    fontWeight: "900",
    color: "#0F172A",
    textAlign: "center",
  },
  statLabel: {
    fontSize: 10,
    fontWeight: "700",
    color: "#94A3B8",
    marginTop: 4,
    textAlign: "center",
  },
  detailsSection: { marginTop: 8 },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "900",
    color: "#0F172A",
    textAlign: "right",
    marginBottom: 20,
  },
  listContainer: { gap: 12 },
  adminCard: {
    flexDirection: "row-reverse",
    alignItems: "center",
    padding: 16,
    gap: 12,
  },
  adminInfo: { flex: 1, alignItems: "flex-end" },
  adminName: { fontSize: 16, fontWeight: "900", color: "#0F172A" },
  adminSub: { fontSize: 11, color: "#94A3B8", fontWeight: "700", marginTop: 2 },
  adminStatsRow: {
    flexDirection: "row-reverse",
    gap: 8,
    marginTop: 4,
    marginBottom: 4,
  },
  miniStat: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#F8FAFC",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  miniStatText: { fontSize: 9, fontWeight: "700", color: "#64748B" },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "flex-end",
  },
  modalContent: {
    backgroundColor: "white",
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    padding: 24,
    maxHeight: "80%",
  },
  modalHeader: {
    flexDirection: "row-reverse",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 24,
  },
  modalTitle: { fontSize: 18, fontWeight: "900", color: "#0F172A" },
  drillDownItem: {
    flexDirection: "row-reverse",
    alignItems: "center",
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  drillInfo: { flex: 1, alignItems: "flex-end" },
  drillName: { fontSize: 14, fontWeight: "900", color: "#1E293B" },
  drillSub: { fontSize: 11, color: "#94A3B8", marginTop: 2, fontWeight: "700" },
  deleteConfirmOverlay: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.75)",
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  deleteConfirmContent: {
    backgroundColor: "white",
    borderRadius: 24,
    padding: 24,
    width: "100%",
    maxWidth: 400,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 8,
  },
  deleteAlertIconContainer: {
    height: 72,
    width: 72,
    backgroundColor: "#FEE2E2",
    borderRadius: 36,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  deleteConfirmTitle: {
    fontSize: 18,
    fontWeight: "900",
    color: "#0F172A",
    marginBottom: 12,
    textAlign: "center",
  },
  deleteConfirmMessage: {
    fontSize: 13,
    color: "#475569",
    lineHeight: 20,
    fontWeight: "600",
    marginBottom: 24,
    backgroundColor: "#F8FAFC",
    padding: 16,
    borderRadius: 12,
    width: "100%",
  },
  deleteConfirmActions: {
    gap: 12,
    width: "100%",
  },
  deleteBtnConfirm: {
    flex: 1.5,
    height: 48,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  deleteBtnConfirmDisabled: {
    backgroundColor: "#E2E8F0",
    borderWidth: 1,
    borderColor: "#CBD5E1",
  },
  deleteBtnConfirmActive: {
    backgroundColor: "#EF4444",
    shadowColor: "#EF4444",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 2,
  },
  deleteBtnConfirmText: {
    color: "white",
    fontSize: 13,
    fontWeight: "800",
  },
  deleteBtnCancel: {
    flex: 1,
    height: 48,
    backgroundColor: "#F1F5F9",
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  deleteBtnCancelText: {
    color: "#475569",
    fontSize: 13,
    fontWeight: "800",
  },
});
