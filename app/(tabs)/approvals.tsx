import React, { useState, useEffect, useCallback } from 'react';
import { useRouter, Redirect } from 'expo-router';
import { useIsFocused } from '@react-navigation/native';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator, SafeAreaView, StatusBar, Alert, StyleSheet, Platform, RefreshControl, Image, Modal, useWindowDimensions } from 'react-native';
import { ShieldCheck, Check, X, Phone, Mail, BadgeHelp, Sparkles, LayoutGrid, Users, Package, ShoppingCart, BarChart2, Star, Clock, Calendar, Plus, Trash2, Camera, User as UserIcon, ZoomIn, ZoomOut, Download, RefreshCw } from 'lucide-react-native';
import { collection, query, where, onSnapshot, doc, updateDoc, deleteDoc, getDocs, limit, orderBy, getCountFromServer } from 'firebase/firestore';
import { db } from '../../services/firebase';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useTranslation } from '../../utils/translations';
import { handleFirestoreError, OperationType } from '../../services/error_handler';
import { Card, Button, Input } from '../../components/UI';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';

export default function HomeScreen() {
  const { user, profile, language } = useAuth();
  const { t, isRTL } = useTranslation(language);
  const { width, height } = useWindowDimensions();
  const isFocused = useIsFocused();
  const { colors, isDark } = useTheme();

  // Dynamic RTL/LTR style overrides for approvals / control panel screen
  const dir = isRTL ? 'row-reverse' : 'row';
  (styles as any).header = { ...(styles as any).header, flexDirection: dir };
  (styles as any).welcomeText = { ...(styles as any).welcomeText, textAlign: isRTL ? 'right' : 'left' };
  (styles as any).statsGrid = { ...(styles as any).statsGrid, flexDirection: dir };
  (styles as any).activityTitle = { ...(styles as any).activityTitle, textAlign: isRTL ? 'right' : 'left' };
  (styles as any).activityItem = { ...(styles as any).activityItem, flexDirection: dir };
  (styles as any).dashboardCardHeader = { ...(styles as any).dashboardCardHeader, flexDirection: dir };
  (styles as any).dashboardCardText = { ...(styles as any).dashboardCardText, textAlign: isRTL ? 'right' : 'left' };
  (styles as any).userHeader = { ...(styles as any).userHeader, flexDirection: dir };
  (styles as any).userName = { ...(styles as any).userName, textAlign: isRTL ? 'right' : 'left' };
  (styles as any).detailRow = { ...(styles as any).detailRow, flexDirection: dir };
  (styles as any).detailText = { ...(styles as any).detailText, textAlign: isRTL ? 'right' : 'left' };
  (styles as any).certPreviewBtn = { ...(styles as any).certPreviewBtn, flexDirection: dir };
  (styles as any).actionsRow = { ...(styles as any).actionsRow, flexDirection: dir };
  (styles as any).apptCard = { ...(styles as any).apptCard, flexDirection: dir };
  (styles as any).apptTimeRow = { ...(styles as any).apptTimeRow, flexDirection: dir };
  (styles as any).modalHeader = { ...(styles as any).modalHeader, flexDirection: dir };

  // Safely apply dynamic theme colors to the styles object inside HomeScreen
  if ((styles as any).container) (styles as any).container = { ...(styles as any).container, backgroundColor: colors.background };
  if ((styles as any).loadingContainer) (styles as any).loadingContainer = { ...(styles as any).loadingContainer, backgroundColor: colors.background };
  if ((styles as any).appBar) {
    (styles as any).appBar = {
      ...(styles as any).appBar,
      backgroundColor: colors.surface,
      borderBottomColor: colors.border
    };
  }
  if ((styles as any).iconContainer) {
    (styles as any).iconContainer = {
      ...(styles as any).iconContainer,
      backgroundColor: colors.inputBackground,
      borderColor: colors.border
    };
  }
  if ((styles as any).headerTitle) (styles as any).headerTitle = { ...(styles as any).headerTitle, color: colors.text };
  if ((styles as any).headerSubtitle) (styles as any).headerSubtitle = { ...(styles as any).headerSubtitle, color: colors.textSecondary };
  if ((styles as any).welcomeText) (styles as any).welcomeText = { ...(styles as any).welcomeText, color: colors.text };
  if ((styles as any).statCard) {
    (styles as any).statCard = {
      ...(styles as any).statCard,
      backgroundColor: colors.surface,
    };
  }
  if ((styles as any).statValue) (styles as any).statValue = { ...(styles as any).statValue, color: colors.text };
  if ((styles as any).statLabel) (styles as any).statLabel = { ...(styles as any).statLabel, color: colors.textSecondary };
  if ((styles as any).activityTitle) (styles as any).activityTitle = { ...(styles as any).activityTitle, color: colors.text };
  if ((styles as any).activityItem) {
    (styles as any).activityItem = {
      ...(styles as any).activityItem,
      backgroundColor: colors.surface,
    };
  }
  if ((styles as any).actText) (styles as any).actText = { ...(styles as any).actText, color: colors.text };
  if ((styles as any).actTime) (styles as any).actTime = { ...(styles as any).actTime, color: colors.textSecondary };
  if ((styles as any).dashboardCard) {
    (styles as any).dashboardCard = {
      ...(styles as any).dashboardCard,
      backgroundColor: colors.surface,
    };
  }
  if ((styles as any).dashboardCardTitle) (styles as any).dashboardCardTitle = { ...(styles as any).dashboardCardTitle, color: colors.text };
  if ((styles as any).dashboardCardText) (styles as any).dashboardCardText = { ...(styles as any).dashboardCardText, color: colors.textSecondary };
  if ((styles as any).approvalCard) {
    (styles as any).approvalCard = {
      ...(styles as any).approvalCard,
      backgroundColor: colors.surface,
    };
  }
  if ((styles as any).userName) (styles as any).userName = { ...(styles as any).userName, color: colors.text };
  if ((styles as any).roleBadge) (styles as any).roleBadge = { ...(styles as any).roleBadge, backgroundColor: colors.primaryLight };
  if ((styles as any).roleText) (styles as any).roleText = { ...(styles as any).roleText, color: colors.primary };
  if ((styles as any).avatar) (styles as any).avatar = { ...(styles as any).avatar, backgroundColor: colors.inputBackground };
  if ((styles as any).detailRow) {
    (styles as any).detailRow = {
      ...(styles as any).detailRow,
      backgroundColor: colors.inputBackground,
    };
  }
  if ((styles as any).detailText) (styles as any).detailText = { ...(styles as any).detailText, color: colors.text };
  if ((styles as any).certPreviewBtn) (styles as any).certPreviewBtn = { ...(styles as any).certPreviewBtn, backgroundColor: colors.primaryLight };
  if ((styles as any).certPreviewText) (styles as any).certPreviewText = { ...(styles as any).certPreviewText, color: colors.primary };
  if ((styles as any).imageSection) {
    (styles as any).imageSection = {
      ...(styles as any).imageSection,
      backgroundColor: colors.inputBackground,
      borderColor: colors.border
    };
  }
  if ((styles as any).imageSectionTitle) (styles as any).imageSectionTitle = { ...(styles as any).imageSectionTitle, color: colors.textSecondary };
  if ((styles as any).certBtnInline) {
    (styles as any).certBtnInline = {
      ...(styles as any).certBtnInline,
      backgroundColor: colors.inputBackground,
      borderColor: colors.border
    };
  }
  if ((styles as any).certBtnInlineText) (styles as any).certBtnInlineText = { ...(styles as any).certBtnInlineText, color: colors.text };
  if ((styles as any).rejectButton) {
    (styles as any).rejectButton = {
      ...(styles as any).rejectButton,
      backgroundColor: isDark ? '#450a0a' : '#FFF1F2',
      borderColor: isDark ? '#f87171' : '#FFE4E6'
    };
  }
  if ((styles as any).emptyText) (styles as any).emptyText = { ...(styles as any).emptyText, color: colors.textSecondary };
  if ((styles as any).apptCard) {
    (styles as any).apptCard = {
      ...(styles as any).apptCard,
      backgroundColor: colors.surface,
    };
  }
  if ((styles as any).apptName) (styles as any).apptName = { ...(styles as any).apptName, color: colors.text };
  if ((styles as any).apptTask) (styles as any).apptTask = { ...(styles as any).apptTask, color: colors.textSecondary };
  if ((styles as any).apptTimeText) (styles as any).apptTimeText = { ...(styles as any).apptTimeText, color: colors.textSecondary };
  if ((styles as any).deleteApptBtn) (styles as any).deleteApptBtn = { ...(styles as any).deleteApptBtn, backgroundColor: isDark ? '#450a0a' : '#FFF1F2' };
  if ((styles as any).modalContent) {
    (styles as any).modalContent = {
      ...(styles as any).modalContent,
      backgroundColor: colors.surface,
    };
  }
  if ((styles as any).modalTitle) (styles as any).modalTitle = { ...(styles as any).modalTitle, color: colors.text };
  if ((styles as any).noCertWarningBox) {
    (styles as any).noCertWarningBox = {
      ...(styles as any).noCertWarningBox,
      backgroundColor: isDark ? '#78350f' : '#FFFBEB',
      borderColor: isDark ? '#d97706' : '#FDE68A'
    };
  }
  if ((styles as any).noCertText) (styles as any).noCertText = { ...(styles as any).noCertText, color: colors.warning };
  if ((styles as any).uploadCertBtn) {
    (styles as any).uploadCertBtn = {
      ...(styles as any).uploadCertBtn,
      backgroundColor: colors.warning,
      shadowColor: colors.warning
    };
  }

  const router = useRouter();
  const [usersToApprove, setUsersToApprove] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [stats, setStats] = useState<any>({});
  const [localAppointments, setLocalAppointments] = useState<any[]>([]);
  const [activities, setActivities] = useState<any[]>([]);
  const [selectedCertificate, setSelectedCertificate] = useState<string | null>(null);
  const [selectedUserIdForCert, setSelectedUserIdForCert] = useState<string | null>(null);
  const [zoomScale, setZoomScale] = useState(1);

  const saveImageToDevice = async (url: string) => {
    try {
      if (Platform.OS === 'web') {
        const response = await fetch(url);
        const blob = await response.blob();
        const blobUrl = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = blobUrl;
        link.download = `certificate_${selectedUserIdForCert || 'doc'}.jpg`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.URL.revokeObjectURL(blobUrl);
        Alert.alert(t('تم الحفظ'), t('تم حفظ الصورة وتحميلها بنجاح'));
      } else {
        const FileSystem = require('expo-file-system');
        const Sharing = require('expo-sharing');
        const MediaLibrary = require('expo-media-library');

        let localUri = '';
        if (url.startsWith('data:')) {
          const parts = url.split(';base64,');
          const mimeType = parts[0].split(':')[1] || 'image/jpeg';
          const format = mimeType.split('/')[1] || 'jpg';
          const base64Data = parts[1];
          const filename = `certificate_${selectedUserIdForCert || 'doc'}_${Date.now()}.${format}`;
          localUri = `${FileSystem.cacheDirectory}${filename}`;
          await FileSystem.writeAsStringAsync(localUri, base64Data, {
            encoding: FileSystem.EncodingType.Base64,
          });
        } else {
          const extension = url.split('.').pop()?.split('?')[0] || 'jpg';
          const filename = `certificate_${selectedUserIdForCert || 'doc'}_${Date.now()}.${extension}`;
          localUri = `${FileSystem.cacheDirectory}${filename}`;
          const downloadResult = await FileSystem.downloadAsync(url, localUri);
          localUri = downloadResult.uri;
        }

        // Try saving directly to media library first!
        const { status } = await MediaLibrary.requestPermissionsAsync();
        if (status === 'granted') {
          await MediaLibrary.saveToLibraryAsync(localUri);
          Alert.alert(
            language === 'ar' ? 'تم الحفظ بنجاح' : 'Saved Successfully',
            language === 'ar' 
              ? 'تم حفظ صورة الشهادة في ألبوم الصور الخاص بك على الجهاز بنجاح!' 
              : 'The certificate image has been saved to your photo album successfully!'
          );
        } else {
          // If permission is not granted, fallback to opening sharing sheet with real file
          if (await Sharing.isAvailableAsync()) {
            await Sharing.shareAsync(localUri, {
              dialogTitle: language === 'ar' ? 'تحميل وحفظ الشهادة' : 'Download and Save Certificate'
            });
          } else {
            Alert.alert(
              language === 'ar' ? 'خطأ' : 'Error',
              language === 'ar' ? 'المشاركة غير مدعومة على هذا الجهاز' : 'Sharing is not supported on this device'
            );
          }
        }
      }
    } catch (error) {
      console.error('Error saving image:', error);
      Alert.alert(
        language === 'ar' ? 'خطأ في الحفظ' : 'Save Error',
        language === 'ar' 
          ? 'فشل خيار التحميل المباشر للجهاز، جاري محاولة فتح الرابط.' 
          : 'Failed to download, opening URL...'
      );
      try {
        const { Linking } = require('react-native');
        Linking.openURL(url);
      } catch (linkError) {
        console.error('Linking error:', linkError);
      }
    }
  };

  const handleDeleteCertificate = async (userId: string) => {
    Alert.alert(
      t('تأكيد الحذف'),
      t('هل أنت متأكد من حذف صورة الشهادة المرفقة من الفايربيز بشكل نهائي لتوفير المساحة؟'),
      [
        { text: t('إلغاء'), style: 'cancel' },
        {
          text: t('حذف'),
          style: 'destructive',
          onPress: async () => {
            try {
              await updateDoc(doc(db, 'users', userId), {
                certificateUrl: ''
              });
              Alert.alert(t('تم الحذف'), t('تم حذف صورة الشهادة بنجاح وتفريغ مساحة الفايربيز'));
              setSelectedCertificate(null);
              setSelectedUserIdForCert(null);
              setZoomScale(1);
              loadData();
            } catch (error) {
              handleFirestoreError(error, OperationType.WRITE, `users/${userId}`);
            }
          }
        }
      ]
    );
  };

  const handleAttachCertificate = async (userId: string) => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(t('صلاحية مرفوضة'), t('يرجى منح صلاحية الوصول لمعرض الصور لإرفاق الشهادة.'));
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        quality: 0.5,
        base64: true,
      });

      if (!result.canceled && result.assets && result.assets[0]?.base64) {
        const base64Url = `data:image/jpeg;base64,${result.assets[0].base64}`;
        await updateDoc(doc(db, 'users', userId), {
          certificateUrl: base64Url,
          profileImage: base64Url
        });
        Alert.alert(t('تم بنجاح'), t('تم حفظ صورة الشهادة وتحديث ملف الطبيب بنجاح'));
        loadData();
      }
    } catch (error) {
      console.error('Error uploading certificate:', error);
      Alert.alert(t('خطأ'), t('فشل تحميل وإرفاق صورة الشهادة'));
    }
  };

  const loadData = useCallback(async () => {
    if (!user || !profile) return;

    if (profile.role === 'super_admin' || profile.role === 'admin') {
      let q;
      if (profile.role === 'super_admin') {
        q = query(collection(db, 'users'), where('isApproved', '==', false), where('role', '==', 'admin'));
      } else {
        q = query(collection(db, 'users'), where('isApproved', '==', false), where('role', 'in', ['doctor', 'warehouse']));
      }
      const snapshot = await getDocs(q);
      const mapped = snapshot.docs.map(d => ({ id: d.id, ...(d.data() as any) }));
      setUsersToApprove(mapped.filter((u: any) => u.isRejected !== true && !u.approvedBy));
    } else if (profile.role === 'warehouse') {
      const itemsCountSnap = await getCountFromServer(query(collection(db, 'materials'), where('warehouseId', '==', profile.uid)));
      const ordersCountSnap = await getCountFromServer(query(collection(db, 'orders'), where('warehouseId', '==', profile.uid)));
      setStats({
        items: itemsCountSnap.data().count,
        orders: ordersCountSnap.data().count,
      });
      // Get only the 5 most recent orders for activities
      const recentOrdersSnap = await getDocs(query(
        collection(db, 'orders'), 
        where('warehouseId', '==', profile.uid), 
        orderBy('createdAt', 'desc'),
        limit(5)
      ));
      // Mock recent activities for warehouse
      setActivities(recentOrdersSnap.docs.map(d => ({
        id: d.id,
        text: `${t('طلب جديد بقيمة ')}${d.data().total?.toLocaleString()} ${t('ل.س')}`,
        time: new Date(d.data().createdAt).toLocaleTimeString(language === 'ar' ? 'ar-SY' : 'en-US', { hour: '2-digit', minute: '2-digit' }),
        icon: ShoppingCart,
        color: '#4F46E5'
      })));
    } else if (profile.role === 'doctor') {
      try {
        const stored = await AsyncStorage.getItem(`appts_${profile.uid}`);
        if (stored) setLocalAppointments(JSON.parse(stored));
      } catch (e) { console.error(e); }
    }
    setLoading(false);
    setRefreshing(false);
  }, [user, profile]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    const backAction = () => {
      if (!isFocused) return false;

      if (selectedCertificate) {
        setSelectedCertificate(null);
        return true;
      }
      if (Platform.OS !== 'web') {
        const { BackHandler } = require('react-native');
        BackHandler.exitApp();
        return true;
      }
      return false;
    };
    if (Platform.OS !== 'web') {
      const { BackHandler } = require('react-native');
      const backHandler = BackHandler.addEventListener('hardwareBackPress', backAction);
      return () => backHandler.remove();
    }
  }, [selectedCertificate, isFocused]);

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  const handleAction = async (uid: string, action: 'approve' | 'reject') => {
    setActionLoading(uid);
    try {
      if (action === 'approve') {
        await updateDoc(doc(db, 'users', uid), { 
          isApproved: true,
          approvedBy: profile?.uid,
          isRejected: false,
          rejectedBy: null,
          rejectedByName: null,
          rejectedAt: null
        });
        Alert.alert(t('تم التفعيل'), t('تمت الموافقة على الحساب وتفعيله بنجاح'));
      } else {
        await updateDoc(doc(db, 'users', uid), {
          isApproved: false,
          isRejected: true,
          rejectedBy: profile?.uid,
          rejectedByName: profile?.fullName || 'مشرف',
          rejectedAt: Date.now()
        });
        Alert.alert(t('تم الرفض'), t('تم رفض طلب العضوية وحفظه كطلب مرفوض'));
      }
      loadData();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${uid}`);
    } finally {
      setActionLoading(null);
    }
  };

  if (loading && !refreshing) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#4F46E5" />
      </View>
    );
  }

  // Doctor Landing: Redirect to Home (Appointments)
  if (profile?.role === 'doctor') {
    return <Redirect href="/" />;
  }

  // Admin / Super Admin View
  if (profile?.role === 'admin' || profile?.role === 'super_admin') {
    return (
      <View style={styles.container}>
        <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} backgroundColor={colors.background} />
        <SafeAreaView style={styles.appBar}>
          <View style={[styles.header, { flexDirection: isRTL ? 'row-reverse' : 'row', justifyContent: 'flex-start', gap: 12 }]}>
            <View style={styles.iconContainer}>
               <ShieldCheck size={20} color={colors.primary} />
            </View>
            <View style={[styles.headerTitleContainer, { alignItems: isRTL ? 'flex-end' : 'flex-start' }]}>
              <Text style={styles.headerTitle}>{t('approvals')}</Text>
              <Text style={styles.headerSubtitle}>{profile?.role === 'super_admin' ? 'System Control' : 'Access Control'}</Text>
            </View>
          </View>
        </SafeAreaView>

        <ScrollView 
          style={styles.flex1} 
          showsVerticalScrollIndicator={false} 
          contentContainerStyle={styles.scrollContent}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#4F46E5']} />}
        >
          <View style={styles.content}>
            <View style={styles.listContainer}>
              {usersToApprove.length === 0 && (
                <View style={styles.emptyState}>
                  <ShieldCheck size={40} color="#CBD5E1" />
                  <Text style={styles.emptyText}>{t('لا يوجد طلبات جديدة حالياً')}</Text>
                </View>
              )}
              {usersToApprove.map(u => (
                <Card key={u.id} style={styles.approvalCard}>
                   <View style={[styles.userHeader, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
                      <View style={[styles.userBrand, { alignItems: isRTL ? 'flex-end' : 'flex-start' }]}>
                        <Text style={[styles.userName, { textAlign: isRTL ? 'right' : 'left' }]}>{u.fullName}</Text>
                        <View style={styles.roleBadge}>
                           <Text style={styles.roleText}>
                             {u.role === 'admin' ? t('مدير نظام') : u.role === 'doctor' ? t('طبيب') : t('مستودع')}
                           </Text>
                        </View>
                      </View>
                      <View style={styles.avatar}>
                        <UserIcon size={24} color="#4F46E5" />
                      </View>
                   </View>
                   
                   <View style={styles.detailsList}>
                      <DetailRow icon={Phone} text={u.phone} color="#10B981" isRTL={isRTL} />
                      <DetailRow icon={Mail} text={u.email} color="#6366F1" isRTL={isRTL} />
                      {u.role === 'doctor' && (
                        <View style={styles.imageSection}>
                          <Text style={[styles.imageSectionTitle, { textAlign: isRTL ? 'right' : 'left' }]}>
                            {language === 'ar' ? 'صورة الشهادة الجامعية / المهنية:' : 'Attached Certificate Diploma:'}
                          </Text>
                          {u.certificateUrl ? (
                            <>
                              <TouchableOpacity 
                                activeOpacity={0.8}
                                onPress={() => {
                                  setSelectedCertificate(u.certificateUrl);
                                  setSelectedUserIdForCert(u.id);
                                  setZoomScale(1);
                                }}
                                style={styles.thumbnailContainer}
                              >
                                <Image source={{ uri: u.certificateUrl }} style={styles.thumbnailImage} resizeMode="cover" />
                                <View style={styles.thumbnailBadge}>
                                  <ZoomIn size={14} color="white" />
                                  <Text style={styles.thumbnailBadgeText}>
                                    {language === 'ar' ? 'اضغط للمعاينة الكاملة والتكبير' : 'Tap to expand & zoom'}
                                  </Text>
                                </View>
                              </TouchableOpacity>
                              
                              <View style={[styles.certActionsInline, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
                                <TouchableOpacity 
                                  style={[styles.certBtnInline, styles.certSaveBtn]} 
                                  onPress={() => {
                                    setSelectedUserIdForCert(u.id);
                                    saveImageToDevice(u.certificateUrl);
                                  }}
                                >
                                  <Download size={14} color="#4F46E5" />
                                  <Text style={styles.certBtnInlineText}>{language === 'ar' ? 'حفظ للجهاز' : 'Save'}</Text>
                                </TouchableOpacity>
                                
                                <TouchableOpacity 
                                  style={[styles.certBtnInline, styles.certDeleteBtn]} 
                                  onPress={() => handleDeleteCertificate(u.id)}
                                >
                                  <Trash2 size={14} color="#E11D48" />
                                  <Text style={[styles.certBtnInlineText, { color: '#E11D48' }]}>
                                    {language === 'ar' ? 'حذف الصورة' : 'Delete'}
                                  </Text>
                                </TouchableOpacity>
                              </View>
                            </>
                          ) : (
                            <View style={styles.noCertWarningBox}>
                              <Camera size={24} color="#D97706" style={{ marginBottom: 8 }} />
                              <Text style={styles.noCertText}>
                                {language === 'ar' ? 'تحذير: لم يتم إرفاق صورة الشهادة الجامعية للطبيب!' : 'Warning: Doctor did not attach university certificate!'}
                              </Text>
                              <TouchableOpacity 
                                style={[styles.uploadCertBtn, { flexDirection: isRTL ? 'row-reverse' : 'row' }]} 
                                onPress={() => handleAttachCertificate(u.id)}
                              >
                                <Plus size={16} color="white" style={{ marginHorizontal: 4 }} />
                                <Text style={styles.uploadCertBtnText}>
                                  {language === 'ar' ? 'إرفاق صورة الشهادة الآن' : 'Attach Cert Image Now'}
                                </Text>
                              </TouchableOpacity>
                            </View>
                          )}
                        </View>
                      )}
                   </View>
                   
                   <View style={[styles.actionsRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
                      <Button 
                        title={t("موافقة")} 
                        icon={Check} 
                        onPress={() => handleAction(u.id, 'approve')} 
                        style={styles.flex1} 
                        loading={actionLoading === u.id}
                        disabled={!!actionLoading}
                      />
                      <TouchableOpacity 
                         onPress={() => handleAction(u.id, 'reject')}
                         style={styles.rejectButton}
                         disabled={!!actionLoading}
                      >
                         <X size={20} color="#E11D48" />
                      </TouchableOpacity>
                   </View>
                </Card>
              ))}
            </View>
          </View>
        </ScrollView>

        <Modal visible={!!selectedCertificate} transparent animationType="fade">
          <View style={styles.certOverlay}>
            <View style={styles.modalTopBar}>
              <TouchableOpacity 
                style={styles.closeBtnTouch} 
                onPress={() => {
                  setSelectedCertificate(null);
                  setSelectedUserIdForCert(null);
                  setZoomScale(1);
                }}
              >
                <X size={20} color="white" />
              </TouchableOpacity>
              
              <Text style={styles.modalTopTitle}>
                {language === 'ar' ? 'معاينة وتكبير الشهادة' : 'Zoom & Preview Certificate'}
              </Text>
              
              {selectedUserIdForCert ? (
                <TouchableOpacity 
                  style={styles.deleteBtnTouch} 
                  onPress={() => handleDeleteCertificate(selectedUserIdForCert)}
                >
                  <Trash2 size={18} color="#E11D48" />
                </TouchableOpacity>
              ) : (
                <View style={{ width: 36 }} />
              )}
            </View>

             <View style={styles.certContainer}>
               <ScrollView 
                 style={{ flex: 1, width: '100%', height: '100%' }}
                 contentContainerStyle={{ alignItems: 'center', justifyContent: 'center', minHeight: '100%' }}
                 showsVerticalScrollIndicator={true}
                 showsHorizontalScrollIndicator={true}
               >
                 <ScrollView 
                   horizontal 
                   style={{ flex: 1, width: '100%' }}
                   contentContainerStyle={{ alignItems: 'center', justifyContent: 'center', minWidth: '100%' }}
                   showsHorizontalScrollIndicator={true} 
                   showsVerticalScrollIndicator={true}
                 >
                   <Image 
                     source={{ uri: selectedCertificate || '' }} 
                     style={{ 
                       width: width * zoomScale, 
                       height: (height * 0.65) * zoomScale,
                     }} 
                     resizeMode="contain" 
                   />
                 </ScrollView>
               </ScrollView>
             </View>

            <View style={styles.zoomControls}>
              <TouchableOpacity 
                style={styles.zoomBtn} 
                onPress={() => setZoomScale(prev => Math.max(0.5, prev - 0.25))}
              >
                <ZoomOut size={18} color="white" />
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={[styles.zoomBtn, { backgroundColor: 'rgba(255,255,255,0.2)' }]} 
                onPress={() => setZoomScale(1)}
              >
                <RefreshCw size={16} color="white" />
              </TouchableOpacity>

              <Text style={styles.zoomValueText}>
                {Math.round(zoomScale * 100)}%
              </Text>

              <TouchableOpacity 
                style={styles.zoomBtn} 
                onPress={() => setZoomScale(prev => Math.min(4.0, prev + 0.25))}
              >
                <ZoomIn size={18} color="white" />
              </TouchableOpacity>

              <View style={{ width: 1, height: 24, backgroundColor: 'rgba(255,255,255,0.2)' }} />

              <TouchableOpacity 
                style={styles.zoomBtn} 
                onPress={() => selectedCertificate && saveImageToDevice(selectedCertificate)}
              >
                <Download size={18} color="white" />
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      </View>
    );
  }

  // Warehouse Dashboard View
  return (
    <View style={styles.container}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} backgroundColor={colors.background} />
      <SafeAreaView style={styles.appBar}>
        <View style={[styles.header, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
          <View style={styles.iconContainer}>
             <LayoutGrid size={20} color={colors.primary} />
          </View>
          <View style={[styles.headerTitleContainer, { alignItems: isRTL ? 'flex-end' : 'flex-start' }]}>
            <Text style={styles.headerTitle}>{t('الرئيسية')}</Text>
            <Text style={styles.headerSubtitle}>Warehouse Hub</Text>
          </View>
        </View>
      </SafeAreaView>

      <ScrollView 
        style={styles.flex1} 
        showsVerticalScrollIndicator={false} 
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#4F46E5']} />}
      >
        <View style={styles.content}>
          <Text style={[styles.welcomeText, { textAlign: isRTL ? 'right' : 'left' }]}>{t('أهلاً بك، ')}{profile?.fullName}</Text>
          
          <View style={[styles.statsGrid, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
             <StatCard title={t("المواد")} value={stats.items || 0} icon={Package} color="#4F46E5" suffix={t("مادة")} />
             <StatCard title={t("الطلبيات")} value={stats.orders || 0} icon={ShoppingCart} color="#F59E0B" suffix={t("جديدة")} />
          </View>

          <View style={styles.recentActivity}>
            <Text style={[styles.activityTitle, { textAlign: isRTL ? 'right' : 'left' }]}>{t('آخر النشاطات')}</Text>
            {activities.length === 0 ? (
               <Card style={styles.emptyActivityCard}>
                <Clock size={24} color="#94A3B8" />
                <Text style={styles.emptyActivityText}>{t('لا يوجد نشاطات حديثة لعرضها')}</Text>
              </Card>
            ) : (
                activities.map(act => (
                  <View key={act.id} style={[styles.activityItem, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
                     <View style={[styles.actIcon, { backgroundColor: act.color + '10' }]}>
                        <act.icon size={16} color={act.color} />
                     </View>
                     <View style={[styles.actInfo, { alignItems: isRTL ? 'flex-end' : 'flex-start' }]}>
                        <Text style={styles.actText}>{act.text}</Text>
                        <Text style={styles.actTime}>{act.time}</Text>
                     </View>
                  </View>
                ))
            )}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

function StatCard({ title, value, icon: Icon, color, suffix }: any) {
  return (
    <Card style={styles.statCard}>
      <View style={[styles.statIconContainer, { backgroundColor: `${color}10` }]}>
        <Icon size={24} color={color} />
      </View>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{title}</Text>
      <View style={styles.statBadge}>
        <Text style={[styles.statBadgeText, { color }]}>{suffix}</Text>
      </View>
    </Card>
  );
}

function DetailRow({ icon: Icon, text, color, isRTL }: any) {
  return (
    <View style={[styles.detailRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
      <Text style={[styles.detailText, { textAlign: isRTL ? 'right' : 'left' }]} numberOfLines={1}>{text}</Text>
      <View style={[styles.detailIconContainer, { backgroundColor: color }]}>
        <Icon size={14} color="white" />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  flex1: { flex: 1 },
  loadingContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: 'white' },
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
    paddingVertical: 10, 
    flexDirection: 'row-reverse', 
    alignItems: 'center', 
    justifyContent: 'flex-start', 
    gap: 12,
    height: 60,
  },
  iconContainer: { 
    height: 40, 
    width: 40, 
    backgroundColor: '#F1F5F9', 
    borderRadius: 12, 
    alignItems: 'center', 
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  headerTitleContainer: { 
    flex: 1,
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
  scrollContent: { paddingBottom: 40 },
  content: { padding: 24 },
  welcomeText: { fontSize: 20, fontWeight: '900', color: '#0F172A', textAlign: 'right', marginBottom: 24 },
  statsGrid: { flexDirection: 'row-reverse', gap: 12, marginBottom: 24 },
  statCard: { flex: 1, alignItems: 'center', padding: 16, borderRadius: 24 },
  statIconContainer: { height: 48, width: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  statValue: { fontSize: 24, fontWeight: '900', color: '#0F172A' },
  statLabel: { fontSize: 11, fontWeight: '700', color: '#64748B', marginTop: 4 },
  statBadge: { marginTop: 12, paddingHorizontal: 12, paddingVertical: 4, backgroundColor: 'rgba(0,0,0,0.03)', borderRadius: 999 },
  statBadgeText: { fontSize: 10, fontWeight: '900', textTransform: 'uppercase' },
  recentActivity: { marginTop: 8 },
  activityTitle: { fontSize: 18, fontWeight: '900', color: '#0F172A', textAlign: 'right', marginBottom: 16 },
  emptyActivityCard: { padding: 40, alignItems: 'center', justifyContent: 'center', borderStyle: 'dashed', borderWidth: 2, borderColor: '#F1F5F9', backgroundColor: 'transparent' },
  emptyActivityText: { color: '#94A3B8', fontWeight: '700', marginTop: 12, fontSize: 12 },
  activityItem: { flexDirection: 'row-reverse', alignItems: 'center', gap: 16, marginBottom: 16, backgroundColor: 'white', padding: 12, borderRadius: 16 },
  dashboardCard: { padding: 24, backgroundColor: 'white' },
  dashboardCardHeader: { flexDirection: 'row-reverse', alignItems: 'center', gap: 8, marginBottom: 12 },
  dashboardCardTitle: { fontSize: 16, fontWeight: '900', color: '#1E293B' },
  dashboardCardText: { fontSize: 13, color: '#64748B', lineHeight: 20, textAlign: 'right' },
  actIcon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  actInfo: { flex: 1, alignItems: 'flex-end' },
  actText: { fontSize: 13, fontWeight: '700', color: '#334155' },
  actTime: { fontSize: 10, color: '#94A3B8', marginTop: 2 },
  listContainer: { gap: 24 },
  approvalCard: { padding: 20 },
  userHeader: { flexDirection: 'row-reverse', alignItems: 'center', gap: 16, marginBottom: 20 },
  userBrand: { flex: 1, alignItems: 'flex-end' },
  userName: { fontSize: 18, fontWeight: '900', color: '#0F172A' },
  roleBadge: { marginTop: 4, backgroundColor: '#EEF2FF', paddingHorizontal: 12, paddingVertical: 4, borderRadius: 999 },
  roleText: { color: '#4F46E5', fontSize: 10, fontWeight: '900' },
  avatar: { width: 48, height: 48, borderRadius: 24, backgroundColor: '#F1F5F9', alignItems: 'center', justifyContent: 'center' },
  detailsList: { gap: 12, marginBottom: 24 },
  detailRow: { flexDirection: 'row-reverse', alignItems: 'center', gap: 12, backgroundColor: '#F8FAFC', padding: 10, borderRadius: 12 },
  detailText: { fontSize: 13, fontWeight: '700', color: '#334155', textAlign: 'right', flex: 1 },
  detailIconContainer: { height: 28, width: 28, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  certPreviewBtn: { flexDirection: 'row-reverse', alignItems: 'center', gap: 8, padding: 12, backgroundColor: '#EEF2FF', borderRadius: 12 },
  certPreviewText: { color: '#4F46E5', fontSize: 12, fontWeight: '900' },
  certOverlay: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.95)', justifyContent: 'center', alignItems: 'center' },
  certContainer: { width: '100%', height: '70%', justifyContent: 'center', paddingVertical: 10 },
  certImage: { width: '100%', height: '100%' },
  closeCert: { alignSelf: 'flex-end', padding: 10 },
  imageSection: {
    marginTop: 12,
    marginBottom: 8,
    backgroundColor: '#F8FAFC',
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  imageSectionTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: '#64748B',
    marginBottom: 8,
  },
  thumbnailContainer: {
    width: '100%',
    height: 180,
    borderRadius: 12,
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: '#E2E8F0',
  },
  thumbnailImage: {
    width: '100%',
    height: '100%',
  },
  thumbnailBadge: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.75)',
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  thumbnailBadgeText: {
    color: 'white',
    fontSize: 11,
    fontWeight: '700',
  },
  certActionsInline: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginTop: 10,
  },
  certBtnInline: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: '#EEF2FF',
    borderWidth: 1,
    borderColor: '#E0E7FF',
  },
  certSaveBtn: {
    backgroundColor: '#EEF2FF',
    borderColor: '#C7D2FE',
  },
  certDeleteBtn: {
    backgroundColor: '#FFF1F2',
    borderColor: '#FECDD3',
  },
  certBtnInlineText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#4F46E5',
  },
  zoomScrollContainer: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  zoomControls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    backgroundColor: 'rgba(15, 23, 42, 0.85)',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 999,
    position: 'absolute',
    bottom: 40,
    alignSelf: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
  },
  zoomBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  zoomValueText: {
    color: 'white',
    fontSize: 13,
    fontWeight: '800',
    minWidth: 42,
    textAlign: 'center',
  },
  modalTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'ios' ? 50 : 20,
    paddingBottom: 12,
    backgroundColor: 'rgba(15, 23, 42, 0.9)',
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 10,
  },
  modalTopTitle: {
    color: 'white',
    fontSize: 14,
    fontWeight: '800',
  },
  closeBtnTouch: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteBtnTouch: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(225, 29, 72, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(225, 29, 72, 0.4)',
  },
  actionsRow: { flexDirection: 'row-reverse', gap: 12 },
  rejectButton: { backgroundColor: '#FFF1F2', height: 56, width: 56, borderRadius: 12, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#FFE4E6' },
  emptyState: { padding: 60, alignItems: 'center' },
  emptyText: { color: '#CBD5E1', fontWeight: '700', marginTop: 12 },
  apptCard: { flexDirection: 'row-reverse', alignItems: 'center', padding: 16, marginBottom: 12 },
  apptMain: { flex: 1, alignItems: 'flex-end' },
  apptName: { fontSize: 16, fontWeight: '900', color: '#0F172A' },
  apptTask: { fontSize: 12, color: '#64748B', fontWeight: '700', marginTop: 2 },
  apptTimeRow: { flexDirection: 'row-reverse', alignItems: 'center', gap: 6, marginTop: 8 },
  apptTimeText: { fontSize: 11, color: '#94A3B8', fontWeight: '700' },
  deleteApptBtn: { width: 44, height: 44, borderRadius: 12, backgroundColor: '#FFF1F2', alignItems: 'center', justifyContent: 'center' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { padding: 24, borderTopLeftRadius: 32, borderTopRightRadius: 32 },
  modalHeader: { flexDirection: 'row-reverse', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 },
  modalTitle: { fontSize: 20, fontWeight: '900', color: '#0F172A' },
  noCertWarningBox: {
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: '#FDE68A',
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
  },
  noCertText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#B45309',
    textAlign: 'center',
    marginBottom: 12,
  },
  uploadCertBtn: {
    backgroundColor: '#D97706',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 10,
    shadowColor: '#D97706',
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 3,
  },
  uploadCertBtnText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '800',
  },
});
