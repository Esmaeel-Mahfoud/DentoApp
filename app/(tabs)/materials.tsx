import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator, SafeAreaView, StatusBar, Alert, StyleSheet, FlatList, Modal, RefreshControl, Platform, TextInput, BackHandler, KeyboardAvoidingView } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { useLocalSearchParams, router } from 'expo-router';
import { useTranslation } from '../../utils/translations';
import { useTheme } from '../../context/ThemeContext';
import { useIsFocused } from '@react-navigation/native';
import { Search, ShoppingCart, RefreshCw, Sparkles, Filter, ShoppingBag, Plus, Minus, Package, MapPin as MapPinIcon, ChevronLeft, LayoutGrid, X, PlusCircle, Trash2, Phone, ArrowLeft, Info, ChevronRight, Star, CheckCircle2, Bell, Database, Edit2, Tag } from 'lucide-react-native';
import { collection, query, where, onSnapshot, addDoc, serverTimestamp, doc, updateDoc, deleteDoc, getDocs, setDoc, getDoc, limit, orderBy } from 'firebase/firestore';

import { db } from '../../services/firebase';
import { handleFirestoreError, OperationType } from '../../services/error_handler';
import { checkIsDeviceRooted } from '../../utils/security_control';
import { Card, Button, Input } from '../../components/UI';
import DateTimePicker from '../../components/SafeDateTimePicker';
import { sendNotification, triggerOrderStatusNotification, getLocalizedNotification } from '../../services/NotificationService';

export default function MaterialsScreen() {
  const { user, profile, language } = useAuth();
  const { t, isRTL } = useTranslation(language);
  const isFocused = useIsFocused();
  const { colors, isDark } = useTheme();

  // Dynamic RTL/LTR style overrides for MaterialsScreen
  const dir = isRTL ? 'row-reverse' : 'row';
  [
    'header', 'tabContainer', 'warehouseDetailsInfo', 'detailItem', 'starsContainer',
    'ratingActions', 'row', 'ratingRowMini', 'orderSuccessCard', 'orderHeader',
    'orderContact', 'orderFooter', 'warehouseHeader', 'warehouseDetailItem',
    'warehouseFooter', 'rowCard', 'cartButton', 'cartMain', 'cartAction',
    'modalHeader', 'checkoutItem', 'checkoutTotalRow', 'currencyOptions'
  ].forEach(styleName => {
    if ((styles as any)[styleName]) {
      (styles as any)[styleName] = { ...(styles as any)[styleName], flexDirection: dir } as any;
    }
  });

  [
    'warehouseAbout', 'orderSuccessText', 'orderItemText', 'warehouseName',
    'warehouseDetailText', 'rowName', 'rowSub', 'rowPrice', 'checkoutItemName',
    'checkoutItemPrice', 'inputLabel'
  ].forEach(styleName => {
    if ((styles as any)[styleName]) {
      (styles as any)[styleName] = { ...(styles as any)[styleName], textAlign: isRTL ? 'right' : 'left' } as any;
    }
  });

  [
    'headerTitleContainer', 'rowInfo', 'checkoutItemInfo'
  ].forEach(styleName => {
    if ((styles as any)[styleName]) {
      (styles as any)[styleName] = { ...(styles as any)[styleName], alignItems: isRTL ? 'flex-end' : 'flex-start' } as any;
    }
  });

  // Safely apply dynamic theme colors to the styles object inside MaterialsScreen
  if ((styles as any).container) (styles as any).container = { ...(styles as any).container, backgroundColor: colors.background };
  if ((styles as any).loadingContainer) (styles as any).loadingContainer = { ...(styles as any).loadingContainer, backgroundColor: colors.background };
  if ((styles as any).appBar) {
    (styles as any).appBar = {
      ...(styles as any).appBar,
      backgroundColor: colors.surface,
      borderBottomColor: colors.border
    };
  }
  if ((styles as any).backButton) {
    (styles as any).backButton = {
      ...(styles as any).backButton,
      backgroundColor: colors.inputBackground,
      borderColor: colors.border
    };
  }
  if ((styles as any).refreshButton) {
    (styles as any).refreshButton = {
      ...(styles as any).refreshButton,
      backgroundColor: colors.inputBackground,
      borderColor: colors.border
    };
  }
  if ((styles as any).headerTitle) (styles as any).headerTitle = { ...(styles as any).headerTitle, color: colors.text };
  if ((styles as any).headerSubtitle) (styles as any).headerSubtitle = { ...(styles as any).headerSubtitle, color: colors.textSecondary };
  if ((styles as any).tabContainer) (styles as any).tabContainer = { ...(styles as any).tabContainer, backgroundColor: colors.inputBackground };
  if ((styles as any).activeTab) {
    (styles as any).activeTab = {
      ...(styles as any).activeTab,
      backgroundColor: colors.surface,
    };
  }
  if ((styles as any).tabText) (styles as any).tabText = { ...(styles as any).tabText, color: colors.textSecondary };
  if ((styles as any).activeTabText) (styles as any).activeTabText = { ...(styles as any).activeTabText, color: colors.primary };
  if ((styles as any).warehouseDetailsCard) {
    (styles as any).warehouseDetailsCard = {
      ...(styles as any).warehouseDetailsCard,
      backgroundColor: colors.primaryLight,
    };
  }
  if ((styles as any).detailItem) {
    (styles as any).detailItem = {
      ...(styles as any).detailItem,
      backgroundColor: colors.surface,
    };
  }
  if ((styles as any).detailText) (styles as any).detailText = { ...(styles as any).detailText, color: colors.text };
  if ((styles as any).warehouseAbout) (styles as any).warehouseAbout = { ...(styles as any).warehouseAbout, color: colors.primary };
  if ((styles as any).ratingLabel) (styles as any).ratingLabel = { ...(styles as any).ratingLabel, color: colors.primary };
  if ((styles as any).ratingCancelBtn) (styles as any).ratingCancelBtn = { ...(styles as any).ratingCancelBtn, backgroundColor: colors.inputBackground };
  if ((styles as any).ratingSubmitBtn) (styles as any).ratingSubmitBtn = { ...(styles as any).ratingSubmitBtn, backgroundColor: colors.primary };
  if ((styles as any).ratingCancelText) (styles as any).ratingCancelText = { ...(styles as any).ratingCancelText, color: colors.textSecondary };
  if ((styles as any).ratingTextMini) (styles as any).ratingTextMini = { ...(styles as any).ratingTextMini, color: '#B45309' };
  if ((styles as any).orderSuccessCard) {
    (styles as any).orderSuccessCard = {
      ...(styles as any).orderSuccessCard,
      backgroundColor: isDark ? '#064e3b' : '#ECFDF5',
      borderColor: isDark ? '#047857' : '#D1FAE5'
    };
  }
  if ((styles as any).orderSuccessText) (styles as any).orderSuccessText = { ...(styles as any).orderSuccessText, color: colors.success };
  if ((styles as any).orderCard) (styles as any).orderCard = { ...(styles as any).orderCard, backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1 };
  if ((styles as any).orderWarehouse) (styles as any).orderWarehouse = { ...(styles as any).orderWarehouse, color: colors.text };
  if ((styles as any).orderContactText) (styles as any).orderContactText = { ...(styles as any).orderContactText, color: colors.textSecondary };
  if ((styles as any).orderItems) (styles as any).orderItems = { ...(styles as any).orderItems, backgroundColor: colors.inputBackground };
  if ((styles as any).orderItemText) (styles as any).orderItemText = { ...(styles as any).orderItemText, color: colors.text };
  if ((styles as any).orderFooter) (styles as any).orderFooter = { ...(styles as any).orderFooter, borderTopColor: colors.border };
  if ((styles as any).orderDate) (styles as any).orderDate = { ...(styles as any).orderDate, color: colors.textSecondary };
  if ((styles as any).orderTotal) (styles as any).orderTotal = { ...(styles as any).orderTotal, color: colors.primary };
  if ((styles as any).warehouseCard) (styles as any).warehouseCard = { ...(styles as any).warehouseCard, backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1 };
  if ((styles as any).warehouseName) (styles as any).warehouseName = { ...(styles as any).warehouseName, color: colors.text };
  if ((styles as any).warehouseBadge) (styles as any).warehouseBadge = { ...(styles as any).warehouseBadge, backgroundColor: colors.inputBackground };
  if ((styles as any).warehouseBadgeText) (styles as any).warehouseBadgeText = { ...(styles as any).warehouseBadgeText, color: colors.textSecondary };
  if ((styles as any).warehouseDetailText) (styles as any).warehouseDetailText = { ...(styles as any).warehouseDetailText, color: colors.textSecondary };
  if ((styles as any).warehouseFooter) (styles as any).warehouseFooter = { ...(styles as any).warehouseFooter, borderTopColor: colors.border };
  if ((styles as any).browseAction) (styles as any).browseAction = { ...(styles as any).browseAction, color: colors.primary };
  if ((styles as any).rowCard) {
    (styles as any).rowCard = {
      ...(styles as any).rowCard,
      backgroundColor: colors.surface,
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: 16
    };
  }
  if ((styles as any).rowName) (styles as any).rowName = { ...(styles as any).rowName, color: colors.text };
  if ((styles as any).rowSub) (styles as any).rowSub = { ...(styles as any).rowSub, color: colors.textSecondary };
  if ((styles as any).rowPrice) (styles as any).rowPrice = { ...(styles as any).rowPrice, color: colors.primary };
  if ((styles as any).rowDelete) (styles as any).rowDelete = { ...(styles as any).rowDelete, backgroundColor: isDark ? '#450a0a' : '#FFF1F2' };
  if ((styles as any).rowStepBtn) {
    (styles as any).rowStepBtn = {
      ...(styles as any).rowStepBtn,
      backgroundColor: colors.inputBackground,
      borderColor: colors.border
    };
  }
  if ((styles as any).rowQty) (styles as any).rowQty = { ...(styles as any).rowQty, color: colors.text };
  if ((styles as any).rowAddBtn) (styles as any).rowAddBtn = { ...(styles as any).rowAddBtn, backgroundColor: colors.text };
  if ((styles as any).emptyText) (styles as any).emptyText = { ...(styles as any).emptyText, color: colors.textSecondary };
  if ((styles as any).cartButton) (styles as any).cartButton = { ...(styles as any).cartButton, backgroundColor: colors.text };
  if ((styles as any).cartBadge) (styles as any).cartBadge = { ...(styles as any).cartBadge, backgroundColor: colors.primary };
  if ((styles as any).cartAction) (styles as any).cartAction = { ...(styles as any).cartAction, backgroundColor: colors.primary };
  if ((styles as any).modalContent) {
    (styles as any).modalContent = {
      ...(styles as any).modalContent,
      backgroundColor: colors.surface,
    };
  }
  if ((styles as any).modalHeader) (styles as any).modalHeader = { ...(styles as any).modalHeader, borderBottomColor: colors.border };
  if ((styles as any).modalTitle) (styles as any).modalTitle = { ...(styles as any).modalTitle, color: colors.text };
  if ((styles as any).checkoutItem) (styles as any).checkoutItem = { ...(styles as any).checkoutItem, borderBottomColor: colors.border };
  if ((styles as any).checkoutItemName) (styles as any).checkoutItemName = { ...(styles as any).checkoutItemName, color: colors.text };
  if ((styles as any).checkoutItemPrice) (styles as any).checkoutItemPrice = { ...(styles as any).checkoutItemPrice, color: colors.primary };
  if ((styles as any).checkoutStepper) {
    (styles as any).checkoutStepper = {
      ...(styles as any).checkoutStepper,
      backgroundColor: colors.inputBackground,
      borderColor: colors.border
    };
  }
  if ((styles as any).checkoutStepBtn) {
    (styles as any).checkoutStepBtn = {
      ...(styles as any).checkoutStepBtn,
      backgroundColor: colors.surface,
    };
  }
  if ((styles as any).checkoutQty) (styles as any).checkoutQty = { ...(styles as any).checkoutQty, color: colors.text };
  if ((styles as any).checkoutFooter) {
    (styles as any).checkoutFooter = {
      ...(styles as any).checkoutFooter,
      borderTopColor: colors.border,
    };
  }
  if ((styles as any).checkoutTotalLabel) (styles as any).checkoutTotalLabel = { ...(styles as any).checkoutTotalLabel, color: colors.text };
  if ((styles as any).checkoutTotalValue) (styles as any).checkoutTotalValue = { ...(styles as any).checkoutTotalValue, color: colors.primary };
  if ((styles as any).inputLabel) (styles as any).inputLabel = { ...(styles as any).inputLabel, color: colors.textSecondary };
  if ((styles as any).currencyBtn) {
    (styles as any).currencyBtn = {
      ...(styles as any).currencyBtn,
      backgroundColor: colors.inputBackground,
      borderColor: colors.border
    };
  }
  if ((styles as any).activeCurrencyBtn) {
    (styles as any).activeCurrencyBtn = {
      ...(styles as any).activeCurrencyBtn,
      backgroundColor: colors.primary,
      borderColor: colors.primary
    };
  }
  if ((styles as any).currencyBtnText) (styles as any).currencyBtnText = { ...(styles as any).currencyBtnText, color: colors.textSecondary };
  if ((styles as any).activeCurrencyBtnText) (styles as any).activeCurrencyBtnText = { ...(styles as any).activeCurrencyBtnText, color: 'white' };
  if ((styles as any).unavailableBadge) {
    (styles as any).unavailableBadge = {
      ...(styles as any).unavailableBadge,
      backgroundColor: isDark ? '#450a0a' : '#FEE2E2',
      borderColor: isDark ? '#f87171' : '#FCA5A5'
    };
  }
  if ((styles as any).unavailableBadgeText) (styles as any).unavailableBadgeText = { ...(styles as any).unavailableBadgeText, color: colors.error };
  if ((styles as any).rowToggleUnavailable) {
    (styles as any).rowToggleUnavailable = {
      ...(styles as any).rowToggleUnavailable,
      backgroundColor: colors.primaryLight,
      borderColor: colors.primary
    };
  }
  if ((styles as any).rowToggleAvailable) {
    (styles as any).rowToggleAvailable = {
      ...(styles as any).rowToggleAvailable,
      backgroundColor: isDark ? '#450a0a' : '#FFF1F2',
      borderColor: isDark ? '#FECDD3' : '#FECDD3'
    };
  }
  if ((styles as any).rowToggleTextUnavailable) (styles as any).rowToggleTextUnavailable = { ...(styles as any).rowToggleTextUnavailable, color: colors.primary };
  if ((styles as any).rowToggleTextAvailable) (styles as any).rowToggleTextAvailable = { ...(styles as any).rowToggleTextAvailable, color: colors.error };
  if ((styles as any).doctorUnavailableLabel) (styles as any).doctorUnavailableLabel = { ...(styles as any).doctorUnavailableLabel, backgroundColor: colors.inputBackground };
  if ((styles as any).doctorUnavailableLabelText) (styles as any).doctorUnavailableLabelText = { ...(styles as any).doctorUnavailableLabelText, color: colors.textSecondary };
  if ((styles as any).modalBg) (styles as any).modalBg = { ...(styles as any).modalBg, backgroundColor: colors.background };
  if ((styles as any).pickerOverlay) (styles as any).pickerOverlay = { ...(styles as any).pickerOverlay, backgroundColor: 'rgba(0,0,0,0.6)' };
  if ((styles as any).pickerContent) (styles as any).pickerContent = { ...(styles as any).pickerContent, backgroundColor: colors.surface };
  if ((styles as any).pickerTitle) (styles as any).pickerTitle = { ...(styles as any).pickerTitle, color: colors.text };
  if ((styles as any).pickerSearch) (styles as any).pickerSearch = { ...(styles as any).pickerSearch, backgroundColor: colors.inputBackground };
  if ((styles as any).pickerSearchInput) (styles as any).pickerSearchInput = { ...(styles as any).pickerSearchInput, color: colors.text };
  if ((styles as any).pickerItem) (styles as any).pickerItem = { ...(styles as any).pickerItem, borderBottomColor: colors.border };
  if ((styles as any).pickerItemName) (styles as any).pickerItemName = { ...(styles as any).pickerItemName, color: colors.text };
  const [warehouses, setWarehouses] = useState<any[]>([]);
  const [selectedWarehouse, setSelectedWarehouse] = useState<any>(null);

  const [ratingLoading, setRatingLoading] = useState(false);
  const [userRating, setUserRating] = useState(0);
  const [tempRating, setTempRating] = useState(0);

  const [materials, setMaterials] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');
  const [cart, setCart] = useState<{ [id: string]: number }>({});
  const [orderLoading, setOrderLoading] = useState(false);
  const [ordered, setOrdered] = useState(false);
  const isOrderingRef = useRef(false);

  const [warehouseLimit, setWarehouseLimit] = useState(20);
  const [materialLimit, setMaterialLimit] = useState(20);

  const params = useLocalSearchParams<{ viewMode?: string }>();
  const [viewMode, setViewMode] = useState<'browse' | 'orders' | 'notifications'>('browse');
  const [orders, setOrders] = useState<any[]>([]);
  const [showCheckoutModal, setShowCheckoutModal] = useState(false);
  const [shippingAddress, setShippingAddress] = useState('');

  // Offers State Management
  const [allOffers, setAllOffers] = useState<any[]>([]);
  const [activeOfferIndex, setActiveOfferIndex] = useState(0);
  const [isCarouselPaused, setIsCarouselPaused] = useState(false);
  const [warehouseViewMode, setWarehouseViewMode] = useState<'materials' | 'offers'>('materials');
  const [offers, setOffers] = useState<any[]>([]);
  const [showOfferModal, setShowOfferModal] = useState(false);
  const [editingOffer, setEditingOffer] = useState<any>(null);
  const [selectedOfferForView, setSelectedOfferForView] = useState<any>(null);
  const [offerTitle, setOfferTitle] = useState('');
  const [offerDescription, setOfferDescription] = useState('');
  const [offerPrice, setOfferPrice] = useState('');
  const [offerCurrency, setOfferCurrency] = useState('USD');
  const [offerExpiration, setOfferExpiration] = useState('');
  const [offerMaxOrders, setOfferMaxOrders] = useState('');
  const [offerMaterials, setOfferMaterials] = useState<any[]>([]);
  const [showOfferDatePicker, setShowOfferDatePicker] = useState(false);

  const totalRetailPrice = useMemo(() => {
    return offerMaterials.reduce((sum, offerMat) => {
      const originalMat = materials.find(m => m.id === offerMat.materialId);
      const price = originalMat ? originalMat.price : 0;
      return sum + (price * offerMat.quantity);
    }, 0);
  }, [offerMaterials, materials]);

  // Reset pagination limit when context/view switches
  useEffect(() => {
    setWarehouseLimit(20);
    setMaterialLimit(20);
  }, [selectedWarehouse, viewMode]);
  
  // Real-time notifications state
  const [notifications, setNotifications] = useState<any[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notificationsLimit, setNotificationsLimit] = useState(10);

  // Sync viewMode if triggered externally from notification interaction
  useEffect(() => {
    if (params?.viewMode === 'orders') {
      setViewMode('orders');
    } else if (params?.viewMode === 'notifications') {
      setViewMode('notifications');
    }
  }, [params?.viewMode]);

  // Handle active user notifications collection stream
  useEffect(() => {
    if (!user || !user.uid) return;

    const q = query(
      collection(db, 'notifications'),
      where('userId', '==', user.uid),
      limit(notificationsLimit)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const notifsList = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })).sort((a: any, b: any) => (b.createdAt || 0) - (a.createdAt || 0));

      setNotifications(notifsList);
      
      const unread = notifsList.filter((n: any) => !n.isRead).length;
      setUnreadCount(unread);
    }, (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, 'notifications');
      } catch (err) {
        console.error('[MaterialsScreen] Handled notification fetch permissions error:', err);
      }
    });

    return unsubscribe;
  }, [user, notificationsLimit]);

  const handleNotificationPress = async (notif: any) => {
    try {
      if (!notif.isRead) {
        await updateDoc(doc(db, 'notifications', notif.id), { isRead: true });
      }
      if (profile?.role === 'doctor') {
        if (notif.type === 'new_special_offer' && notif.warehouseId) {
          const targetWh = warehouses.find(w => w.id === notif.warehouseId);
          if (targetWh) {
            setViewMode('browse');
            setSelectedWarehouse(targetWh);
            setWarehouseViewMode('offers');
          } else {
            setViewMode('orders');
            loadWarehouses(true);
          }
        } else {
          // Direct doctor to orders list
          setViewMode('orders');
          // Trigger automatic refresh of the orders/warehouses list to update state instantly
          loadWarehouses(true);
        }
      } else {
        // Warehouse redirects to main active list
        router.push('/');
      }
    } catch (err) {
      console.error('[MaterialsScreen] Failed to apply read state to notification:', err);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      const unreadNotifs = notifications.filter(n => !n.isRead);
      if (unreadNotifs.length === 0) return;

      // Update offline-safely using a batch write or individual writes. Individual updates are highly safe here.
      for (const n of unreadNotifs) {
        await updateDoc(doc(db, 'notifications', n.id), { isRead: true });
      }
    } catch (err) {
      console.error('[MaterialsScreen] Major failure during bulk read trigger:', err);
    }
  };

  useEffect(() => {
    if (profile?.address && !shippingAddress) {
      setShippingAddress(profile.address);
    }
  }, [profile?.address, showCheckoutModal]);

  const [orderUpdating, setOrderUpdating] = useState<string | null>(null);
  const { inventory: inventoryItems, addReceivedOrderItemsWithMapping } = useData();
  const [activeOrderForMerge, setActiveOrderForMerge] = useState<any | null>(null);
  const [mergeMappings, setMergeMappings] = useState<{ [key: number]: { type: 'new' | 'merge'; targetId?: string; conversionFactor?: number } }>({});
  const [activeItemIndexForPicker, setActiveItemIndexForPicker] = useState<number | null>(null);
  const [pickerSearchText, setPickerSearchText] = useState('');

  // Back Handler for Android
  useEffect(() => {
    const backAction = () => {
      if (!isFocused) return false;

      if (selectedWarehouse) {
        setSelectedWarehouse(null);
        return true;
      }
      if (showCheckoutModal) {
        setShowCheckoutModal(false);
        return true;
      }
      if (viewMode === 'notifications' || viewMode === 'orders') {
        setViewMode('browse');
        return true;
      }
      if (Platform.OS !== 'web') {
        const mainScreen = (profile?.role === 'admin' || profile?.role === 'super_admin') ? '/(tabs)/approvals' : '/(tabs)';
        router.replace(mainScreen);
        return true;
      }
      return false;
    };
    const backHandler = BackHandler.addEventListener('hardwareBackPress', backAction);
    return () => backHandler.remove();
  }, [selectedWarehouse, showCheckoutModal, viewMode, isFocused, profile?.role]);

  // Warehouse specific state
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingMaterial, setEditingMaterial] = useState<any>(null);

  const CURRENCIES = [
    { id: 'SYP', label: t('ليرة سورية'), code: t('ل.س') },
    { id: 'USD', label: t('دولار'), code: '$' }
  ];

  // Caching Constants
  const CACHE_KEY_WAREHOUSES = 'cache_warehouses';
  const CACHE_KEY_MATERIALS = (wid: string) => `cache_materials_${wid}`;
  const CACHE_DURATION = 24 * 60 * 60 * 1000; // 24 hours

  const loadWarehouses = useCallback(async (force = false) => {
    if (profile?.role === 'doctor') {
      try {
        const cachedStr = await AsyncStorage.getItem(CACHE_KEY_WAREHOUSES);
        if (cachedStr && !force && !refreshing) {
          const { data, timestamp, orders: cachedOrders } = JSON.parse(cachedStr);
          if (Date.now() - timestamp < CACHE_DURATION) {
            setWarehouses(data);
            setOrders(cachedOrders || []);
            setLoading(false);
            setRefreshing(false);
            return;
          }
        }

        const q = query(collection(db, 'users'), where('role', '==', 'warehouse'), where('isApproved', '==', true));
        const snapshot = await getDocs(q);
        const warehouseData = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
        setWarehouses(warehouseData);

        const oq = query(collection(db, 'orders'), where('doctorId', '==', profile.uid));
        const osnap = await getDocs(oq);
        const orderData = osnap.docs.map(d => ({ id: d.id, ...(d.data() as any) })).sort((a, b) => b.createdAt - a.createdAt);
        setOrders(orderData);

        await AsyncStorage.setItem(CACHE_KEY_WAREHOUSES, JSON.stringify({
          data: warehouseData,
          orders: orderData,
          timestamp: Date.now()
        }));
      } catch (e) {
        console.error('Cache error:', e);
      }
    }
    setLoading(false);
    setRefreshing(false);
  }, [profile, refreshing]);

  const loadWarehouseMaterials = useCallback(async (wid: string, force = false) => {
    setLoading(true);
    try {
      const key = CACHE_KEY_MATERIALS(wid);
      const cachedStr = await AsyncStorage.getItem(key);
      if (cachedStr && !force && !refreshing) {
        const { data, timestamp } = JSON.parse(cachedStr);
        if (Date.now() - timestamp < CACHE_DURATION) {
          setMaterials(data);
          setLoading(false);
          setRefreshing(false);
          return;
        }
      }

      const q = query(collection(db, 'materials'), where('warehouseId', '==', wid));
      const snapshot = await getDocs(q);
      const materialData = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
      setMaterials(materialData);

      await AsyncStorage.setItem(key, JSON.stringify({ data: materialData, timestamp: Date.now() }));
    } catch (e) {
      console.error('Cache error:', e);
    }
    setLoading(false);
    setRefreshing(false);
  }, [refreshing]);

  const loadWarehouseOffers = useCallback(async (wid: string) => {
    try {
      const q = query(collection(db, 'offers'), where('warehouseId', '==', wid));
      const snapshot = await getDocs(q);
      const offerData = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
      setOffers(offerData.sort((a: any, b: any) => (b.createdAt || 0) - (a.createdAt || 0)));
    } catch (e) {
      console.error('Failed to load warehouse offers:', e);
    }
  }, []);

  const loadAllOffers = useCallback(async () => {
    if (profile?.role !== 'doctor') return;
    try {
      const q = query(collection(db, 'offers'), where('status', '==', 'active'));
      const snapshot = await getDocs(q);
      const offerData = snapshot.docs.map(d => ({ id: d.id, ...(d.data() as any) }));
      setAllOffers(offerData.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)));
    } catch (e) {
      console.error('Failed to load all offers:', e);
    }
  }, [profile]);

  useEffect(() => {
    if (profile?.role !== 'doctor' || allOffers.length <= 1 || isCarouselPaused) return;
    const interval = setInterval(() => {
      setActiveOfferIndex(prev => (prev + 1) % allOffers.length);
    }, 5000);
    return () => clearInterval(interval);
  }, [allOffers, profile, isCarouselPaused]);

  useEffect(() => {
    if (!profile) return;
    if (profile.role === 'warehouse') {
      loadWarehouseMaterials(profile.uid);
      loadWarehouseOffers(profile.uid);
    } else {
      loadWarehouses();
      loadAllOffers();
    }
  }, [profile, loadWarehouseOffers, loadAllOffers]);

  const loadUserRating = useCallback(async (wid: string) => {
    if (profile?.role !== 'doctor') return;
    try {
      const ratingDoc = await getDoc(doc(db, 'ratings', `${profile.uid}_${wid}`));
      if (ratingDoc.exists()) {
        const r = ratingDoc.data().rating;
        setUserRating(r);
        setTempRating(r);
      } else {
        setUserRating(0);
        setTempRating(0);
      }
    } catch (e) {
      console.error(e);
    }
  }, [profile]);

  const handleRateWarehouse = async () => {
    if (!selectedWarehouse || !profile || profile.role !== 'doctor' || tempRating === 0) return;
    setRatingLoading(true);
    try {
      const ratingId = `${profile.uid}_${selectedWarehouse.id}`;
      const ratingRef = doc(db, 'ratings', ratingId);
      const warehouseRef = doc(db, 'users', selectedWarehouse.id);

      const oldRatingDoc = await getDoc(ratingRef);
      const oldRating = oldRatingDoc.exists() ? oldRatingDoc.data().rating : 0;

      await setDoc(ratingRef, {
        doctorId: profile.uid,
        doctorName: profile.fullName,
        warehouseId: selectedWarehouse.id,
        rating: tempRating,
        updatedAt: serverTimestamp()
      });

      // Update warehouse aggregate rating
      const wDoc = await getDoc(warehouseRef);
      const wData = wDoc.data() || {};
      let { ratingCount = 0, ratingSum = 0 } = wData;

      if (oldRating === 0) {
        ratingCount += 1;
        ratingSum += tempRating;
      } else {
        ratingSum = ratingSum - oldRating + tempRating;
      }

      const avgRating = ratingCount > 0 ? ratingSum / ratingCount : 0;

      await updateDoc(warehouseRef, {
        ratingCount,
        ratingSum,
        avgRating
      });

      setUserRating(tempRating);
      // Update selectedWarehouse local state
      setSelectedWarehouse({ ...selectedWarehouse, avgRating, ratingCount });

      // Update warehouses list
      setWarehouses(prev => prev.map(w => w.id === selectedWarehouse.id ? { ...w, avgRating, ratingCount } : w));

      Alert.alert(t('شكراً لك'), t('تم تسجيل تقييمك بنجاح'));
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, 'ratings');
    } finally {
      setRatingLoading(false);
    }
  };

  useEffect(() => {
    if (selectedWarehouse) {
      loadWarehouseMaterials(selectedWarehouse.id);
      loadWarehouseOffers(selectedWarehouse.id);
      loadUserRating(selectedWarehouse.id);
    }
  }, [selectedWarehouse, loadWarehouseMaterials, loadWarehouseOffers, loadUserRating]);

  const onRefresh = () => {
    setRefreshing(true);
    if (profile?.role === 'warehouse') {
      loadWarehouseMaterials(profile.uid, true);
      loadWarehouseOffers(profile.uid);
    } else if (selectedWarehouse) {
      loadWarehouseMaterials(selectedWarehouse.id, true);
      loadWarehouseOffers(selectedWarehouse.id);
    } else {
      loadWarehouses(true);
      loadAllOffers();
    }
  };

  const handleScroll = (event: any) => {
    const { layoutMeasurement, contentOffset, contentSize } = event.nativeEvent;
    const isCloseToBottom = layoutMeasurement.height + contentOffset.y >= contentSize.height - 150;
    if (isCloseToBottom) {
      if (viewMode === 'notifications' && notifications.length >= notificationsLimit) {
        setNotificationsLimit(prev => prev + 10);
      } else if (search.trim() === '') {
        if (viewMode === 'browse' && !selectedWarehouse && warehouseLimit < filteredWarehouses.length) {
          setWarehouseLimit(prev => prev + 20);
        } else if ((profile?.role === 'warehouse' || selectedWarehouse) && materialLimit < filteredMaterials.length) {
          setMaterialLimit(prev => prev + 20);
        }
      }
    }
  };

  const filteredMaterials = useMemo(() => {
    return materials.filter(m => (m.name || '').toLowerCase().includes(search.toLowerCase()));
  }, [materials, search]);

  const filteredWarehouses = useMemo(() => {
    return warehouses.filter(w => (w.fullName || '').toLowerCase().includes(search.toLowerCase()));
  }, [warehouses, search]);

  const displayedMaterials = useMemo(() => {
    if (search.trim() !== '') return filteredMaterials;
    return filteredMaterials.slice(0, materialLimit);
  }, [filteredMaterials, search, materialLimit]);

  const displayedWarehouses = useMemo(() => {
    if (search.trim() !== '') return filteredWarehouses;
    return filteredWarehouses.slice(0, warehouseLimit);
  }, [filteredWarehouses, search, warehouseLimit]);

  const filteredOrders = useMemo(() => {
    return orders.filter(o => (o.warehouseName || '').toLowerCase().includes(search.toLowerCase()));
  }, [orders, search]);

  const handleAddItem = async (itemData: { name: string; price: string; category: string; company: string; color: string; size: string; currency: string }) => {
    setLoading(true);
    try {
      if (editingMaterial) {
        await updateDoc(doc(db, 'materials', editingMaterial.id), {
          ...itemData,
          price: Number(itemData.price)
        });
      } else {
        await addDoc(collection(db, 'materials'), {
          ...itemData,
          price: Number(itemData.price),
          warehouseId: profile?.uid,
          warehouseName: profile?.fullName,
          createdAt: Date.now()
        });
      }
      setShowAddModal(false);
      setEditingMaterial(null);
      const targetWid = profile?.uid || '';
      if (targetWid) {
        const key = CACHE_KEY_MATERIALS(targetWid);
        await AsyncStorage.removeItem(key).catch(() => {});
      }
      loadWarehouseMaterials(targetWid, true);
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, 'materials');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteItem = (id: string) => {
    Alert.alert(t('حذف المادة'), t('هل أنت متأكد من حذف هذه المادة؟'), [
      { text: t('إلغاء'), style: 'cancel' },
      { text: t('حذف'), style: 'destructive', onPress: async () => {
        try {
          await deleteDoc(doc(db, 'materials', id));
          setMaterials(m => m.filter(item => item.id !== id));
        } catch (e) {
          handleFirestoreError(e, OperationType.DELETE, `materials/${id}`);
        }
      }}
    ]);
  };

  const handleToggleAvailability = async (id: string, currentAvailable: boolean) => {
    try {
      const nextAvailable = !currentAvailable;
      await updateDoc(doc(db, 'materials', id), {
        isAvailable: nextAvailable
      });
      setMaterials(prev => prev.map(m => m.id === id ? { ...m, isAvailable: nextAvailable } : m));
      const targetWid = profile?.role === 'warehouse' ? profile.uid : (selectedWarehouse?.id || '');
      if (targetWid) {
        const key = CACHE_KEY_MATERIALS(targetWid);
        await AsyncStorage.removeItem(key).catch(() => {});
      }
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, `materials/${id}`);
    }
  };

  const handleSaveOffer = async () => {
    if (!offerTitle.trim() || !offerPrice || offerMaterials.length === 0) {
      Alert.alert(t('خطأ'), language === 'ar' ? 'يرجى إدخال جميع الحقول وتحديد مادة واحدة على الأقل!' : 'Please fill all fields and select at least one material!');
      return;
    }

    setLoading(true);
    try {
      const offerData = {
        warehouseId: profile?.uid,
        warehouseName: profile?.fullName,
        title: offerTitle,
        description: offerDescription,
        price: parseFloat(offerPrice),
        currency: offerCurrency,
        expirationDate: offerExpiration || null,
        maxOrders: offerMaxOrders ? parseInt(offerMaxOrders) : null,
        materials: offerMaterials.map(om => {
          const mat = materials.find(m => m.id === om.materialId);
          return {
            ...om,
            originalPrice: mat ? mat.price : (om.originalPrice || 0)
          };
        }),
        ordersCount: editingOffer ? (editingOffer.ordersCount || 0) : 0,
        status: 'active',
        createdAt: editingOffer ? (editingOffer.createdAt || Date.now()) : Date.now(),
        updatedAt: Date.now()
      };

      if (editingOffer) {
        await updateDoc(doc(db, 'offers', editingOffer.id), offerData);
        setOffers(prev => prev.map(o => o.id === editingOffer.id ? { ...o, ...offerData } : o));
        Alert.alert(t('نجاح'), language === 'ar' ? 'تم تعديل العرض بنجاح' : 'Offer updated successfully');
      } else {
        const docRef = await addDoc(collection(db, 'offers'), offerData);
        setOffers(prev => [{ id: docRef.id, ...offerData }, ...prev]);
        
        // Notify all doctors about this new offer!
        try {
          const doctorsSnap = await getDocs(query(collection(db, 'users'), where('role', '==', 'doctor')));
          const whName = profile?.fullName || t('مستودع');
          for (const docObj of doctorsSnap.docs) {
            await sendNotification({
              recipientId: docObj.id,
              title: `🔥 عرض خاص جديد من مستودع ${whName}!`,
              body: `تصفح العرض الجديد: "${offerTitle}"`,
              titleEn: `🔥 New Special Offer from ${whName}!`,
              bodyEn: `Check out the new offer: "${offerTitle}"`,
              titleTr: `🔥 ${whName} Deposundan Yeni Özel Fırsat!`,
              bodyTr: `Yeni fırsatı inceleyin: "${offerTitle}"`,
              type: 'new_special_offer',
              orderId: docRef.id,
              whName: whName,
              reason: offerTitle,
              warehouseId: profile?.uid
            });
          }
        } catch (notifErr) {
          console.error('[Notification] Failed to send special offer notifications to doctors:', notifErr);
        }

        Alert.alert(t('نجاح'), language === 'ar' ? 'تم إضافة العرض بنجاح' : 'Offer added successfully');
      }

      setShowOfferModal(false);
      setEditingOffer(null);
      setOfferTitle('');
      setOfferDescription('');
      setOfferPrice('');
      setOfferCurrency('USD');
      setOfferExpiration('');
      setOfferMaxOrders('');
      setOfferMaterials([]);
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, 'offers');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteOffer = (id: string) => {
    Alert.alert(language === 'ar' ? 'حذف العرض' : 'Delete Offer', language === 'ar' ? 'هل أنت متأكد من حذف هذا العرض؟' : 'Are you sure you want to delete this offer?', [
      { text: t('إلغاء'), style: 'cancel' },
      { text: t('حذف'), style: 'destructive', onPress: async () => {
        try {
          await deleteDoc(doc(db, 'offers', id));
          setOffers(prev => prev.filter(o => o.id !== id));
        } catch (e) {
          handleFirestoreError(e, OperationType.DELETE, `offers/${id}`);
        }
      }}
    ]);
  };

  const handleOrderOffer = async (offer: any) => {
    if (isOrderingRef.current) return;

    if (offer.expirationDate) {
      const todayStr = new Date().toISOString().split('T')[0];
      if (todayStr > offer.expirationDate) {
        Alert.alert(t('فشل الطلب'), language === 'ar' ? 'هذا العرض منتهي الصلاحية!' : 'This offer has expired!');
        return;
      }
    }

    if (offer.maxOrders && (offer.ordersCount || 0) >= offer.maxOrders) {
      Alert.alert(t('فشل الطلب'), language === 'ar' ? 'لقد انتهت الكمية المتاحة من هذا العرض!' : 'The available quantity for this offer has run out!');
      return;
    }

    isOrderingRef.current = true;
    setOrderLoading(true);
    try {
      const requestId = `req_offer_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;

      const items = offer.materials.map((m: any) => ({
        id: m.materialId || m.id || Math.random().toString(),
        name: m.name,
        price: 0,
        currency: offer.currency || 'USD',
        quantity: m.quantity,
        company: m.company || '',
        category: m.category || '',
        size: m.size || '',
        color: m.color || ''
      }));

      items.unshift({
        id: `offer_${offer.id}`,
        name: `${language === 'ar' ? '📦 عرض:' : '📦 Offer:'} ${offer.title}`,
        price: offer.price,
        currency: offer.currency || 'USD',
        quantity: 1,
        company: '',
        category: language === 'ar' ? 'عرض خاص' : 'Special Offer',
        size: '',
        color: ''
      });

      const totals: { [cur: string]: number } = {};
      totals[offer.currency || 'USD'] = offer.price;

      const targetWarehouseId = offer.warehouseId || selectedWarehouse?.id || '';
      const targetWarehouseName = offer.warehouseName || selectedWarehouse?.fullName || '';
      const targetWh = warehouses.find(w => w.id === targetWarehouseId);
      const targetWarehousePhone = targetWh?.phone || selectedWarehouse?.phone || '';

      const orderRef = await addDoc(collection(db, 'orders'), {
        doctorId: profile?.uid,
        doctorName: profile?.fullName,
        doctorPhone: profile?.phone,
        doctorAddress: profile?.address || '',
        warehouseId: targetWarehouseId,
        warehouseName: targetWarehouseName,
        warehousePhone: targetWarehousePhone,
        items,
        total: offer.currency === 'SYP' ? offer.price : 0,
        totals,
        isOffer: true,
        offerId: offer.id,
        offerTitle: offer.title,
        requestId, // Added for Idempotency/Duplicate Prevention
        status: 'pending',
        createdAt: Date.now(),
        updatedAt: Date.now()
      });

      const nextCount = (offer.ordersCount || 0) + 1;
      let nextStatus = offer.status || 'active';
      if (offer.maxOrders && nextCount >= offer.maxOrders) {
        nextStatus = 'depleted';
      }
      await updateDoc(doc(db, 'offers', offer.id), {
        ordersCount: nextCount,
        status: nextStatus
      });

      setOffers(prev => prev.map(o => o.id === offer.id ? { ...o, ordersCount: nextCount, status: nextStatus } : o));

      try {
        await sendNotification({
          recipientId: targetWarehouseId,
          title: `📦 طلب عرض جديد: ${offer.title}`,
          body: `طلب الطبيب د. ${profile?.fullName || ''} عرضاً خاصاً بقيمة ${offer.price} ${offer.currency === 'USD' ? '$' : 'ل.س'}.`,
          titleEn: `📦 New Offer Ordered: ${offer.title}`,
          bodyEn: `Dr. ${profile?.fullName || ''} ordered a special offer valued at ${offer.price} ${offer.currency || 'USD'}.`,
          type: 'order_created',
          orderId: orderRef.id,
          docName: profile?.fullName || ''
        });
      } catch (notifErr) {
        console.error('[Notification] Failed to deliver order offer notification:', notifErr);
      }

      setOrdered(true);
      setSelectedOfferForView(null);
      setTimeout(() => setOrdered(false), 5000);
      Alert.alert(language === 'ar' ? 'نجاح' : 'Success', language === 'ar' ? 'تم تقديم طلب العرض بنجاح!' : 'Offer ordered successfully!');
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, 'orders');
    } finally {
      setOrderLoading(false);
      isOrderingRef.current = false;
    }
  };

  const handleOrder = async () => {
    if (isOrderingRef.current) return;

    if (Object.keys(cart).length === 0 || !selectedWarehouse || !shippingAddress) {
      if (!shippingAddress) Alert.alert(t('خطأ'), t('يرجى إدخال عنوان التسليم'));
      return;
    }

    // Security Verification: Root / Jailbreak Check
    const isRooted = await checkIsDeviceRooted();
    if (isRooted) {
      const title = language === 'ar' ? 'تحذير أمني' : (language === 'tr' ? 'Güvenlik Uyarısı' : 'Security Warning');
      const msg = language === 'ar' 
        ? 'تم اكتشاف كسر حماية النظام (Root/Jailbreak) على هذا الجهاز. لضمان أمان المعاملات المالية وحماية بياناتك، يرجى استخدام جهاز مؤمن للقيام بالطلبيات.' 
        : (language === 'tr' 
          ? 'Cihazda Root/Jailbreak (sistem kırma) tespit edildi. Finansal sipariş güvenliğini sağlamak için lütfen güvenli bir cihaz kullanın.' 
          : 'Root/Jailbreak modification has been detected on this device. Please use a secure official operating system to complete purchases.');
      Alert.alert(title, msg);
      return;
    }

    isOrderingRef.current = true;
    setOrderLoading(true);
    try {
      const requestId = `req_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;

      const items = Object.entries(cart)
        .filter(([id]) => {
          const mat = materials.find(m => m.id === id);
          return mat && mat.isAvailable !== false;
        })
        .map(([id, qty]) => {
          const mat = materials.find(m => m.id === id);
          return {
            materialId: id,
            name: mat?.name,
            price: mat?.price,
            currency: mat?.currency || 'SYP',
            quantity: qty,
            company: mat?.company || '',
            category: mat?.category || '',
            size: mat?.size || '',
            color: mat?.color || ''
          };
        });

      // Group totals by currency
      const totals: { [cur: string]: number } = {};
      items.forEach(it => {
        const cur = it.currency;
        totals[cur] = (totals[cur] || 0) + (it.price * it.quantity);
      });

      const orderRef = await addDoc(collection(db, 'orders'), {
        doctorId: profile?.uid,
        doctorName: profile?.fullName,
        doctorPhone: profile?.phone,
        doctorAddress: shippingAddress,
        warehouseId: selectedWarehouse.id,
        warehouseName: selectedWarehouse.fullName,
        warehousePhone: selectedWarehouse.phone || '',
        items,
        total: totals['SYP'] || 0, // Legacy support
        totals,
        requestId, // Added for Idempotency/Duplicate Prevention
        status: 'pending',
        createdAt: Date.now(),
        updatedAt: Date.now()
      });

      // Trigger automatic persistent & push notification to selected warehouse
      try {
        await sendNotification({
          recipientId: selectedWarehouse.id,
          title: `🆕 طلبية جديدة من د. ${profile?.fullName || ''}`,
          body: `وصلتك طلبية جديدة لتوريد مواد طبية من قبل الطبيب.`,
          titleEn: `🆕 New Order from Dr. ${profile?.fullName || ''}`,
          bodyEn: `You have received a new medical supplies supply order from the doctor.`,
          titleTr: `🆕 Dr. ${profile?.fullName || ''} Tarafından Yeni Sipariş`,
          bodyTr: `Doktor tarafından yeni bir tıbbi malzeme tedarik siparişi aldınız.`,
          type: 'order_created',
          orderId: orderRef.id,
          docName: profile?.fullName || ''
        });
      } catch (notifErr) {
        console.error('[Notification] Failed to deliver order launch notification:', notifErr);
      }

      setOrdered(true);
      setCart({});
      setShowCheckoutModal(false);
      setShippingAddress(profile?.address || '');
      loadWarehouses(true); // Force refresh orders list after send
      setTimeout(() => setOrdered(false), 5000);
      setSelectedWarehouse(null);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'orders');
    } finally {
      setOrderLoading(false);
      isOrderingRef.current = false;
    }
  };

  const handleMarkReceived = async (orderId: string) => {
    const order = orders.find(o => o.id === orderId);
    if (!order) return;
    
    Alert.alert(
      language === 'ar' ? 'تأكيد الاستلام' : 'Confirm Receipt',
      language === 'ar' ? 'هل أنت متأكد من استلام هذه الطلبية؟' : 'Are you sure you have received this order?',
      [
        { text: language === 'ar' ? 'إلغاء' : 'Cancel', style: 'cancel' },
        {
          text: language === 'ar' ? 'تأكيد' : 'Confirm',
          onPress: async () => {
            setOrderUpdating(orderId);
            try {
              await updateDoc(doc(db, 'orders', orderId), {
                status: 'delivered',
                updatedAt: Date.now()
              });
              setOrders(prev => prev.map(o => o.id === orderId ? { ...o, status: 'delivered' } : o));
              Alert.alert(t('success'), language === 'ar' ? 'تم استلام الطلبية بنجاح!' : 'Order received successfully!');
              
              // Trigger status notification
              try {
                await triggerOrderStatusNotification(orderId, 'delivered');
              } catch (notifErr) {
                console.error('[Notification] Failed to send delivery notification:', notifErr);
              }
            } catch (e) {
              handleFirestoreError(e, OperationType.WRITE, `orders/${orderId}`);
            } finally {
              setOrderUpdating(null);
            }
          }
        }
      ]
    );
  };

  const confirmReceiveAndMerge = () => {};

  const cartTotalDisplay = useMemo(() => {
    const totals: { [cur: string]: number } = {};
    Object.entries(cart).forEach(([id, qty]) => {
      const mat = materials.find(m => m.id === id);
      if (mat && mat.isAvailable !== false) {
        const cur = mat.currency || 'SYP';
        totals[cur] = (totals[cur] || 0) + (mat.price * qty);
      }
    });

    return Object.entries(totals).map(([cur, val]) => {
      const code = CURRENCIES.find(c => c.id === cur)?.code || 'ل.س';
      return `${val.toLocaleString()} ${code}`;
    }).join(' + ');
  }, [cart, materials, CURRENCIES]);

  const cartCount = useMemo(() => {
    return Object.keys(cart).reduce((sum, id) => {
      const mat = materials.find(m => m.id === id);
      if (mat && mat.isAvailable !== false) {
        return sum + cart[id];
      }
      return sum;
    }, 0);
  }, [cart, materials]);

  if (loading && !refreshing) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} backgroundColor={colors.background} />
      <SafeAreaView style={styles.appBar}>
        <View style={[styles.header, { flexDirection: isRTL ? 'row' : 'row-reverse' }]}>
          <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', alignItems: 'center', gap: 10 }}>
            {/* Back Button */}
            {(selectedWarehouse || viewMode === 'notifications' || viewMode === 'orders') ? (
              <TouchableOpacity 
                onPress={() => {
                  if (selectedWarehouse) {
                    setSelectedWarehouse(null);
                  } else {
                    setViewMode('browse');
                  }
                }} 
                style={styles.backButton}
              >
                {isRTL ? <ChevronRight size={24} color={colors.primary} /> : <ChevronLeft size={24} color={colors.primary} />}
              </TouchableOpacity>
            ) : null}

            {/* Notifications Bell Button */}
            {profile?.role === 'doctor' && viewMode !== 'notifications' ? (
              <TouchableOpacity 
                onPress={() => setViewMode('notifications')} 
                style={[styles.refreshButton, { position: 'relative' }]}
              >
                <Bell size={20} color="#4F46E5" />
                {unreadCount > 0 && (
                  <View style={{
                    position: 'absolute',
                    top: -2,
                    right: -2,
                    backgroundColor: '#EF4444',
                    borderRadius: 10,
                    minWidth: 16,
                    height: 16,
                    alignItems: 'center',
                    justifyContent: 'center',
                    paddingHorizontal: 4,
                    borderWidth: 1,
                    borderColor: 'white'
                  }}>
                    <Text style={{ color: 'white', fontSize: 8, fontWeight: 'bold' }}>{unreadCount}</Text>
                  </View>
                )}
              </TouchableOpacity>
            ) : null}

            {/* Back Button Placeholder for general UI if none is shown */}
            {!(selectedWarehouse || viewMode === 'notifications' || viewMode === 'orders') && profile?.role !== 'doctor' ? (
              <View style={styles.backButton} />
            ) : null}
          </View>
          <View style={[styles.headerTitleContainer, { alignItems: isRTL ? 'flex-end' : 'flex-start' }]}>
            <Text style={styles.headerTitle}>
              {viewMode === 'notifications' ? t('الاشعارات') : (profile?.role === 'warehouse' ? t('manageMaterials') : selectedWarehouse ? selectedWarehouse.fullName : t('المشتريات'))}
            </Text>
            <Text style={styles.headerSubtitle}>
              {profile?.role === 'warehouse' ? t('inventoryControl') : (viewMode === 'notifications' ? t('تنبيهات الطلبات') : t('ordersAndSupply'))}
            </Text>
          </View>
        </View>
      </SafeAreaView>

      <ScrollView
        style={styles.flex1}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#4F46E5']} />}
        onScroll={handleScroll}
        scrollEventThrottle={400}
      >
        <View style={styles.content}>
          {/* View Mode Toggle for Doctor */}
          {profile?.role === 'doctor' && !selectedWarehouse && viewMode !== 'notifications' && (
             <View style={[styles.tabContainer, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
                <TouchableOpacity
                   onPress={() => setViewMode('browse')}
                   style={[styles.tab, viewMode === 'browse' && styles.activeTab]}
                >
                   <Text style={[styles.tabText, viewMode === 'browse' && styles.activeTabText]}>{t('المستودعات')}</Text>
                </TouchableOpacity>
                <TouchableOpacity
                   onPress={() => setViewMode('orders')}
                   style={[styles.tab, viewMode === 'orders' && styles.activeTab]}
                >
                   <Text style={[styles.tabText, viewMode === 'orders' && styles.activeTabText]}>{t('طلباتي')}</Text>
                </TouchableOpacity>
             </View>
          )}

          {viewMode !== 'notifications' && (
            <Input
              placeholder={viewMode === 'orders' ? t("البحث في الطلبات...") : (profile?.role === 'warehouse' || selectedWarehouse ? t("البحث عن المواد...") : t("البحث عن مستودع..."))}
              icon={Search}
              value={search}
              onChangeText={setSearch}
              style={[styles.searchInput, { textAlign: isRTL ? 'right' : 'left' }]}
              textAlign={isRTL ? 'right' : 'left'}
            />
          )}

          {selectedWarehouse && (
             <Card style={styles.warehouseDetailsCard}>
                <View style={[styles.warehouseHeader, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
                  <View style={[styles.headerTitleContainer, { alignItems: isRTL ? 'flex-end' : 'flex-start' }]}>
                    <Text style={styles.warehouseName}>{selectedWarehouse.fullName}</Text>
                    <View style={[styles.ratingRowMini, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
                       <Star size={12} color="#F59E0B" fill="#F59E0B" />
                       <Text style={styles.ratingTextMini}>
                         {selectedWarehouse.avgRating ? selectedWarehouse.avgRating.toFixed(1) : '0.0'} ({selectedWarehouse.ratingCount || 0})
                       </Text>
                    </View>
                  </View>
                </View>

                <View style={styles.ratingSection}>
                   <Text style={styles.ratingLabel}>{t('قيم هذا المستودع:')}</Text>
                   <View style={[styles.starsContainer, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
                      {[1, 2, 3, 4, 5].map(star => (
                        <TouchableOpacity
                          key={star}
                          onPress={() => setTempRating(star)}
                          disabled={ratingLoading}
                          style={styles.starBtn}
                        >
                          <Star
                            size={28}
                            color={star <= tempRating ? "#F59E0B" : "#CBD5E1"}
                            fill={star <= tempRating ? "#F59E0B" : "transparent"}
                          />
                        </TouchableOpacity>
                      ))}
                   </View>

                   {tempRating > 0 && tempRating !== userRating && (
                      <View style={[styles.ratingActions, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
                         <TouchableOpacity
                           style={[styles.ratingActionBtn, styles.ratingCancelBtn]}
                           onPress={() => setTempRating(userRating)}
                           disabled={ratingLoading}
                         >
                            <Text style={styles.ratingCancelText}>{t('إلغاء')}</Text>
                         </TouchableOpacity>
                         <TouchableOpacity
                           style={[styles.ratingActionBtn, styles.ratingSubmitBtn]}
                           onPress={handleRateWarehouse}
                           disabled={ratingLoading}
                         >
                            {ratingLoading ? (
                               <ActivityIndicator size="small" color="white" />
                            ) : (
                               <View style={[styles.row, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
                                  <Text style={styles.ratingSubmitText}>{t('إرسال')}</Text>
                                  <CheckCircle2 size={16} color="white" style={isRTL ? { marginRight: 8 } : { marginLeft: 8 }} />
                                </View>
                            )}
                         </TouchableOpacity>
                      </View>
                   )}
                </View>

                <View style={[styles.warehouseDetailsInfo, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
                   <View style={[styles.detailItem, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
                      <Phone size={14} color="#4F46E5" />
                      <Text style={styles.detailText}>{selectedWarehouse.phone}</Text>
                   </View>
                   <View style={[styles.detailItem, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
                      <MapPinIcon size={14} color="#4F46E5" />
                      <Text style={styles.detailText}>{selectedWarehouse.address || t('غير محدد')}</Text>
                   </View>
                </View>
                <Text style={[styles.warehouseAbout, { textAlign: isRTL ? 'right' : 'left' }]}>{t('المواد المتاحة في المستودع:')}</Text>
             </Card>
          )}

          {ordered && (
            <Card style={[styles.orderSuccessCard, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
               <View style={styles.orderSuccessIconContainer}>
                  <ShoppingBag size={20} color="white" />
               </View>
               <Text style={[styles.orderSuccessText, { textAlign: isRTL ? 'right' : 'left' }]}>{t('تم إرسال طلبك بنجاح!')}</Text>
            </Card>
          )}

          {/* List Layout */}
          {viewMode === 'notifications' ? (
             <View style={{ width: '100%' }}>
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
                   <View style={[styles.emptyContainer, { paddingVertical: 64 }]}>
                      <Bell size={48} color="#CBD5E1" style={{ marginBottom: 16 }} />
                      <Text style={styles.emptyText}>{t('لا يوجد اشعارات بعد')}</Text>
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
                               justifyContent: 'center'
                            }}>
                               <Bell size={18} color={isUnread ? 'white' : '#64748B'} />
                            </View>
                            
                            <View style={{ flex: 1, alignItems: isRTL ? 'flex-end' : 'flex-start' }}>
                               <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', alignItems: 'center', justifyContent: 'space-between', width: '100%', gap: 8 }}>
                                  <Text style={{ fontWeight: '800', color: '#0F172A', fontSize: 14, flex: 1, textAlign: isRTL ? 'right' : 'left' }}>{localized.title}</Text>
                                  <Text style={{ fontSize: 10, color: '#94A3B8', fontWeight: 'bold' }}>{dateStr}</Text>
                               </View>
                               <Text style={{ color: '#475569', fontSize: 13, marginTop: 4, textAlign: isRTL ? 'right' : 'left' }}>{localized.body}</Text>
                            </View>
                         </TouchableOpacity>
                      );
                   })
                )}
             </View>
          ) : viewMode === 'orders' && profile?.role === 'doctor' && !selectedWarehouse ? (
             <View style={styles.ordersList}>
                {filteredOrders.map(o => (
                  <OrderCard
                    key={o.id}
                    order={o}
                    onReceived={() => handleMarkReceived(o.id)}
                    isUpdating={orderUpdating === o.id}
                  />
                ))}
             </View>
          ) : (profile?.role === 'warehouse' || selectedWarehouse) ? (
             <View style={styles.materialsList}>
                {/* Doctor Selected Warehouse Offers Section */}
                {profile?.role === 'doctor' && selectedWarehouse && offers.length > 0 && (
                  <View style={{ marginBottom: 24, width: '100%' }}>
                    <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', alignItems: 'center', gap: 6, marginBottom: 12 }}>
                      <Tag size={18} color="#4F46E5" />
                      <Text style={{ fontSize: 15, fontWeight: '800', color: '#0F172A' }}>
                        {language === 'ar' ? 'العروض الحالية المتاحة' : 'Available Special Offers'}
                      </Text>
                    </View>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingBottom: 6 }}>
                      {offers.map(offer => {
                        const isExpired = offer.expirationDate && new Date().toISOString().split('T')[0] > offer.expirationDate;
                        const isDepleted = offer.maxOrders && (offer.ordersCount || 0) >= offer.maxOrders;
                        const isActive = !isExpired && !isDepleted;

                        return (
                          <TouchableOpacity 
                            key={offer.id}
                            onPress={() => setSelectedOfferForView(offer)}
                            style={{
                              width: 220,
                              padding: 14,
                              borderRadius: 16,
                              backgroundColor: colors.surface,
                              borderWidth: 1.5,
                              borderColor: isActive ? colors.border : colors.inputBackground,
                              shadowColor: colors.shadow,
                              shadowOffset: { width: 0, height: 2 },
                              shadowOpacity: isActive ? 0.04 : 0,
                              shadowRadius: 6,
                              elevation: isActive ? 1 : 0
                            }}
                          >
                            <View style={{ backgroundColor: isActive ? '#EEF2FF' : '#F1F5F9', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, alignSelf: isRTL ? 'flex-end' : 'flex-start', marginBottom: 8 }}>
                              <Text style={{ fontSize: 10, color: isActive ? '#4F46E5' : '#64748B', fontWeight: 'bold' }}>
                                {isActive ? (language === 'ar' ? 'عرض خاص' : 'Special Offer') : (language === 'ar' ? 'غير نشط' : 'Inactive')}
                              </Text>
                            </View>
                            <Text numberOfLines={1} style={{ fontSize: 14, fontWeight: '800', color: '#1E293B', textAlign: isRTL ? 'right' : 'left' }}>{offer.title}</Text>
                            <Text numberOfLines={2} style={{ fontSize: 11, color: '#64748B', marginTop: 4, height: 32, textAlign: isRTL ? 'right' : 'left' }}>{offer.description}</Text>
                            
                            <View style={{ borderTopWidth: 1, borderTopColor: '#F1F5F9', marginTop: 10, paddingTop: 10, flexDirection: isRTL ? 'row-reverse' : 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                              <Text style={{ fontSize: 14, fontWeight: '800', color: '#4F46E5' }}>
                                {offer.price.toLocaleString()} {offer.currency === 'USD' ? '$' : (offer.currency === 'TRY' ? 'TL' : t('ل.س'))}
                              </Text>
                              <Text style={{ fontSize: 10, color: '#94A3B8', fontWeight: 'bold' }}>
                                {offer.maxOrders ? (language === 'ar' ? `متبقي: ${offer.maxOrders - (offer.ordersCount || 0)}` : `Left: ${offer.maxOrders - (offer.ordersCount || 0)}`) : (language === 'ar' ? 'مفتوح' : 'Unlimited')}
                              </Text>
                            </View>
                          </TouchableOpacity>
                        );
                      })}
                    </ScrollView>
                  </View>
                )}

                {/* Warehouse View Toggle Section */}
                {profile?.role === 'warehouse' && (
                  <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', backgroundColor: '#F1F5F9', borderRadius: 12, padding: 4, marginBottom: 20 }}>
                    <TouchableOpacity 
                      onPress={() => setWarehouseViewMode('materials')} 
                      style={{ flex: 1, paddingVertical: 10, borderRadius: 8, backgroundColor: warehouseViewMode === 'materials' ? 'white' : 'transparent', alignItems: 'center', shadowColor: '#000', shadowOpacity: warehouseViewMode === 'materials' ? 0.05 : 0, shadowRadius: 2, elevation: warehouseViewMode === 'materials' ? 1 : 0 }}
                    >
                      <Text style={{ fontSize: 13, fontWeight: 'bold', color: warehouseViewMode === 'materials' ? '#4F46E5' : '#64748B' }}>{t('manageMaterials')}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity 
                      onPress={() => setWarehouseViewMode('offers')} 
                      style={{ flex: 1, paddingVertical: 10, borderRadius: 8, backgroundColor: warehouseViewMode === 'offers' ? 'white' : 'transparent', alignItems: 'center', shadowColor: '#000', shadowOpacity: warehouseViewMode === 'offers' ? 0.05 : 0, shadowRadius: 2, elevation: warehouseViewMode === 'offers' ? 1 : 0 }}
                    >
                      <Text style={{ fontSize: 13, fontWeight: 'bold', color: warehouseViewMode === 'offers' ? '#4F46E5' : '#64748B' }}>{language === 'ar' ? 'العروض الخاصة' : 'Special Offers'}</Text>
                    </TouchableOpacity>
                  </View>
                )}

                {/* Conditional materials / offers display */}
                {profile?.role === 'warehouse' && warehouseViewMode === 'offers' ? (
                  <View style={{ width: '100%' }}>
                    {offers.length === 0 ? (
                      <View style={[styles.emptyContainer, { paddingVertical: 64 }]}>
                        <Tag size={48} color="#CBD5E1" style={{ marginBottom: 16 }} />
                        <Text style={styles.emptyText}>{language === 'ar' ? 'لم تقم بإنشاء أي عروض بعد' : 'You have not created any offers yet'}</Text>
                      </View>
                    ) : (
                      offers.map(offer => {
                        const isExpired = offer.expirationDate && new Date().toISOString().split('T')[0] > offer.expirationDate;
                        const isDepleted = offer.maxOrders && (offer.ordersCount || 0) >= offer.maxOrders;
                        const isActive = !isExpired && !isDepleted;

                        return (
                          <Card key={offer.id} style={{ padding: 16, marginBottom: 16, borderWidth: 1, borderColor: '#F1F5F9' }}>
                            <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                              <View style={{ flex: 1, alignItems: isRTL ? 'flex-end' : 'flex-start' }}>
                                <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                                  <Text style={{ fontSize: 15, fontWeight: '800', color: '#1E293B' }}>{offer.title}</Text>
                                  <View style={{ backgroundColor: isActive ? '#ECFDF5' : '#FEF2F2', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 }}>
                                    <Text style={{ fontSize: 10, color: isActive ? '#059669' : '#DC2626', fontWeight: 'bold' }}>
                                      {isActive ? (language === 'ar' ? 'نشط' : 'Active') : (isExpired ? (language === 'ar' ? 'منتهي الصلاحية' : 'Expired') : (language === 'ar' ? 'مكتمل الطلبات' : 'Depleted'))}
                                    </Text>
                                  </View>
                                </View>
                                <Text style={{ fontSize: 13, color: '#64748B', marginTop: 4, textAlign: isRTL ? 'right' : 'left' }}>{offer.description}</Text>
                              </View>

                              <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', gap: 6 }}>
                                <TouchableOpacity 
                                  onPress={() => {
                                    setEditingOffer(offer);
                                    setOfferTitle(offer.title);
                                    setOfferDescription(offer.description);
                                    setOfferPrice(offer.price.toString());
                                    setOfferCurrency(offer.currency);
                                    setOfferExpiration(offer.expirationDate || '');
                                    setOfferMaxOrders(offer.maxOrders ? offer.maxOrders.toString() : '');
                                    setOfferMaterials(offer.materials || []);
                                    setShowOfferModal(true);
                                  }}
                                  style={{ width: 34, height: 34, borderRadius: 8, backgroundColor: '#EFF6FF', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#BFDBFE' }}
                                >
                                  <Edit2 size={14} color="#2563EB" />
                                </TouchableOpacity>
                                <TouchableOpacity 
                                  onPress={() => handleDeleteOffer(offer.id)}
                                  style={{ width: 34, height: 34, borderRadius: 8, backgroundColor: '#FFF1F2', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#FCA5A5' }}
                                >
                                  <Trash2 size={14} color="#EF4444" />
                                </TouchableOpacity>
                              </View>
                            </View>

                            <View style={{ marginTop: 12, borderTopWidth: 1, borderTopColor: '#F1F5F9', paddingTop: 12 }}>
                              <Text style={{ fontSize: 12, fontWeight: '700', color: '#475569', marginBottom: 6, textAlign: isRTL ? 'right' : 'left' }}>
                                {language === 'ar' ? 'المواد المشمولة بالعرض:' : 'Materials included in offer:'}
                              </Text>
                              {offer.materials?.map((m: any, idx: number) => (
                                <View key={idx} style={{ flexDirection: isRTL ? 'row-reverse' : 'row', justifyContent: 'space-between', paddingVertical: 2 }}>
                                  <Text style={{ fontSize: 12, color: '#64748B' }}>• {m.name}</Text>
                                  <Text style={{ fontSize: 12, fontWeight: 'bold', color: '#1E293B' }}>x{m.quantity}</Text>
                                </View>
                              ))}
                            </View>

                            <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 12, borderTopWidth: 1, borderTopColor: '#F1F5F9', paddingTop: 12 }}>
                              <Text style={{ fontSize: 15, fontWeight: '900', color: '#4F46E5' }}>
                                {offer.price.toLocaleString()} {offer.currency === 'USD' ? '$' : (offer.currency === 'TRY' ? 'TL' : t('ل.س'))}
                              </Text>

                              <View style={{ alignItems: isRTL ? 'flex-start' : 'flex-end' }}>
                                {offer.expirationDate && (
                                  <Text style={{ fontSize: 11, color: '#64748B', fontWeight: '500' }}>
                                    {language === 'ar' ? `تاريخ الانتهاء: ${offer.expirationDate}` : `Expires: ${offer.expirationDate}`}
                                  </Text>
                                )}
                                <Text style={{ fontSize: 11, color: '#64748B', fontWeight: '500', marginTop: 2 }}>
                                  {language === 'ar' ? `عدد المبيعات: ${offer.ordersCount || 0}` : `Orders placed: ${offer.ordersCount || 0}`}
                                  {offer.maxOrders ? ` / ${offer.maxOrders}` : ''}
                                </Text>
                              </View>
                            </View>
                          </Card>
                        );
                      })
                    )}

                    <Button 
                      title={language === 'ar' ? "إضافة عرض جديد" : "Add New Offer"} 
                      icon={PlusCircle} 
                      onPress={() => {
                        setEditingOffer(null);
                        setOfferTitle('');
                        setOfferDescription('');
                        setOfferPrice('');
                        setOfferCurrency('USD');
                        setOfferExpiration('');
                        setOfferMaxOrders('');
                        setOfferMaterials([]);
                        setShowOfferModal(true);
                      }} 
                      style={{ marginTop: 24 }} 
                    />
                  </View>
                ) : (
                  <>
                    {displayedMaterials.map(m => (
                      <MaterialRow
                        key={m.id}
                        material={m}
                        isOwner={profile?.role === 'warehouse'}
                        onRemove={() => handleDeleteItem(m.id)}
                        onEdit={() => {
                           setEditingMaterial(m);
                           setShowAddModal(true);
                        }}
                        onToggleAvailability={handleToggleAvailability}
                        quantity={cart[m.id]}
                        onAdd={() => setCart({ ...cart, [m.id]: (cart[m.id] || 0) + 1 })}
                        onSub={() => {
                            const next = { ...cart };
                            if (next[m.id] > 1) next[m.id]--;
                            else delete next[m.id];
                            setCart(next);
                        }}
                      />
                    ))}
                    {search.trim() === '' && materialLimit < filteredMaterials.length && (
                       <TouchableOpacity 
                         onPress={() => setMaterialLimit(prev => prev + 20)}
                         style={{ padding: 16, alignItems: 'center', backgroundColor: '#F8FAFC', borderRadius: 12, marginTop: 12, borderWidth: 1, borderColor: '#FAFAFA' }}
                       >
                         <Text style={{ fontSize: 13, fontWeight: 'bold', color: '#4F46E5' }}>{t('عرض المزيد...')}</Text>
                       </TouchableOpacity>
                    )}
                    {profile?.role === 'warehouse' && (
                      <Button 
                        title={t("إضافة مادة جديدة")} 
                        icon={PlusCircle} 
                        onPress={() => {
                           setEditingMaterial(null);
                           setShowAddModal(true);
                        }} 
                        style={{ marginTop: 24 }} 
                      />
                    )}
                  </>
                )}
             </View>
          ) : (
            <View style={styles.warehousesList}>
               {profile?.role === 'doctor' && allOffers.length > 0 && (
                 <View style={{ marginBottom: 20 }}>
                   <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', alignItems: 'center', gap: 6, marginBottom: 10, paddingHorizontal: 4 }}>
                     <Sparkles size={18} color="#E11D48" />
                     <Text style={{ fontSize: 15, fontWeight: '900', color: '#1E293B' }}>
                       {language === 'ar' ? 'العروض الحصرية للمستودعات' : 'Exclusive Warehouse Offers'}
                     </Text>
                   </View>

                   {(() => {
                     const offer = allOffers[activeOfferIndex];
                     if (!offer) return null;
                     const wh = warehouses.find(w => w.id === offer.warehouseId);
                     const rating = wh?.avgRating || 0;
                     const count = wh?.ratingCount || 0;

                     const isExpired = offer.expirationDate && new Date().toISOString().split('T')[0] > offer.expirationDate;
                     const isDepleted = offer.maxOrders && (offer.ordersCount || 0) >= offer.maxOrders;
                     const isActive = !isExpired && !isDepleted;

                     const originalTotal = offer.materials?.reduce((sum: number, m: any) => sum + ((m.originalPrice || m.price || 0) * m.quantity), 0) || 0;

                     return (
                       <TouchableOpacity 
                         activeOpacity={0.9}
                         onPress={() => setSelectedOfferForView(offer)}
                         onPressIn={() => setIsCarouselPaused(true)}
                         onPressOut={() => setIsCarouselPaused(false)}
                         style={{
                           backgroundColor: '#FFF1F2',
                           borderRadius: 20,
                           borderWidth: 1.5,
                           borderColor: '#FECDD3',
                           padding: 16,
                           shadowColor: '#E11D48',
                           shadowOffset: { width: 0, height: 4 },
                           shadowOpacity: 0.1,
                           shadowRadius: 12,
                           elevation: 3,
                           position: 'relative',
                           overflow: 'hidden'
                         }}
                       >
                         {/* Decorative Glow element */}
                         <View style={{ position: 'absolute', top: -30, right: -30, width: 90, height: 90, borderRadius: 45, backgroundColor: '#FFE4E6', opacity: 0.6 }} />

                         {/* Top Row: Tag & Warehouse with Rating */}
                         <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                           <View style={{ backgroundColor: '#E11D48', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 }}>
                             <Text style={{ fontSize: 10, color: 'white', fontWeight: 'bold' }}>
                               {language === 'ar' ? 'عرض خاص مميز' : 'Featured Offer'}
                             </Text>
                           </View>

                           <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', alignItems: 'center', gap: 6 }}>
                             <Text style={{ fontSize: 13, fontWeight: '800', color: '#1E293B' }}>{offer.warehouseName || wh?.fullName}</Text>
                             <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', alignItems: 'center', backgroundColor: '#FEF3C7', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6, borderWidth: 0.5, borderColor: '#FDE68A' }}>
                               <Star size={10} color="#D97706" fill="#D97706" />
                               <Text style={{ fontSize: 10, fontWeight: '800', color: '#D97706', marginLeft: 2 }}>
                                 {rating ? rating.toFixed(1) : '0.0'}
                               </Text>
                             </View>
                           </View>
                         </View>

                         {/* Offer Content */}
                         <Text style={{ fontSize: 16, fontWeight: '900', color: '#0F172A', textAlign: isRTL ? 'right' : 'left', marginBottom: 4 }}>{offer.title}</Text>
                         <Text numberOfLines={2} style={{ fontSize: 12, color: '#475569', textAlign: isRTL ? 'right' : 'left', lineHeight: 18, marginBottom: 12 }}>
                           {offer.description || (language === 'ar' ? 'لا يوجد تفاصيل إضافية لهذا العرض.' : 'No details provided.')}
                         </Text>

                         {/* Price & Action Row */}
                         <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', justifyContent: 'space-between', alignItems: 'center', borderTopWidth: 1, borderTopColor: '#FFE4E6', paddingTop: 10 }}>
                           <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', alignItems: 'center', gap: 6 }}>
                             <Text style={{ fontSize: 18, fontWeight: '900', color: '#E11D48' }}>
                               {offer.price.toLocaleString()} {offer.currency === 'USD' ? '$' : (offer.currency === 'TRY' ? 'TL' : t('ل.س'))}
                             </Text>
                             {originalTotal > 0 && originalTotal > offer.price && (
                               <Text style={{ fontSize: 12, color: '#94A3B8', textDecorationLine: 'line-through', fontWeight: 'bold' }}>
                                 {originalTotal.toLocaleString()} {offer.currency === 'USD' ? '$' : (offer.currency === 'TRY' ? 'TL' : t('ل.س'))}
                               </Text>
                             )}
                           </View>

                           <Text style={{ fontSize: 11, fontWeight: '800', color: '#E11D48' }}>
                             {language === 'ar' ? 'عرض التفاصيل والطلب ←' : 'View & Order →'}
                           </Text>
                         </View>

                         {/* Carousel dots */}
                         {allOffers.length > 1 && (
                           <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 5, marginTop: 12 }}>
                             {allOffers.map((_, dotIdx) => (
                               <TouchableOpacity 
                                 key={dotIdx}
                                 onPress={() => setActiveOfferIndex(dotIdx)}
                                 style={{
                                   width: activeOfferIndex === dotIdx ? 12 : 6,
                                   height: 6,
                                   borderRadius: 3,
                                   backgroundColor: activeOfferIndex === dotIdx ? '#E11D48' : '#FDA4AF'
                                 }}
                               />
                             ))}
                           </View>
                         )}
                       </TouchableOpacity>
                     );
                   })()}
                 </View>
               )}
               {displayedWarehouses.map(w => (
                 <TouchableOpacity key={w.id} onPress={() => setSelectedWarehouse(w)}>
                    <Card style={styles.warehouseCard}>
                       <View style={styles.warehouseHeader}>
                          <Text style={styles.warehouseName}>{w.fullName}</Text>
                          <View style={styles.ratingRowMini}>
                             <Star size={12} color="#F59E0B" fill="#F59E0B" />
                             <Text style={styles.ratingTextMini}>
                               {w.avgRating ? w.avgRating.toFixed(1) : '0.0'} ({w.ratingCount || 0})
                             </Text>
                          </View>
                       </View>
                       <View style={styles.warehouseDetails}>
                          <View style={[styles.warehouseDetailItem, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
                             <Phone size={12} color="#94A3B8" />
                             <Text style={styles.warehouseDetailText}>{w.phone}</Text>
                          </View>
                          <View style={[styles.warehouseDetailItem, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
                             <MapPinIcon size={12} color="#94A3B8" />
                             <Text style={styles.warehouseDetailText}>{w.address || t('غير محدد')}</Text>
                          </View>
                       </View>
                       <View style={[styles.warehouseFooter, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
                          <Text style={styles.browseAction}>{t('استعراض المواد')}</Text>
                          {isRTL ? <ChevronLeft size={16} color="#4F46E5" /> : <ChevronRight size={16} color="#4F46E5" />}
                       </View>
                    </Card>
                 </TouchableOpacity>
               ))}
               {search.trim() === '' && warehouseLimit < filteredWarehouses.length && (
                  <TouchableOpacity 
                    onPress={() => setWarehouseLimit(prev => prev + 20)}
                    style={{ padding: 16, alignItems: 'center', backgroundColor: '#F8FAFC', borderRadius: 12, marginTop: 12 }}
                  >
                    <Text style={{ fontSize: 13, fontWeight: 'bold', color: '#4F46E5' }}>{t('عرض المزيد...')}</Text>
                  </TouchableOpacity>
               )}
            </View>
          )}

          {viewMode !== 'notifications' && ((profile?.role === 'warehouse' && filteredMaterials.length === 0) || (profile?.role === 'doctor' && viewMode === 'browse' && !selectedWarehouse && filteredWarehouses.length === 0) || (profile?.role === 'doctor' && viewMode === 'orders' && filteredOrders.length === 0)) && (
            <View style={styles.emptyContainer}>
               <Package size={48} color="#CBD5E1" />
               <Text style={styles.emptyText}>{t('لا يوجد نتائج لعرضها')}</Text>
            </View>
          )}
        </View>
      </ScrollView>

      {/* Cart Summary for Doctor */}
      {profile?.role === 'doctor' && cartCount > 0 && (
         <View style={styles.cartBar}>
           <TouchableOpacity onPress={() => { if (!shippingAddress) setShippingAddress(profile?.address || ''); setShowCheckoutModal(true); }} style={[styles.cartButton, { flexDirection: isRTL ? 'row-reverse' : 'row' }]} disabled={orderLoading}>
              <View style={[styles.cartMain, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
                 <View style={styles.cartBadge}>
                    <Text style={styles.cartBadgeText}>{cartCount}</Text>
                 </View>
                 <Text style={styles.cartTotal}>{cartTotalDisplay}</Text>
              </View>
              <View style={[styles.cartAction, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
                 <Text style={styles.cartActionText}>{t('مراجعة الطلب')}</Text>
                 <ShoppingCart size={18} color="white" />
              </View>
           </TouchableOpacity>
         </View>
      )}

      {/* Checkout Modal */}
      <Modal
         visible={showCheckoutModal}
         transparent
         animationType="slide"
         onRequestClose={() => setShowCheckoutModal(false)}
      >
         <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
               <View style={[styles.modalHeader, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
                  <Text style={styles.modalTitle}>{t('مراجعة وتأكيد الطلب')}</Text>
                  <TouchableOpacity onPress={() => setShowCheckoutModal(false)}><X size={24} color="#64748B" /></TouchableOpacity>
               </View>
               <ScrollView style={{ maxHeight: 400, backgroundColor: colors.surface, borderRadius: 20, padding: 8 }} showsVerticalScrollIndicator={false}>
                  {Object.entries(cart).map(([id, qty]) => {
                     const mat = materials.find(m => m.id === id);
                     return (
                        <View key={id} style={[styles.checkoutItem, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
                           <View style={[styles.checkoutItemInfo, { alignItems: isRTL ? 'flex-end' : 'flex-start' }]}>
                              <Text style={styles.checkoutItemName}>{mat?.name}</Text>
                              <Text style={styles.checkoutItemPrice}>{(mat?.price * qty).toLocaleString()} {CURRENCIES.find(c => c.id === (mat?.currency || 'SYP'))?.code}</Text>
                           </View>
                           <View style={styles.checkoutStepper}>
                              <TouchableOpacity
                                 onPress={() => setCart({ ...cart, [id]: qty + 1 })}
                                 style={styles.checkoutStepBtn}
                              >
                                 <Plus size={14} color="#10B981" />
                              </TouchableOpacity>
                              <Text style={styles.checkoutQty}>{qty}</Text>
                              <TouchableOpacity
                                 onPress={() => {
                                    const next = { ...cart };
                                    if (qty > 1) next[id] = qty - 1;
                                    else delete next[id];
                                    setCart(next);
                                 }}
                                 style={styles.checkoutStepBtn}
                              >
                                 <Minus size={14} color="#EF4444" />
                              </TouchableOpacity>
                           </View>
                        </View>
                     );
                  })}
                  {Object.keys(cart).length === 0 && (
                     <View style={{ padding: 40, alignItems: 'center' }}>
                        <ShoppingCart size={32} color="#CBD5E1" />
                        <Text style={{ color: '#94A3B8', marginTop: 12, fontWeight: '700' }}>{t('السلة فارغة')}</Text>
                     </View>
                  )}
               </ScrollView>
               <View style={styles.checkoutFooter}>
                  <View style={[styles.checkoutTotalRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
                     <Text style={styles.checkoutTotalLabel}>{t('totalPrefix')}</Text>
                     <Text style={styles.checkoutTotalValue}>{cartTotalDisplay}</Text>
                  </View>
                  <Input
                    label={t("عنوان التسليم بالتفصيل")}
                    placeholder={t('clinicAddressPlaceholder')}
                    value={shippingAddress}
                    onChangeText={setShippingAddress}
                    style={{ marginTop: 12, textAlign: isRTL ? 'right' : 'left' }}
                    textAlign={isRTL ? 'right' : 'left'}
                    labelStyle={{ textAlign: isRTL ? 'right' : 'left' }}
                  />
                  <Button
                    title={t("تأكيد وإرسال الطلب")}
                    loading={orderLoading}
                    disabled={orderLoading || Object.keys(cart).length === 0}
                    onPress={handleOrder}
                    style={{ marginTop: 24 }}
                    icon={orderLoading ? undefined : ShoppingBag}
                  />
               </View>
            </View>
         </View>
      </Modal>

      {/* Add Modal */}
      <AddMaterialModal
         visible={showAddModal}
         onClose={() => { setShowAddModal(false); setEditingMaterial(null); }}
         onSave={handleAddItem}
         materialToEdit={editingMaterial}
         t={t}
         isRTL={isRTL}
         CURRENCIES={CURRENCIES}
      />

      {/* Warehouse Offer Creation/Edit Modal */}
      <Modal
        visible={showOfferModal}
        transparent
        animationType="slide"
        onRequestClose={() => { setShowOfferModal(false); setEditingOffer(null); }}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalOverlay}
        >
          <Card style={[styles.modalContent, { maxHeight: '90%', width: '100%' }]}>
            <View style={[styles.modalHeader, { flexDirection: isRTL ? 'row-reverse' : 'row', marginBottom: 16 }]}>
              <Text style={styles.modalTitle}>
                {editingOffer ? (language === 'ar' ? 'تعديل عرض خاص' : 'Edit Special Offer') : (language === 'ar' ? 'إنشاء عرض خاص جديد' : 'Create New Special Offer')}
              </Text>
              <TouchableOpacity onPress={() => { setShowOfferModal(false); setEditingOffer(null); }}>
                <X size={24} color="#64748B" />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
              <Input
                label={language === 'ar' ? "عنوان العرض" : "Offer Title"}
                value={offerTitle}
                placeholder={language === 'ar' ? "مثال: عرض حشوات تجميلية متكامل" : "e.g., Complete Composite Fillings Offer"}
                onChangeText={setOfferTitle}
                textAlign={isRTL ? 'right' : 'left'}
                style={{ textAlign: isRTL ? 'right' : 'left' }}
                labelStyle={{ textAlign: isRTL ? 'right' : 'left' }}
              />

              <Input
                label={language === 'ar' ? "تفاصيل العرض" : "Offer Details/Description"}
                value={offerDescription}
                placeholder={language === 'ar' ? "اكتب تفاصيل المواد المشمولة ومميزات هذا العرض..." : "Write materials included and key features of this offer..."}
                onChangeText={setOfferDescription}
                multiline
                numberOfLines={3}
                textAlign={isRTL ? 'right' : 'left'}
                style={{ textAlign: isRTL ? 'right' : 'left', height: 80, paddingTop: 8 }}
                labelStyle={{ textAlign: isRTL ? 'right' : 'left' }}
              />

              <View style={[styles.currencySelector, { marginBottom: 12 }]}>
                <Text style={[styles.inputLabel, { textAlign: isRTL ? 'right' : 'left' }]}>{t('العملة:')}</Text>
                <View style={[styles.currencyOptions, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
                  {CURRENCIES.map(c => (
                    <TouchableOpacity
                      key={c.id}
                      style={[styles.currencyBtn, offerCurrency === c.id && styles.activeCurrencyBtn]}
                      onPress={() => setOfferCurrency(c.id)}
                    >
                      <Text style={[styles.currencyBtnText, offerCurrency === c.id && styles.activeCurrencyBtnText]}>{c.label}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              <Text style={{ fontSize: 13, fontWeight: 'bold', color: '#475569', marginTop: 16, marginBottom: 8, textAlign: isRTL ? 'right' : 'left' }}>
                {language === 'ar' ? "اختر المواد المشمولة في هذا العرض:" : "Select Materials Included in this Offer:"}
              </Text>

              {materials.length === 0 ? (
                <Text style={{ fontSize: 12, color: '#94A3B8', textAlign: 'center', marginVertical: 12 }}>
                  {language === 'ar' ? "يرجى إضافة مواد إلى المستودع أولاً لتتمكن من إدراجها بالعرض" : "Please add materials to inventory first"}
                </Text>
              ) : (
                materials.map(mat => {
                  const selectedMat = offerMaterials.find(m => m.materialId === mat.id);
                  return (
                    <View key={mat.id} style={{ flexDirection: isRTL ? 'row-reverse' : 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#F1F5F9' }}>
                      <TouchableOpacity 
                        style={{ flexDirection: isRTL ? 'row-reverse' : 'row', alignItems: 'center', gap: 10, flex: 1 }}
                        onPress={() => {
                          if (selectedMat) {
                            setOfferMaterials(prev => prev.filter(m => m.materialId !== mat.id));
                          } else {
                            setOfferMaterials(prev => [...prev, { materialId: mat.id, name: mat.name, quantity: 1, company: mat.company || '', category: mat.category || '', size: mat.size || '', color: mat.color || '' }]);
                          }
                        }}
                      >
                        <View style={{ width: 22, height: 22, borderRadius: 6, borderWidth: 2, borderColor: '#4F46E5', alignItems: 'center', justifyContent: 'center', backgroundColor: selectedMat ? '#4F46E5' : 'transparent' }}>
                          {selectedMat && <CheckCircle2 size={14} color="white" />}
                        </View>
                        <View style={{ alignItems: isRTL ? 'flex-end' : 'flex-start' }}>
                          <Text style={{ fontSize: 13, color: '#1E293B', fontWeight: 'bold' }}>{mat.name}</Text>
                          {mat.company ? <Text style={{ fontSize: 10, color: '#64748B' }}>{mat.company}</Text> : null}
                        </View>
                      </TouchableOpacity>
                      
                      {selectedMat && (
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                          <TouchableOpacity 
                            onPress={() => {
                              setOfferMaterials(prev => prev.map(m => m.materialId === mat.id ? { ...m, quantity: Math.max(1, m.quantity - 1) } : m));
                            }}
                            style={{ width: 28, height: 28, borderRadius: 8, backgroundColor: '#F1F5F9', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#E2E8F0' }}
                          >
                            <Minus size={12} color="#64748B" />
                          </TouchableOpacity>
                          <Text style={{ fontSize: 14, fontWeight: 'bold', color: '#1E293B', width: 24, textAlign: 'center' }}>{selectedMat.quantity}</Text>
                          <TouchableOpacity 
                            onPress={() => {
                              setOfferMaterials(prev => prev.map(m => m.materialId === mat.id ? { ...m, quantity: m.quantity + 1 } : m));
                            }}
                            style={{ width: 28, height: 28, borderRadius: 8, backgroundColor: '#F1F5F9', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#E2E8F0' }}
                          >
                            <Plus size={12} color="#64748B" />
                          </TouchableOpacity>
                        </View>
                      )}
                    </View>
                  );
                })
              )}

              {offerMaterials.length > 0 && (
                <View style={{ marginVertical: 14, padding: 12, backgroundColor: '#EEF2FF', borderRadius: 12, borderWidth: 1, borderColor: '#C7D2FE' }}>
                  <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Text style={{ fontSize: 13, color: '#4338CA', fontWeight: 'bold' }}>
                      {language === 'ar' ? 'إجمالي السعر المفرق للمواد المحددة:' : 'Total retail price of selected items:'}
                    </Text>
                    <Text style={{ fontSize: 15, fontWeight: '900', color: '#1E1B4B' }}>
                      {totalRetailPrice.toLocaleString()} {offerCurrency === 'USD' ? '$' : (offerCurrency === 'TRY' ? 'TL' : t('ل.س'))}
                    </Text>
                  </View>
                  <TouchableOpacity
                    onPress={() => setOfferPrice(totalRetailPrice.toString())}
                    style={{
                      marginTop: 10,
                      alignSelf: isRTL ? 'flex-end' : 'flex-start',
                      backgroundColor: '#4F46E5',
                      paddingHorizontal: 12,
                      paddingVertical: 8,
                      borderRadius: 8,
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}
                  >
                    <Text style={{ fontSize: 12, color: 'white', fontWeight: 'bold' }}>
                      {language === 'ar' ? 'تطبيق هذا السعر كبداية للعرض ↩' : 'Apply this price as offer start ↩'}
                    </Text>
                  </TouchableOpacity>
                </View>
              )}

              <Input
                label={language === 'ar' ? "سعر العرض الإجمالي الجديد" : "Total Offer Price"}
                keyboardType="numeric"
                value={offerPrice}
                placeholder="0.00"
                onChangeText={setOfferPrice}
                textAlign={isRTL ? 'right' : 'left'}
                style={{ textAlign: isRTL ? 'right' : 'left' }}
                labelStyle={{ textAlign: isRTL ? 'right' : 'left' }}
              />

              <View style={{ position: 'relative' }}>
                <TouchableOpacity onPress={() => setShowOfferDatePicker(true)}>
                  <Input
                    label={language === 'ar' ? "تاريخ انتهاء العرض (اختياري)" : "Offer Expiration Date (Optional)"}
                    value={offerExpiration}
                    placeholder="YYYY-MM-DD"
                    editable={false}
                    pointerEvents="none"
                    textAlign={isRTL ? 'right' : 'left'}
                    style={{ textAlign: isRTL ? 'right' : 'left', color: '#0F172A' }}
                    labelStyle={{ textAlign: isRTL ? 'right' : 'left' }}
                  />
                </TouchableOpacity>
                {offerExpiration ? (
                  <TouchableOpacity
                    onPress={() => setOfferExpiration('')}
                    style={{
                      position: 'absolute',
                      right: isRTL ? undefined : 12,
                      left: isRTL ? 12 : undefined,
                      top: 38,
                      backgroundColor: '#F1F5F9',
                      padding: 4,
                      borderRadius: 6
                    }}
                  >
                    <X size={14} color="#64748B" />
                  </TouchableOpacity>
                ) : null}
              </View>

              <Input
                label={language === 'ar' ? "الكمية المتاحة لعدد الطلبيات (اختياري)" : "Available Orders Quantity Limit (Optional)"}
                keyboardType="numeric"
                value={offerMaxOrders}
                placeholder={language === 'ar' ? "مثال: 10 طلبيات ثم ينتهي العرض" : "e.g., 10 orders max"}
                onChangeText={setOfferMaxOrders}
                textAlign={isRTL ? 'right' : 'left'}
                style={{ textAlign: isRTL ? 'right' : 'left' }}
                labelStyle={{ textAlign: isRTL ? 'right' : 'left' }}
              />

              <Button 
                title={editingOffer ? (language === 'ar' ? "حفظ التعديلات" : "Save Changes") : (language === 'ar' ? "إنشاء العرض" : "Create Offer")} 
                onPress={handleSaveOffer} 
                style={{ marginTop: 24 }} 
              />
            </ScrollView>
          </Card>
        </KeyboardAvoidingView>
      </Modal>

      {showOfferDatePicker && (
        <DateTimePicker
          value={offerExpiration ? new Date(offerExpiration) : new Date()}
          mode="date"
          display="spinner"
          onChange={(event, selectedDate) => {
            setShowOfferDatePicker(Platform.OS === 'ios');
            if (selectedDate) {
              const formattedDate = selectedDate.toISOString().split('T')[0];
              setOfferExpiration(formattedDate);
            }
          }}
        />
      )}

      {/* Doctor Offer View Details Modal */}
      <Modal
        visible={selectedOfferForView !== null}
        transparent
        animationType="slide"
        onRequestClose={() => setSelectedOfferForView(null)}
      >
        <View style={styles.modalOverlay}>
          <Card style={[styles.modalContent, { maxHeight: '80%', width: '100%' }]}>
            {selectedOfferForView && (
              <>
                <View style={[styles.modalHeader, { flexDirection: isRTL ? 'row-reverse' : 'row', marginBottom: 16 }]}>
                  <Text style={styles.modalTitle}>{selectedOfferForView.title}</Text>
                  <TouchableOpacity onPress={() => setSelectedOfferForView(null)}>
                    <X size={24} color="#64748B" />
                  </TouchableOpacity>
                </View>

                <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 20 }}>
                  <View style={{ backgroundColor: '#EEF2FF', padding: 14, borderRadius: 12, marginBottom: 16, alignItems: isRTL ? 'flex-end' : 'flex-start' }}>
                    <Text style={{ fontSize: 13, color: '#4F46E5', fontWeight: 'bold', marginBottom: 4 }}>
                      {language === 'ar' ? 'وصف العرض:' : 'Offer Description:'}
                    </Text>
                    <Text style={{ fontSize: 13, color: '#334155', textAlign: isRTL ? 'right' : 'left' }}>
                      {selectedOfferForView.description || (language === 'ar' ? 'لا يوجد تفاصيل إضافية للعرض.' : 'No additional details provided.')}
                    </Text>
                  </View>

                  <Text style={{ fontSize: 14, fontWeight: '800', color: '#1E293B', marginBottom: 10, textAlign: isRTL ? 'right' : 'left' }}>
                    {language === 'ar' ? 'المواد المشمولة في هذا العرض:' : 'Materials included in this offer:'}
                  </Text>

                  <View style={{ backgroundColor: '#F8FAFC', borderRadius: 12, borderWidth: 1, borderColor: '#F1F5F9', padding: 12, marginBottom: 16 }}>
                    {selectedOfferForView.materials?.map((m: any, idx: number) => (
                      <View key={idx} style={{ flexDirection: isRTL ? 'row-reverse' : 'row', justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: idx < selectedOfferForView.materials.length - 1 ? 1 : 0, borderBottomColor: '#F1F5F9' }}>
                        <View style={{ alignItems: isRTL ? 'flex-end' : 'flex-start' }}>
                          <Text style={{ fontSize: 13, fontWeight: '700', color: '#334155' }}>{m.name}</Text>
                          {m.company ? <Text style={{ fontSize: 11, color: '#64748B' }}>{m.company}</Text> : null}
                        </View>
                        <Text style={{ fontSize: 14, fontWeight: 'bold', color: '#4F46E5' }}>x{m.quantity}</Text>
                      </View>
                    ))}
                  </View>

                  {(() => {
                    const originalTotal = selectedOfferForView.materials?.reduce((sum: number, m: any) => {
                      const price = m.originalPrice || m.price || 0;
                      return sum + (price * m.quantity);
                    }, 0) || 0;

                    return (
                      <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                        <View style={{ alignItems: isRTL ? 'flex-end' : 'flex-start' }}>
                          <Text style={{ fontSize: 12, color: '#64748B' }}>{language === 'ar' ? 'السعر الإجمالي للعرض:' : 'Total Offer Price:'}</Text>
                          <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', alignItems: 'center', gap: 8, marginTop: 2 }}>
                            <Text style={{ fontSize: 20, fontWeight: '900', color: '#10B981' }}>
                              {selectedOfferForView.price.toLocaleString()} {selectedOfferForView.currency === 'USD' ? '$' : (selectedOfferForView.currency === 'TRY' ? 'TL' : t('ل.س'))}
                            </Text>
                            {originalTotal > 0 && (
                              <Text style={{ fontSize: 13, color: '#EF4444', textDecorationLine: 'line-through', fontWeight: 'bold' }}>
                                {originalTotal.toLocaleString()} {selectedOfferForView.currency === 'USD' ? '$' : (selectedOfferForView.currency === 'TRY' ? 'TL' : t('ل.س'))}
                              </Text>
                            )}
                          </View>
                        </View>

                        <View style={{ alignItems: isRTL ? 'flex-start' : 'flex-end' }}>
                          {selectedOfferForView.expirationDate && (
                            <Text style={{ fontSize: 11, color: '#EF4444', fontWeight: '700' }}>
                              {language === 'ar' ? `ينتهي بتاريخ: ${selectedOfferForView.expirationDate}` : `Expires: ${selectedOfferForView.expirationDate}`}
                            </Text>
                          )}
                          {selectedOfferForView.maxOrders && (
                            <Text style={{ fontSize: 11, color: '#64748B', fontWeight: '500', marginTop: 4 }}>
                              {language === 'ar' ? `الطلبات المتاحة المتبقية: ${selectedOfferForView.maxOrders - (selectedOfferForView.ordersCount || 0)}` : `Available orders left: ${selectedOfferForView.maxOrders - (selectedOfferForView.ordersCount || 0)}`}
                            </Text>
                          )}
                        </View>
                      </View>
                    );
                  })()}

                  <Button 
                    title={language === 'ar' ? "شراء هذا العرض الآن" : "Purchase This Offer Now"} 
                    icon={ShoppingBag}
                    onPress={() => handleOrderOffer(selectedOfferForView)}
                    disabled={orderLoading}
                  />
                </ScrollView>
              </>
            )}
          </Card>
        </View>
      </Modal>

      {/* Interactive Inventory Merge Modal */}
      <Modal visible={activeOrderForMerge !== null} animationType="slide" transparent={false}>
         <SafeAreaView style={styles.modalBg}>
            <View style={styles.modalHeader}>
               <TouchableOpacity onPress={() => {
                  setActiveOrderForMerge(null);
                  setMergeMappings({});
               }}><X size={20} color="#64748B" /></TouchableOpacity>
               <Text style={styles.modalTitle}>{t('تنزيل المواد في المخزن')}</Text>
            </View>
            
            <View style={{ paddingHorizontal: 24, paddingVertical: 12, backgroundColor: '#F8FAFC', borderBottomWidth: 1, borderBottomColor: '#F1F5F9' }}>
               <Text style={{ fontSize: 13, color: '#64748B', fontWeight: '700', textAlign: isRTL ? 'right' : 'left' }}>
                  {t('المستودع المورد')}: <Text style={{ color: '#0F172A', fontWeight: '900' }}>{activeOrderForMerge?.warehouseName}</Text>
               </Text>
               <Text style={{ fontSize: 13, color: '#64748B', fontWeight: '700', textAlign: isRTL ? 'right' : 'left', marginTop: 4 }}>
                  {t('رقم الطلبية')}: <Text style={{ color: '#0F172A', fontWeight: '900' }}>#{activeOrderForMerge?.id?.substring(0,6)}</Text>
               </Text>
            </View>

            <ScrollView style={styles.flex1} contentContainerStyle={{ padding: 24, paddingBottom: 60 }} showsVerticalScrollIndicator={false}>
               <Text style={{ fontSize: 13, color: '#475569', fontWeight: '700', marginBottom: 16, textAlign: isRTL ? 'right' : 'left', lineHeight: 20 }}>
                  {t('يرجى تحديد كيفية إضافة وتنزيل مواد هذه الطلبية في مخزنك لتفادي تكرار المواد بأسماء مختلفة:')}
               </Text>

               {activeOrderForMerge?.items?.map((item: any, idx: number) => {
                  const currentMap = mergeMappings[idx] || { type: 'new' };
                  const selectedTargetItem = currentMap.type === 'merge' 
                     ? inventoryItems.find((i: any) => i.id === currentMap.targetId) 
                     : null;

                  const sizeMatch = item.size ? item.size.match(/(\d+)/) : null;
                  const packSize = sizeMatch ? parseInt(sizeMatch[1], 10) : 1;
                  const totalPieces = Number(item.quantity || 0) * packSize;
                  const pieceUnit = item.size ? item.size.replace(/\d+/g, '').trim() : (item.unit || t('unitPiece'));

                  return (
                     <Card key={idx} style={{ padding: 16, marginBottom: 16, borderLeftWidth: 4, borderLeftColor: currentMap.type === 'merge' ? '#3B82F6' : '#10B981' }}>
                        {/* Order Item Info Card */}
                        <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', justifyContent: 'space-between', marginBottom: 12 }}>
                           <View style={{ flex: 1, alignItems: isRTL ? 'flex-end' : 'flex-start' }}>
                              <Text style={{ fontSize: 14, fontWeight: '900', color: '#1E293B', textAlign: isRTL ? 'right' : 'left' }}>{item.name}</Text>
                              {item.company ? (
                                 <Text style={{ fontSize: 11, color: '#64748B', fontWeight: '700', marginTop: 2, textAlign: isRTL ? 'right' : 'left' }}>
                                    {t('الشركة')}: {item.company}
                                 </Text>
                              ) : null}
                              {item.size ? (
                                 <View style={{ marginTop: 4, backgroundColor: '#ECFDF5', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6, alignSelf: isRTL ? 'flex-end' : 'flex-start' }}>
                                    <Text style={{ fontSize: 11, color: '#047857', fontWeight: '800', textAlign: isRTL ? 'right' : 'left' }}>
                                       📦 {t('حجم العبوة') || 'حجم العبوة'}: {item.size} • {t('الكمية التي ستضاف') || 'الكمية التي ستضاف'}: {totalPieces} {pieceUnit}
                                    </Text>
                                 </View>
                              ) : null}
                           </View>
                           <View style={{ backgroundColor: '#F1F5F9', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, alignSelf: 'flex-start' }}>
                              <Text style={{ fontSize: 12, fontWeight: '900', color: '#4F46E5' }}>
                                 {item.quantity} {item.unit || t('unitPiece')}
                              </Text>
                           </View>
                        </View>

                        {/* Selector Segment Buttons */}
                        <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', gap: 8, marginTop: 12 }}>
                           <TouchableOpacity 
                              onPress={() => setMergeMappings(prev => ({ ...prev, [idx]: { type: 'new' } }))}
                              style={{ 
                                 flex: 1, 
                                 flexDirection: isRTL ? 'row-reverse' : 'row', 
                                 justifyContent: 'center', 
                                 alignItems: 'center', 
                                 gap: 6, 
                                 backgroundColor: currentMap.type === 'new' ? '#E6F4EA' : '#F8FAFC', 
                                 borderWidth: 1, 
                                 borderColor: currentMap.type === 'new' ? '#34A853' : '#E2E8F0', 
                                 borderRadius: 12, 
                                 paddingVertical: 10 
                              }}
                           >
                              <Plus size={14} color={currentMap.type === 'new' ? '#137333' : '#64748B'} />
                              <Text style={{ fontSize: 11, fontWeight: '900', color: currentMap.type === 'new' ? '#137333' : '#64748B' }}>
                                 {t('إضافة كمادة جديدة')}
                              </Text>
                           </TouchableOpacity>

                           <TouchableOpacity 
                              onPress={() => {
                                 const currentMapping = mergeMappings[idx];
                                 if (currentMapping?.type === 'merge' && currentMapping.targetId) {
                                    // Keep same
                                 } else {
                                    const defaultTarget = inventoryItems[0];
                                    setMergeMappings(prev => ({ 
                                       ...prev, 
                                       [idx]: { type: 'merge', targetId: defaultTarget?.id } 
                                    }));
                                 }
                              }}
                              style={{ 
                                 flex: 1, 
                                 flexDirection: isRTL ? 'row-reverse' : 'row', 
                                 justifyContent: 'center', 
                                 alignItems: 'center', 
                                 gap: 6, 
                                 backgroundColor: currentMap.type === 'merge' ? '#E8F0FE' : '#F8FAFC', 
                                 borderWidth: 1, 
                                 borderColor: currentMap.type === 'merge' ? '#1A73E8' : '#E2E8F0', 
                                 borderRadius: 12, 
                                 paddingVertical: 10 
                              }}
                           >
                              <RefreshCw size={14} color={currentMap.type === 'merge' ? '#1A73E8' : '#64748B'} />
                              <Text style={{ fontSize: 11, fontWeight: '900', color: currentMap.type === 'merge' ? '#1A73E8' : '#64748B' }}>
                                 {t('دمج مع مادة مسبقة')}
                              </Text>
                           </TouchableOpacity>
                        </View>

                        {/* Existing Inventory Item Choice Selection */}
                        {currentMap.type === 'merge' ? (
                           <View style={{ marginTop: 12, backgroundColor: '#F8FAFC', borderStyle: 'dashed', borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 12, padding: 12 }}>
                              <Text style={{ fontSize: 10, color: '#94A3B8', fontWeight: '800', marginBottom: 6, textAlign: isRTL ? 'right' : 'left' }}>
                                 {t('سيتم إضافة الكمية إلى المادة التالية بمخزنك:')}
                              </Text>
                              
                              <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                                 <View style={{ flex: 1, alignItems: isRTL ? 'flex-end' : 'flex-start' }}>
                                    {selectedTargetItem ? (
                                       <>
                                          <Text style={{ fontSize: 13, fontWeight: '900', color: '#1F2937' }}>{selectedTargetItem.name}</Text>
                                          <Text style={{ fontSize: 10, color: '#64748B', fontWeight: '700', marginTop: 2 }}>
                                             {t('الكمية الحالية بمخزنك')}: {selectedTargetItem.quantity} {selectedTargetItem.unit || t('unitPiece')}
                                           </Text>
                                           {selectedTargetItem && (pieceUnit || '').trim().toLowerCase() !== (selectedTargetItem.unit || '').trim().toLowerCase() && (
                                              <View style={{ marginTop: 8, padding: 8, backgroundColor: '#FFFBEB', borderColor: '#FDE68A', borderWidth: 1, borderRadius: 8, alignItems: isRTL ? 'flex-end' : 'flex-start' }}>
                                                 <Text style={{ fontSize: 10, color: '#92400E', fontWeight: '800', textAlign: isRTL ? 'right' : 'left', marginBottom: 2 }}>
                                                    ⚠️ {t('تنبيه اختلاف الوحدات / تحويل الكمية ليتناسب مع مخزنك:')} {pieceUnit} ➔ {selectedTargetItem.unit}
                                                 </Text>
                                                 <Text style={{ fontSize: 9, color: '#B45309', fontWeight: '700', textAlign: isRTL ? 'right' : 'left', marginBottom: 4 }}>
                                                    {t('حدد معامل التحويل لإضافة المادة بمقدار صحيح بمخزنك:')}
                                                 </Text>
                                                 
                                                 <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', alignItems: 'center', gap: 6, width: '100%', justifyContent: isRTL ? 'flex-end' : 'flex-start' }}>
                                                    <Text style={{ fontSize: 10, color: '#78350F', fontWeight: '800' }}>1 {pieceUnit} =</Text>
                                                    <TextInput
                                                       style={{ 
                                                          backgroundColor: colors.inputBackground, 
                                                          borderWidth: 1, 
                                                          borderColor: colors.border, 
                                                          borderRadius: 4, 
                                                          width: 50, 
                                                          height: 24, 
                                                          textAlign: 'center', 
                                                          fontSize: 11, 
                                                          fontWeight: 'bold', 
                                                          color: colors.text,
                                                          padding: 0
                                                       }}
                                                       keyboardType="numeric"
                                                       value={currentMap.conversionFactor !== undefined ? String(currentMap.conversionFactor) : '1'}
                                                       onChangeText={(txt) => {
                                                          const factor = parseFloat(txt);
                                                          setMergeMappings(prev => ({
                                                             ...prev,
                                                             [idx]: {
                                                                ...prev[idx],
                                                                conversionFactor: isNaN(factor) ? undefined : factor
                                                             }
                                                          }));
                                                       }}
                                                    />
                                                    <Text style={{ fontSize: 10, color: '#78350F', fontWeight: '800' }}>{selectedTargetItem.unit}</Text>
                                                 </View>
                                                 
                                                 {!isNaN(currentMap.conversionFactor || 1) && (
                                                    <Text style={{ fontSize: 9, color: '#047857', fontWeight: '800', marginTop: 4, textAlign: isRTL ? 'right' : 'left' }}>
                                                       💡 {t('سيتم تحويل وإضافة الكمية الفعالة بقيمة:')} {totalPieces * (currentMap.conversionFactor || 1)} {selectedTargetItem.unit}
                                                    </Text>
                                                 )}
                                              </View>
                                           )}
                                           <Text style={{ display: 'none' }}>
                                             {selectedTargetItem.company ? ` • ${selectedTargetItem.company}` : ''}
                                          </Text>
                                       </>
                                    ) : (
                                       <Text style={{ fontSize: 12, color: '#EF4444', fontWeight: '800' }}>
                                          {t('الرجاء اختيار مادة من مخزنك')}
                                       </Text>
                                    )}
                                 </View>
                                 
                                 <TouchableOpacity 
                                    onPress={() => {
                                       setActiveItemIndexForPicker(idx);
                                       setPickerSearchText('');
                                    }}
                                    style={{ backgroundColor: '#E0F2FE', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 }}
                                 >
                                    <Text style={{ fontSize: 11, fontWeight: '900', color: '#0369A1' }}>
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

            <View style={{ padding: 24, borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.surface }}>
               <Button 
                  title={t('تأكيد تنزيل المواد بالكامل وتحديث المخزن')}
                  onPress={confirmReceiveAndMerge}
                  style={{ height: 50, borderRadius: 14 }}
                  loading={orderUpdating === activeOrderForMerge?.id}
               />
            </View>
         </SafeAreaView>
      </Modal>

      {/* Embedded Searchable Inventory Picker Modal */}
      <Modal visible={activeItemIndexForPicker !== null} transparent animationType="fade">
         <View style={styles.pickerOverlay}>
            <Card style={styles.pickerContent}>
               <View style={styles.pickerHeader}>
                  <TouchableOpacity onPress={() => setActiveItemIndexForPicker(null)}>
                     <X size={20} color="#64748B" />
                  </TouchableOpacity>
                  <Text style={styles.pickerTitle}>{t('اختر مادة من مخزنك الحالي للدمج')}</Text>
               </View>

               <View style={styles.pickerSearch}>
                  <Search size={18} color="#94A3B8" />
                  <TextInput
                     placeholder={t('ابحث في مخزنك...')}
                     value={pickerSearchText}
                     onChangeText={setPickerSearchText}
                     style={[styles.pickerSearchInput, { textAlign: isRTL ? 'right' : 'left' }]}
                  />
               </View>

               <FlatList
                  data={inventoryItems.filter((item: any) => 
                     (item.name || '').toLowerCase().includes(pickerSearchText.toLowerCase()) ||
                     (item.company || '').toLowerCase().includes(pickerSearchText.toLowerCase())
                  )}
                  keyExtractor={(item: any) => item.id}
                  renderItem={({ item }: any) => (
                     <TouchableOpacity 
                        onPress={() => {
                           if (activeItemIndexForPicker !== null) {
                              setMergeMappings(prev => ({
                                 ...prev,
                                 [activeItemIndexForPicker]: { type: 'merge', targetId: item.id }
                              }));
                              setActiveItemIndexForPicker(null);
                              setPickerSearchText('');
                           }
                        }}
                        style={styles.pickerItem}
                     >
                        <View style={{ flex: 1, alignItems: isRTL ? 'flex-end' : 'flex-start' }}>
                           <Text style={styles.pickerItemName}>{item.name}</Text>
                           <Text style={{ fontSize: 11, color: '#64748B', fontWeight: '700', marginTop: 2 }}>
                              {t('الكمية بمخزنك')}: {item.quantity} {item.unit} {item.company ? ` • ${item.company}` : ''}
                           </Text>
                        </View>
                     </TouchableOpacity>
                  )}
                  ListEmptyComponent={
                     <View style={{ padding: 32, alignItems: 'center' }}>
                        <Database size={32} color="#CBD5E1" />
                        <Text style={{ fontSize: 12, color: '#94A3B8', fontWeight: '700', marginTop: 8 }}>
                           {t('لا توجد نتائج مطابقة')}
                        </Text>
                     </View>
                  }
                  style={{ maxHeight: 300 }}
               />
            </Card>
         </View>
      </Modal>
    </View>
  );
}

interface AddMaterialModalProps {
  visible: boolean;
  onClose: () => void;
  onSave: (newItem: { name: string; price: string; category: string; company: string; color: string; size: string; currency: string }) => Promise<void>;
  t: (key: string) => string;
  isRTL: boolean;
  CURRENCIES: any[];
  materialToEdit?: any;
}

function AddMaterialModal({ visible, onClose, onSave, t, isRTL, CURRENCIES, materialToEdit }: AddMaterialModalProps) {
  const [name, setName] = useState('');
  const [company, setCompany] = useState('');
  const [category, setCategory] = useState('');
  const [color, setColor] = useState('');
  const [size, setSize] = useState('');
  const [currency, setCurrency] = useState('SYP');
  const [price, setPrice] = useState('');
  const [saving, setSaving] = useState(false);

  // Sync / Reset when modal opens
  useEffect(() => {
    if (visible) {
      if (materialToEdit) {
        setName(materialToEdit.name || '');
        setCompany(materialToEdit.company || '');
        setCategory(materialToEdit.category || t('عام'));
        setColor(materialToEdit.color || '');
        setSize(materialToEdit.size || '');
        setCurrency(materialToEdit.currency || 'SYP');
        setPrice(materialToEdit.price ? String(materialToEdit.price) : '');
      } else {
        setName('');
        setCompany('');
        setCategory(t('عام'));
        setColor('');
        setSize('');
        setCurrency('SYP');
        setPrice('');
      }
    }
  }, [visible, materialToEdit, t]);

  const handleSave = async () => {
    if (!name || !company || !category || !size || !price) {
      Alert.alert(t('خطأ'), t('يرجى ملء كافة الحقول الإجبارية'));
      return;
    }
    setSaving(true);
    try {
      await onSave({ name, price, category, company, color, size, currency });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
       visible={visible}
       transparent
       animationType="slide"
       onRequestClose={onClose}
    >
      <KeyboardAvoidingView
         behavior={Platform.OS === 'ios' ? 'padding' : undefined}
         style={styles.modalOverlay}
      >
        <Card style={[styles.modalContent, { maxHeight: '90%', width: '100%' }]}>
          <View style={[styles.modalHeader, { flexDirection: isRTL ? 'row-reverse' : 'row', marginBottom: 16 }]}>
              <Text style={styles.modalTitle}>{materialToEdit ? t('تعديل مادة') : t('إضافة مادة')}</Text>
              <TouchableOpacity onPress={onClose} disabled={saving}>
                 <X size={24} color="#64748B" />
              </TouchableOpacity>
          </View>
          <ScrollView 
             showsVerticalScrollIndicator={false} 
             style={{ flexShrink: 1, flexGrow: 1 }}
             contentContainerStyle={{ paddingBottom: 40 }}
             keyboardShouldPersistTaps="handled"
          >
             <Input
                label={t("الاسم التجاري")}
                value={name}
                placeholder={t("الاسم التجاري")}
                onChangeText={setName}
                textAlign={isRTL ? 'right' : 'left'}
                style={{ textAlign: isRTL ? 'right' : 'left' }}
                labelStyle={{ textAlign: isRTL ? 'right' : 'left' }}
                editable={!saving}
             />

             <Input
                label={t("الشركة")}
                value={company}
                placeholder={t("الشركة")}
                onChangeText={setCompany}
                textAlign={isRTL ? 'right' : 'left'}
                style={{ textAlign: isRTL ? 'right' : 'left' }}
                labelStyle={{ textAlign: isRTL ? 'right' : 'left' }}
                editable={!saving}
             />

             <Input
                label={t("التصنيف")}
                value={category}
                placeholder={t("التصنيف")}
                onChangeText={setCategory}
                textAlign={isRTL ? 'right' : 'left'}
                style={{ textAlign: isRTL ? 'right' : 'left' }}
                labelStyle={{ textAlign: isRTL ? 'right' : 'left' }}
                editable={!saving}
             />

             <Input
                label={t("اللون (اختياري)")}
                value={color}
                placeholder={t("اللون")}
                onChangeText={setColor}
                textAlign={isRTL ? 'right' : 'left'}
                style={{ textAlign: isRTL ? 'right' : 'left' }}
                labelStyle={{ textAlign: isRTL ? 'right' : 'left' }}
                editable={!saving}
             />

             <Input
                label={t("الحجم")}
                value={size}
                placeholder={t("الحجم")}
                onChangeText={setSize}
                textAlign={isRTL ? 'right' : 'left'}
                style={{ textAlign: isRTL ? 'right' : 'left' }}
                labelStyle={{ textAlign: isRTL ? 'right' : 'left' }}
                editable={!saving}
             />

             <View style={styles.currencySelector}>
                <Text style={[styles.inputLabel, { textAlign: isRTL ? 'right' : 'left' }]}>{t('العملة:')}</Text>
                <View style={[styles.currencyOptions, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
                   {CURRENCIES.map(c => (
                     <TouchableOpacity
                       key={c.id}
                       style={[styles.currencyBtn, currency === c.id && styles.activeCurrencyBtn]}
                       onPress={() => setCurrency(c.id)}
                       disabled={saving}
                     >
                        <Text style={[styles.currencyBtnText, currency === c.id && styles.activeCurrencyBtnText]}>{c.label}</Text>
                     </TouchableOpacity>
                   ))}
                </View>
             </View>

             <Input
                label={t("السعر")}
                keyboardType="numeric"
                value={price}
                placeholder={t("السعر")}
                onChangeText={setPrice}
                textAlign={isRTL ? 'right' : 'left'}
                style={{ textAlign: isRTL ? 'right' : 'left' }}
                labelStyle={{ textAlign: isRTL ? 'right' : 'left' }}
                editable={!saving}
             />
          </ScrollView>
          <Button 
             title={materialToEdit ? t("تعديل") : t("حفظ")} 
             onPress={handleSave} 
             style={{ marginTop: 16 }} 
             loading={saving}
             disabled={saving}
          />
        </Card>
      </KeyboardAvoidingView>
    </Modal>
  );
}

function OrderCard({ order, onReceived, isUpdating }: any) {
  const { language } = useAuth();
  const { t, isRTL } = useTranslation(language);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'delivered': return { bg: '#ECFDF5', text: '#059669', label: t('تم التسليم') };
      case 'on_the_way': return { bg: '#EEF2FF', text: '#8B5CF6', label: t('في الطريق') };
      case 'sent': return { bg: '#EEF2FF', text: '#4F46E5', label: t('مرسل') };
      case 'confirmed': return { bg: '#EEF2FF', text: '#4F46E5', label: t('تم التأكيد') };
      case 'rejected': return { bg: '#FFF1F2', text: '#EF4444', label: t('مرفوض') };
      default: return { bg: '#FFFBEB', text: '#D97706', label: t('قيد الانتظار') };
    }
  };
  const status = getStatusColor(order.status);

  const displayTotal = useMemo(() => {
    if (order.totals) {
      return Object.entries(order.totals).map(([cur, val]) => {
        const codes: { [key: string]: string } = { SYP: t('ل.س'), USD: '$', TRY: 'TL' };
        return `${(val as number).toLocaleString()} ${codes[cur] || t('ل.س')}`;
      }).join(' + ');
    }
    return `${order.total.toLocaleString()} ${t('ل.س')}`;
  }, [order, t]);

  const dateDisplay = useMemo(() => {
    const d = new Date(order.createdAt);
    return d.toLocaleDateString(language === 'ar' ? 'ar-SY' : (language === 'tr' ? 'tr-TR' : 'en-US'));
  }, [order.createdAt, language]);

  return (
    <Card style={styles.orderCard}>
       <View style={[styles.orderHeader, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
          <Text style={styles.orderWarehouse}>{order.warehouseName}</Text>
          <View style={[styles.statusBadge, { backgroundColor: status.bg }]}>
             <Text style={[styles.statusText, { color: status.text }]}>{status.label}</Text>
          </View>
       </View>

       <View style={styles.orderItems}>
          {order.items.map((item: any, idx: number) => (
            <Text key={idx} style={[styles.orderItemText, { textAlign: isRTL ? 'right' : 'left' }]}>• {item.name} (x{item.quantity}) - {item.price.toLocaleString()} {item.currency === 'USD' ? '$' : (item.currency === 'TRY' ? 'TL' : t('ل.س'))}</Text>
          ))}
       </View>

       <View style={[styles.orderFooter, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
          <Text style={styles.orderDate}>{dateDisplay}</Text>
          <Text style={styles.orderTotal}>{displayTotal}</Text>
       </View>

       {order.rejectReason && (
          <View style={{ marginTop: 12, padding: 12, backgroundColor: '#FFF1F2', borderRadius: 10 }}>
             <Text style={{ fontSize: 12, color: '#EF4444', fontWeight: '800', textAlign: isRTL ? 'right' : 'left' }}>{t('سبب الرفض: ')}{order.rejectReason}</Text>
          </View>
       )}

       {['sent', 'on_the_way', 'confirmed'].includes(order.status) && (
          <Button
            title={t("تم الاستلام")}
            variant="secondary"
            size="small"
            loading={isUpdating}
            onPress={onReceived}
            style={{ marginTop: 16 }}
          />
       )}
    </Card>
  );
}

function MaterialRow({ material, isOwner, onAdd, onSub, quantity, onRemove, onToggleAvailability, onEdit }: any) {
  const { language } = useAuth();
  const { t, isRTL } = useTranslation(language);
  const currencyCode = material.currency === 'USD' ? '$' : (material.currency === 'TRY' ? 'TL' : t('ل.س'));

  return (
    <Card style={styles.rowCard}>
       <View style={[styles.rowCardInner, { flexDirection: isRTL ? 'row-reverse' : 'row', alignItems: 'center', justifyContent: 'space-between', width: '100%' }]}>
          <View style={[styles.rowInfo, { alignItems: isRTL ? 'flex-end' : 'flex-start' }]}>
             <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap', justifyContent: isRTL ? 'flex-end' : 'flex-start' }}>
                <Text style={[styles.rowName, { textAlign: isRTL ? 'right' : 'left' }]}>{material.name}</Text>
                {material.isAvailable === false && (
                   <View style={styles.unavailableBadge}>
                      <Text style={styles.unavailableBadgeText}>{t('غير متوفر')}</Text>
                   </View>
                )}
             </View>
             
             <View style={{ gap: 6, marginTop: 8, width: '100%', alignItems: isRTL ? 'flex-end' : 'flex-start' }}>
                {material.company ? (
                   <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', alignItems: 'center', gap: 6 }}>
                      <Tag size={12} color="#64748B" />
                      <Text style={{ fontSize: 11, color: '#64748B', fontWeight: '700', textAlign: isRTL ? 'right' : 'left' }}>{t('الشركة')}: <Text style={{ color: '#475569', fontWeight: '800' }}>{material.company}</Text></Text>
                   </View>
                ) : null}
                {material.category ? (
                   <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', alignItems: 'center', gap: 6 }}>
                      <LayoutGrid size={12} color="#64748B" />
                      <Text style={{ fontSize: 11, color: '#64748B', fontWeight: '700', textAlign: isRTL ? 'right' : 'left' }}>{t('التصنيف')}: <Text style={{ color: '#475569', fontWeight: '800' }}>{material.category}</Text></Text>
                   </View>
                ) : null}
                {material.size ? (
                   <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', alignItems: 'center', gap: 6 }}>
                      <Info size={12} color="#64748B" />
                      <Text style={{ fontSize: 11, color: '#64748B', fontWeight: '700', textAlign: isRTL ? 'right' : 'left' }}>{t('الحجم')}: <Text style={{ color: '#475569', fontWeight: '800' }}>{material.size}</Text></Text>
                   </View>
                ) : null}
                {material.color ? (
                   <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', alignItems: 'center', gap: 6 }}>
                      <Sparkles size={12} color="#64748B" />
                      <Text style={{ fontSize: 11, color: '#64748B', fontWeight: '700', textAlign: isRTL ? 'right' : 'left' }}>{t('اللون')}: <Text style={{ color: '#475569', fontWeight: '800' }}>{material.color}</Text></Text>
                   </View>
                ) : null}
             </View>

             <Text style={[styles.rowPrice, { textAlign: isRTL ? 'right' : 'left', marginTop: 10 }]}>{material.price.toLocaleString()} {currencyCode}</Text>
          </View>
          <View style={styles.rowActions}>
             {isOwner ? (
                <View style={{ alignItems: isRTL ? 'flex-start' : 'flex-end', gap: 8 }}>
                   <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', alignItems: 'center', gap: 8 }}>
                      <TouchableOpacity 
                        onPress={onEdit} 
                        hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                        style={{
                          width: 46,
                          height: 46,
                          borderRadius: 12,
                          backgroundColor: '#EFF6FF',
                          alignItems: 'center',
                          justifyContent: 'center',
                          borderWidth: 1,
                          borderColor: '#BFDBFE'
                        }}
                      >
                         <Edit2 size={18} color="#2563EB" />
                      </TouchableOpacity>
                      <TouchableOpacity 
                        onPress={onRemove} 
                        hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                        style={{ 
                          width: 46, 
                          height: 46, 
                          borderRadius: 12, 
                          backgroundColor: '#FFF1F2', 
                          alignItems: 'center', 
                          justifyContent: 'center',
                          borderWidth: 1,
                          borderColor: '#FCA5A5'
                        }}
                      >
                         <Trash2 size={18} color="#EF4444" />
                      </TouchableOpacity>
                   </View>
                   <TouchableOpacity 
                     onPress={() => onToggleAvailability(material.id, material.isAvailable ?? true)} 
                     style={[
                       styles.rowToggle, 
                       material.isAvailable === false ? styles.rowToggleUnavailable : styles.rowToggleAvailable,
                       { paddingHorizontal: 10, paddingVertical: 6, minWidth: 110, alignItems: 'center', justifyContent: 'center' }
                     ]}
                   >
                     <Text style={[styles.rowToggleText, material.isAvailable === false ? styles.rowToggleTextUnavailable : styles.rowToggleTextAvailable, { fontSize: 11 }]}>
                        {material.isAvailable === false ? t('إعادة توفير') : t('تعيين كغير متوفر')}
                     </Text>
                   </TouchableOpacity>
                </View>
             ) : material.isAvailable === false ? (
                <View style={styles.doctorUnavailableLabel}>
                   <Text style={styles.doctorUnavailableLabelText}>{t('غير متوفر حالياً')}</Text>
                </View>
             ) : (
                <View style={[styles.rowStepper, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
                   {quantity > 0 ? (
                     <>
                       <TouchableOpacity onPress={onAdd} style={styles.rowStepBtn}><Plus size={14} color="#4F46E5" /></TouchableOpacity>
                       <Text style={styles.rowQty}>{quantity}</Text>
                       <TouchableOpacity onPress={onSub} style={styles.rowStepBtn}><Minus size={14} color="#94A3B8" /></TouchableOpacity>
                     </>
                   ) : (
                     <TouchableOpacity onPress={onAdd} style={styles.rowAddBtn}>
                       <Plus size={18} color="white" />
                     </TouchableOpacity>
                   )}
                </View>
             )}
          </View>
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
  refreshButton: { 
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
  content: { padding: 24 },
  tabContainer: { flexDirection: 'row-reverse', backgroundColor: '#F1F5F9', borderRadius: 16, padding: 4, marginBottom: 20 },
  tab: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: 12 },
  activeTab: { backgroundColor: 'white', shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 4, elevation: 2 },
  tabText: { fontSize: 12, fontWeight: '700', color: '#64748B' },
  activeTabText: { color: '#4F46E5', fontWeight: '900' },
  searchInput: { marginBottom: 16 },
  warehouseDetailsCard: { padding: 16, marginBottom: 16, backgroundColor: '#EEF2FF', borderWidth: 0 },
  warehouseDetailsInfo: { flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 12, marginBottom: 8 },
  detailItem: { flexDirection: 'row-reverse', alignItems: 'center', gap: 4, backgroundColor: 'white', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  detailText: { fontSize: 11, fontWeight: '700', color: '#334155' },
  warehouseAbout: { fontSize: 12, fontWeight: '900', color: '#4F46E5', textAlign: 'right' },
  ratingSection: { paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.2)', marginBottom: 16, alignItems: 'center' },
  ratingLabel: { fontSize: 12, fontWeight: '900', color: '#4F46E5', marginBottom: 8 },
  starsContainer: { flexDirection: 'row-reverse', gap: 12 },
  starBtn: { padding: 4 },
  ratingActions: { flexDirection: 'row-reverse', gap: 12, marginTop: 16, width: '100%', justifyContent: 'center' },
  ratingActionBtn: { paddingHorizontal: 20, paddingVertical: 8, borderRadius: 10, minWidth: 80, alignItems: 'center', justifyContent: 'center' },
  ratingCancelBtn: { backgroundColor: '#F1F5F9' },
  ratingSubmitBtn: { backgroundColor: '#4F46E5' },
  ratingCancelText: { fontSize: 12, fontWeight: '900', color: '#64748B' },
  ratingSubmitText: { fontSize: 13, fontWeight: '900', color: 'white' },
  row: { flexDirection: 'row-reverse', alignItems: 'center' },
  ratingRowMini: { flexDirection: 'row-reverse', alignItems: 'center', gap: 4, backgroundColor: 'rgba(245, 158, 11, 0.1)', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 },
  ratingTextMini: { fontSize: 10, fontWeight: '900', color: '#B45309' },
  orderSuccessCard: { padding: 16, backgroundColor: '#ECFDF5', borderColor: '#D1FAE5', marginBottom: 16, flexDirection: 'row-reverse', alignItems: 'center', gap: 12 },
  orderSuccessIconContainer: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#10B981', alignItems: 'center', justifyContent: 'center' },
  orderSuccessText: { flex: 1, fontSize: 13, fontWeight: '700', color: '#047857', textAlign: 'right' },
  warehousesList: { gap: 16 },
  ordersList: { gap: 16 },
  orderCard: { padding: 20 },
  orderHeader: { flexDirection: 'row-reverse', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  orderWarehouse: { fontSize: 16, fontWeight: '900', color: '#0F172A' },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  statusText: { fontSize: 10, fontWeight: '900' },
  orderContact: { flexDirection: 'row-reverse', alignItems: 'center', gap: 6, marginBottom: 12 },
  orderContactText: { fontSize: 12, color: '#64748B', fontWeight: '700' },
  orderItems: { gap: 4, marginBottom: 16, backgroundColor: '#F8FAFC', padding: 12, borderRadius: 12 },
  orderItemText: { fontSize: 13, color: '#475569', fontWeight: '700', textAlign: 'right' },
  orderFooter: { flexDirection: 'row-reverse', justifyContent: 'space-between', alignItems: 'center', borderTopWidth: 1, borderTopColor: '#F1F5F9', paddingTop: 12 },
  orderDate: { fontSize: 11, color: '#94A3B8', fontWeight: '700' },
  orderTotal: { fontSize: 15, fontWeight: '900', color: '#4F46E5' },
  warehouseCard: { padding: 20 },
  warehouseHeader: { flexDirection: 'row-reverse', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  warehouseName: { fontSize: 18, fontWeight: '900', color: '#0F172A' },
  warehouseBadge: { backgroundColor: '#F1F5F9', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  warehouseBadgeText: { fontSize: 9, fontWeight: '900', color: '#64748B' },
  warehouseDetails: { gap: 8, marginBottom: 16 },
  warehouseDetailItem: { flexDirection: 'row-reverse', alignItems: 'center', gap: 8 },
  warehouseDetailText: { fontSize: 12, color: '#64748B', fontWeight: '700' },
  warehouseFooter: { flexDirection: 'row-reverse', alignItems: 'center', gap: 4, borderTopWidth: 1, borderTopColor: '#F1F5F9', paddingTop: 12 },
  browseAction: { fontSize: 13, fontWeight: '900', color: '#4F46E5' },
  materialsList: { gap: 12 },
  rowCard: { flexDirection: 'row-reverse', padding: 16, alignItems: 'center' },
  rowCardInner: { flex: 1 },
  rowInfo: { flex: 1, alignItems: 'flex-end' },
  rowName: { fontSize: 15, fontWeight: '900', color: '#0F172A' },
  rowSub: { fontSize: 11, fontWeight: '700', color: '#94A3B8', marginTop: 2 },
  rowPrice: { fontSize: 13, fontWeight: '900', color: '#4F46E5', marginTop: 4 },
  rowActions: { marginLeft: 16 },
  rowDelete: { width: 44, height: 44, borderRadius: 12, backgroundColor: '#FFF1F2', alignItems: 'center', justifyContent: 'center' },
  rowStepper: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  rowStepBtn: { width: 28, height: 28, borderRadius: 8, backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#F1F5F9', alignItems: 'center', justifyContent: 'center' },
  rowQty: { fontSize: 13, fontWeight: '900', color: '#0F172A' },
  rowAddBtn: { width: 44, height: 44, borderRadius: 12, backgroundColor: '#0F172A', alignItems: 'center', justifyContent: 'center' },
  emptyContainer: { padding: 60, alignItems: 'center' },
  emptyText: { color: '#CBD5E1', fontWeight: '700', marginTop: 12 },
  cartBar: { position: 'absolute', bottom: 24, left: 24, right: 24 },
  cartButton: { height: 64, backgroundColor: '#0F172A', borderRadius: 20, flexDirection: 'row-reverse', overflow: 'hidden' },
  cartMain: { flex: 1, flexDirection: 'row-reverse', alignItems: 'center', paddingHorizontal: 20, gap: 12 },
  cartBadge: { width: 28, height: 28, borderRadius: 14, backgroundColor: '#4F46E5', alignItems: 'center', justifyContent: 'center' },
  cartBadgeText: { color: 'white', fontSize: 12, fontWeight: '900' },
  cartTotal: { color: 'white', fontWeight: '900', fontSize: 16 },
  cartAction: { backgroundColor: '#4F46E5', width: 120, height: '100%', alignItems: 'center', justifyContent: 'center', flexDirection: 'row-reverse', gap: 8 },
  cartActionText: { color: 'white', fontWeight: '900', fontSize: 14 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.7)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: 'white', padding: 24, borderTopLeftRadius: 32, borderTopRightRadius: 32, shadowColor: '#000', shadowOffset: { width: 0, height: -10 }, shadowOpacity: 0.1, shadowRadius: 20, elevation: 10 },
  modalHeader: { flexDirection: 'row-reverse', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24, paddingBottom: 16, borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
  modalTitle: { fontSize: 20, fontWeight: '900', color: '#0F172A' },
  checkoutItem: { flexDirection: 'row-reverse', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: '#F8FAFC' },
  checkoutItemInfo: { alignItems: 'flex-end', flex: 1, marginRight: 12 },
  checkoutItemName: { fontSize: 14, fontWeight: '900', color: '#0F172A' },
  checkoutItemPrice: { fontSize: 12, color: '#4F46E5', fontWeight: '900', marginTop: 3 },
  checkoutStepper: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F8FAFC', padding: 4, borderRadius: 12, borderWidth: 1, borderColor: '#F1F5F9' },
  checkoutStepBtn: { width: 32, height: 32, borderRadius: 8, backgroundColor: 'white', alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 2, elevation: 1 },
  checkoutQty: { width: 30, textAlign: 'center', fontSize: 14, fontWeight: '900', color: '#0F172A' },
  checkoutFooter: { marginTop: 20, borderTopWidth: 2, borderTopColor: '#F8FAFC', paddingTop: 20 },
  checkoutTotalRow: { flexDirection: 'row-reverse', justifyContent: 'space-between', alignItems: 'center' },
  checkoutTotalLabel: { fontSize: 16, fontWeight: '900', color: '#0F172A' },
  checkoutTotalValue: { fontSize: 20, fontWeight: '900', color: '#4F46E5' },
  currencySelector: { marginBottom: 16 },
  inputLabel: { fontSize: 13, fontWeight: '800', color: '#64748B', marginBottom: 8, textAlign: 'right' },
  currencyOptions: { flexDirection: 'row-reverse', gap: 8 },
  currencyBtn: { flex: 1, height: 44, borderRadius: 12, backgroundColor: '#F8FAFC', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#E2E8F0' },
  activeCurrencyBtn: { backgroundColor: '#4F46E5', borderColor: '#4F46E5' },
  currencyBtnText: { fontSize: 12, fontWeight: '700', color: '#64748B' },
  activeCurrencyBtnText: { color: 'white', fontWeight: '900' },
  unavailableBadge: { backgroundColor: '#FEE2E2', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6, borderWidth: 1, borderColor: '#FCA5A5' },
  unavailableBadgeText: { fontSize: 10, color: '#DC2626', fontWeight: '900' },
  rowToggle: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8, borderWidth: 1 },
  rowToggleUnavailable: { backgroundColor: '#EEF2FF', borderColor: '#C7D2FE' },
  rowToggleAvailable: { backgroundColor: '#FFF1F2', borderColor: '#FECDD3' },
  rowToggleText: { fontSize: 11, fontWeight: '800' },
  rowToggleTextUnavailable: { color: '#4F46E5' },
  rowToggleTextAvailable: { color: '#EF4444' },
  doctorUnavailableLabel: { backgroundColor: '#F1F5F9', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 },
  doctorUnavailableLabelText: { fontSize: 11, color: '#94A3B8', fontWeight: '800' },
  modalBg: { flex: 1, backgroundColor: '#F8FAFC' },
  pickerOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'center', padding: 24 },
  pickerContent: { padding: 24, maxHeight: '80%' },
  pickerHeader: { flexDirection: 'row-reverse', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  pickerTitle: { fontSize: 16, fontWeight: '900', color: '#0F172A' },
  pickerSearch: { flexDirection: 'row-reverse', alignItems: 'center', gap: 8, backgroundColor: '#F1F5F9', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12, marginBottom: 16 },
  pickerSearchInput: { flex: 1, textAlign: 'right', fontSize: 13, fontWeight: '700' },
  pickerItem: { flexDirection: 'row-reverse', justifyContent: 'space-between', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
  pickerItemName: { fontSize: 14, fontWeight: '700', color: '#334155' },
});
