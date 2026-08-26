import React, { useState, useEffect, useRef } from 'react';
import { Tabs, Redirect, useRouter, usePathname, useSegments } from 'expo-router';
import { useAuth } from '../../context/AuthContext';
import { useTranslation } from '../../utils/translations';
import { Package, Calendar, Users, ClipboardList, PlusCircle, UserCheck, ShoppingCart, LayoutGrid, User, ShieldAlert, Sparkles, Banknote, LogOut, BarChart2, CheckCircle2, Globe, Sparkle, Lock } from 'lucide-react-native';
import { View, Text, ActivityIndicator, SafeAreaView, StatusBar, StyleSheet, TouchableOpacity, Platform, Alert, useWindowDimensions, ScrollView, Modal } from 'react-native';
import { Card, Button, Input } from '../../components/UI';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { db } from '../../services/firebase';
import { handleFirestoreError, OperationType } from '../../services/error_handler';
import * as Linking from 'expo-linking';
import * as FileSystem from 'expo-file-system';
import JSZip from 'jszip';
import { BackupService } from '../../services/BackupService';
import { useData } from '../../context/DataContext';
import Constants from 'expo-constants';
import { useTheme } from '../../context/ThemeContext';

let Notifications: any = null;
try {
  if (Platform.OS !== 'web') {
    Notifications = require('expo-notifications');
  }
} catch (e) {
  console.log('[Layout] Failed to load expo-notifications. Bypassing safely.', e);
}

import { registerForPushNotificationsAsync, saveTokenToUser } from '../../services/NotificationService';

export default function TabLayout() {
  const { user, profile, loading, logout, language, setLanguage } = useAuth();
  const { t, isRTL } = useTranslation(language || 'ar');
  const { colors, isDark } = useTheme();
  const { refreshAll } = useData();
  const router = useRouter();
  const url = Linking.useURL();
  const { width } = useWindowDimensions();
  const segments = useSegments();

  const handleLogout = () => {
    Alert.alert(
      t('logout') || 'Logout',
      t('logoutConfirm') || 'Are you sure you want to logout?',
      [
        { text: t('cancel') || 'Cancel', style: 'cancel' },
        { text: t('logoutBtn') || 'Logout', style: 'destructive', onPress: async () => {
          await logout();
          router.replace("/(auth)/login");
        }}
      ]
    );
  };
  const [badges, setBadges] = useState({
    approvals: 0,
    orders: 0,
    adminApprovals: 0,
    unreadNotifications: 0
  });

  // Incoming file encrypted restore state
  const [incomingRestoreModalVisible, setIncomingRestoreModalVisible] = useState(false);
  const [incomingRestoreFileUri, setIncomingRestoreFileUri] = useState<string | null>(null);
  const [incomingRestorePasswordInput, setIncomingRestorePasswordInput] = useState('');
  const [isRestoringIncoming, setIsRestoringIncoming] = useState(false);
  const [cleanupTempIncoming, setCleanupTempIncoming] = useState<(() => Promise<void>) | null>(null);

  const executeIncomingRestore = async (fileUri: string, cleanupFn?: () => Promise<void>, pwd?: string) => {
    if (!profile?.uid) return;
    setIsRestoringIncoming(true);
    try {
      const res = await BackupService.restoreBackupFromFileUri(fileUri, profile.uid, pwd);
      if (res) {
        setIncomingRestoreModalVisible(false);
        setIncomingRestorePasswordInput('');
        Alert.alert(
          language === 'ar' ? 'تمت الاستعادة بنجاح' : 'Restore Successful', 
          language === 'ar' ? 'تم استعادة النسخة الاحتياطية واستبدال كافة بيانات العيادة الحالية بنجاح!' : 'The backup was restored and all current data replaced successfully!'
        );
        await refreshAll();
        if (cleanupFn) await cleanupFn();
      }
    } catch (e: any) {
      console.warn('[executeIncomingRestore] Error:', e);
      if (e?.message === 'PASSWORD_REQUIRED' || e?.message === 'INVALID_PASSWORD') {
        setIncomingRestoreFileUri(fileUri);
        setCleanupTempIncoming(() => cleanupFn || (async () => {}));
        setIncomingRestoreModalVisible(true);
        if (e?.message === 'INVALID_PASSWORD') {
          Alert.alert(
            language === 'ar' ? 'رمز الحماية خاطئ' : 'Incorrect Password',
            language === 'ar' ? 'كلمة مرور النسخة الاحتياطية غير صحيحة. يرجى إدخال كلمة المرور الصحيحة.' : 'The password provided for this encrypted backup is incorrect.'
          );
        }
      } else {
        Alert.alert(
          language === 'ar' ? 'خطأ في الاستعادة' : 'Restore Error', 
          e.message || (language === 'ar' ? 'فشل استعادة النسخة الاحتياطية' : 'Failed to restore backup')
        );
        if (cleanupFn) await cleanupFn();
      }
    } finally {
      setIsRestoringIncoming(false);
    }
  };

  const launchTime = useRef(Date.now());
  const notifiedIds = useRef<Set<string>>(new Set());

  // 1. Notification Registration & Dynamic Listeners
  useEffect(() => {
    if (!profile?.uid || Platform.OS === 'web') return;

    // Register push token (Safe in both Expo Go and production physical devices)
    const registerPush = async () => {
      try {
        const token = await registerForPushNotificationsAsync();
        if (token) {
          await saveTokenToUser(profile.uid, token);
        }
      } catch (err) {
        console.error('[TabLayout] Error registering push support:', err);
      }
    };
    registerPush();

    // Setup local notification Firestore listener for instant tray / system-bar feedback
    const qLocalNotifs = query(collection(db, 'notifications'), where('userId', '==', profile.uid));
    const unsubscribeLocalDocs = onSnapshot(qLocalNotifs, (snapshot) => {
      snapshot.docChanges().forEach((change) => {
        if (change.type === 'added') {
          const data = change.doc.data();
          const id = change.doc.id;
          
          // Only trigger local alert if notification was created after layout mounted and is not read
          if (
            data.createdAt && 
            data.createdAt > launchTime.current && 
            !data.isRead && 
            !notifiedIds.current.has(id)
          ) {
            notifiedIds.current.add(id);
            if (Notifications) {
              Notifications.scheduleNotificationAsync({
                content: {
                  title: data.title || 'DentoApp',
                  body: data.body || '',
                  sound: true,
                  badge: 1,
                  data: { orderId: data.orderId, type: data.type },
                },
                trigger: null,
              }).catch((err: any) => {
                console.warn('[TabLayout] Local notification trigger call failed:', err);
              });
            }
          }
        }
      });
    }, (err) => {
      console.log('[TabLayout] Handled background notifications listener error safely:', err);
    });

    // Foreground listener
    let foregroundSubscription: any = null;
    let responseSubscription: any = null;

    if (Notifications) {
      foregroundSubscription = Notifications.addNotificationReceivedListener(notification => {
        console.log('[TabLayout] Foreground Notification Received:', notification);
      });

      // Interaction listener (user tapped notification)
      responseSubscription = Notifications.addNotificationResponseReceivedListener(response => {
        const data = response.notification.request.content.data;
        console.log('[TabLayout] User Tapped Notification:', data);
        
        // Navigate seamlessly to correct viewing screens
        if (data?.orderId) {
          if (profile?.role === 'doctor') {
            // Direct doctor to Materials screen, instructing to show Orders list
            router.push({
              pathname: '/(tabs)/materials',
              params: { viewMode: 'orders' }
            });
          } else if (profile?.role === 'warehouse') {
            // Direct warehouse to active main screen containing incoming Orders
            router.push('/');
          }
        }
      });
    }

    return () => {
      if (unsubscribeLocalDocs) unsubscribeLocalDocs();
      if (foregroundSubscription) foregroundSubscription.remove();
      if (responseSubscription) responseSubscription.remove();
    };
  }, [profile?.uid, profile?.role]);

  useEffect(() => {
    if (!user || !profile) return;

    const unsubscribes: (() => void)[] = [];

    // Super Admin: Watch for unapproved normal admins
    if (profile.role === 'super_admin') {
      const q = query(collection(db, 'users'), where('isApproved', '==', false), where('role', '==', 'admin'));
      unsubscribes.push(onSnapshot(q, (s) => {
        const filtered = s.docs.filter(d => d.data().isRejected !== true);
        setBadges(prev => ({ ...prev, adminApprovals: filtered.length }));
      }, (err) => {
        try { handleFirestoreError(err, OperationType.GET, 'users'); } catch (e) {
          console.error('[Layout] SuperAdmin user count check permission error:', e);
        }
      }));
    }

    // Normal Admin: Watch for unapproved doctors/warehouses
    if (profile.role === 'admin') {
      const q = query(collection(db, 'users'), where('isApproved', '==', false), where('role', 'in', ['doctor', 'warehouse']));
      unsubscribes.push(onSnapshot(q, (s) => {
        const filtered = s.docs.filter(d => d.data().isRejected !== true && !d.data().approvedBy).length;
        setBadges(prev => ({ ...prev, approvals: filtered }));
      }, (err) => {
        try { handleFirestoreError(err, OperationType.GET, 'users'); } catch (e) {
          console.error('[Layout] Admin approvals count check permission error:', e);
        }
      }));
    }

    // Warehouse: Watch for pending orders
    if (profile.role === 'warehouse') {
      const q = query(collection(db, 'orders'), where('warehouseId', '==', profile.uid), where('status', '==', 'pending'));
      unsubscribes.push(onSnapshot(q, (s) => setBadges(prev => ({ ...prev, orders: s.size })), (err) => {
        try { handleFirestoreError(err, OperationType.GET, 'orders'); } catch (e) {
          console.error('[Layout] Warehouse pending orders count check permission error:', e);
        }
      }));
    }

    // Unread notifications for anyone
    if (profile?.uid) {
      const q = query(collection(db, 'notifications'), where('userId', '==', profile.uid), where('isRead', '==', false));
      unsubscribes.push(onSnapshot(q, (s) => setBadges(prev => ({ ...prev, unreadNotifications: s.size })), (err) => {
        try { handleFirestoreError(err, OperationType.GET, 'notifications'); } catch (e) {
          console.error('[Layout] Notifications count check permission error:', e);
        }
      }));
    }

    return () => unsubscribes.forEach(u => u());
  }, [user, profile]);

  const lastProcessedUrlRef = useRef<string | null>(null);

  useEffect(() => {
    if (url && profile && lastProcessedUrlRef.current !== url) {
      lastProcessedUrlRef.current = url;
      try {
        const decodedUrl = decodeURIComponent(url);
        handleIncomingFile(decodedUrl);
      } catch (err) {
        console.error('[Layout] Failed to decode incoming url:', url, err);
        handleIncomingFile(url);
      }
    }
  }, [url, profile]);

  const handleIncomingFile = async (fileUri: string) => {
    let targetUri = fileUri;
    
    // Extrapolate actual target web links if deep linked into client/custom layout wrappers
    if (fileUri.startsWith('dentoapp://') && fileUri.includes('url=')) {
      try {
        const match = fileUri.match(/[?&]url=([^&]+)/);
        if (match && match[1]) {
          targetUri = decodeURIComponent(match[1]);
          console.log('[handleIncomingFile] Extracted target URI from parameters:', targetUri);
        }
      } catch (err) {
        console.warn('[handleIncomingFile] Failed to parse target URL from scheme query:', err);
      }
    }

    // Basic heuristics to make sure it's a file
    const isAppFile = targetUri.toLowerCase().endsWith('.dento') || 
                      targetUri.toLowerCase().endsWith('.dentobackup') ||
                      targetUri.includes('content://') || 
                      targetUri.includes('file://');

    if (!isAppFile) return;

    let safeLocalUri: string = targetUri;
    let tempFileCreated = false;

    try {
      if (!profile) return;
      
      // On Native platform, copy any content:// or external link to a secure, local app-owned cache directory first
      // This solves sandboxing, file provider locks, and multiple-read permission denials elegantly!
      if (Platform.OS !== 'web' && (targetUri.startsWith('content://') || targetUri.startsWith('file://'))) {
        try {
          const extension = targetUri.toLowerCase().includes('.dentobackup') ? '.dentobackup' : '.dento';
          safeLocalUri = FileSystem.cacheDirectory + 'incoming_temp_' + Date.now() + extension;
          await FileSystem.copyAsync({
            from: targetUri,
            to: safeLocalUri
          });
          tempFileCreated = true;
          console.log('[handleIncomingFile] Copied external URI to safe app cache URI:', safeLocalUri);
        } catch (copyErr) {
          console.warn('[handleIncomingFile] Failed to copy external file to cache directory, using original:', copyErr);
          safeLocalUri = targetUri;
        }
      }

      let base64;
      if (Platform.OS === 'web') {
        const response = await fetch(safeLocalUri);
        const blob = await response.blob();
        base64 = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onloadend = () => {
            const raw = reader.result as string;
            resolve(raw.split(',')[1]);
          };
          reader.onerror = (e) => reject(e);
          reader.readAsDataURL(blob);
        });
      } else {
        base64 = await FileSystem.readAsStringAsync(safeLocalUri, { encoding: FileSystem.EncodingType.Base64 });
      }

      const zip = await JSZip.loadAsync(base64, { base64: true });
      
      const isFullBackup = !!zip.file('data.json');
      const isPatientRecord = !!zip.file('patient.json');

      const cleanupTempFile = async () => {
        if (tempFileCreated && Platform.OS !== 'web') {
          try {
            await FileSystem.deleteAsync(safeLocalUri, { idempotent: true });
            console.log('[handleIncomingFile] Cleaned up temporary file:', safeLocalUri);
          } catch (delErr) {
            console.warn('[handleIncomingFile] Cleanup failed:', delErr);
          }
        }
      };

      if (isFullBackup) {
        Alert.alert(
          language === 'ar' ? 'تأكيد استعادة النسخة الاحتياطية' : 'Confirm Backup Restore',
          language === 'ar' 
            ? 'تنبيه هام جداً: الاستعادة ستقوم بحذف كافة بيانات العيادة الحالية (المواعيد، الطلبيات، مواد المخزن، سجلات وصور المرضى) واستبدالها بالكامل بمحتويات ملف النسخ الاحتياطي. هذه العملية نهائية ولا يمكن التراجع عنها. هل أنت متأكد من رغبتك في المتابعة؟'
            : 'Crucial Warning: Restoring will permanently delete all current clinic data (appointments, orders, inventory items, patient records & images) and fully replace them with the backup file content. This action is final and irreversible. Are you sure you want to proceed?',
          [
            { 
              text: language === 'ar' ? 'إلغاء وتجاهل' : 'Cancel', 
              style: 'cancel',
              onPress: cleanupTempFile
            },
            { 
              text: language === 'ar' ? 'تأكيد الحذف والاستعادة' : 'Confirm & Overwrite', 
              style: 'destructive', 
              onPress: async () => {
                await executeIncomingRestore(safeLocalUri, cleanupTempFile);
              }
            }
          ]
        );
      } else if (isPatientRecord) {
        Alert.alert(
          t('استيراد سجل مريض'),
          t('تم اكتشاف ملف سجل مريض مستقل. هل تريد دمج بيانات هذا المريض مع سجلاتك الحالية؟'),
          [
            { 
              text: t('تجاهل'), 
              style: 'cancel',
              onPress: cleanupTempFile
            },
            { 
              text: t('استيراد السجل'), 
              onPress: async () => {
                try {
                  const res = await BackupService.importPatientFromFile(safeLocalUri, profile.uid);
                  if (res.success) {
                    Alert.alert(t('تم بنجاح'), `${t('تم استيراد سجل المريض')} ${res.patientName} ${t('تم بنجاح')}.`);
                    await refreshAll();
                    router.push('/(tabs)/accounts');
                  }
                } catch (e: any) {
                  Alert.alert(t('خطأ في الاستيراد'), e.message || t('فشل استيراد الملف'));
                } finally {
                  await cleanupTempFile();
                }
              }
            }
          ]
        );
      } else {
        Alert.alert(t('الملف غير متوافق'), t('هذا الملف غير متوافق ولا يمكنك قراءته أو استيراده في إدارة العيادة.'));
        await cleanupTempFile();
      }
    } catch (e: any) {
      console.warn('[handleIncomingFile] Not a zip/compatible file or failed to read:', e);
      Alert.alert(
        language === 'ar' ? 'خطأ في قراءة الملف' : 'File Read Error',
        language === 'ar' 
          ? 'تعذر قراءة ملف النسخة الاحتياطية أو قد يكون تالفاً.' 
          : 'Could not read backup file or it may be corrupted.'
      );
      if (tempFileCreated && Platform.OS !== 'web') {
        try {
          await FileSystem.deleteAsync(safeLocalUri, { idempotent: true });
        } catch (_) {}
      }
    }
  };

  if (loading) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (!user && !profile) {
    return <Redirect href="/(auth)/login" />;
  }

  // Handle Unapproved Users
  if (!profile?.isApproved && profile?.role !== 'super_admin') {
    return (
      <View style={[styles.pendingContainer, { backgroundColor: colors.background }]}>
        <StatusBar barStyle={isDark ? "light-content" : "dark-content"} />
        <SafeAreaView style={styles.flex1}>
          <View style={styles.pendingContent}>
            {/* Language Selector Bar */}
            <View style={[styles.langBar, { flexDirection: isRTL ? 'row-reverse' : 'row', backgroundColor: colors.surface, borderColor: colors.border }]}>
              <View style={[styles.langBarTitle, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
                <Globe size={14} color={colors.textSecondary} style={{ marginHorizontal: 4 }} />
                <Text style={[styles.langBarText, { color: colors.textSecondary }]}>{t('languageLabel') || 'Language'}:</Text>
              </View>
              <View style={[styles.langGrid, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
                {(['ar', 'en', 'tr'] as const).map((lang) => (
                  <TouchableOpacity
                    key={lang}
                    onPress={() => setLanguage(lang)}
                    style={[
                      styles.langChip,
                      language === lang 
                        ? [styles.langChipActive, { backgroundColor: colors.primaryLight, borderColor: colors.primary }] 
                        : [styles.langChipInactive, { backgroundColor: colors.inputBackground, borderColor: 'transparent' }]
                    ]}
                  >
                    <Text style={[
                      styles.langChipText,
                      language === lang 
                        ? [styles.langChipTextActive, { color: colors.primary }] 
                        : [styles.langChipTextInactive, { color: colors.textSecondary }]
                    ]}>
                      {lang === 'ar' ? 'العربية' : lang === 'en' ? 'EN' : 'TR'}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <Card style={styles.pendingCard}>
                <View style={[styles.alertIconContainer, (profile as any)?.isRejected && { backgroundColor: isDark ? '#450a0a' : '#FEE2E2', borderColor: isDark ? '#f87171' : '#FEF3C7' }, !((profile as any)?.isRejected) && { backgroundColor: isDark ? '#78350f' : '#FFFBEB', borderColor: isDark ? '#fbbf24' : '#FEF3C7' }]}>
                   <ShieldAlert size={48} color={(profile as any)?.isRejected ? colors.error : colors.warning} />
                </View>
                <Text style={[styles.pendingTitle, { color: colors.text }]}>{(profile as any)?.isRejected ? (language === 'ar' ? 'تم رفض الحساب' : 'Account Rejected') : t('accountUnderReview')}</Text>
                <Text style={[styles.pendingSubtitle, { color: colors.textSecondary }]}>{(profile as any)?.isRejected ? 'Access Denied' : 'Access Pending'}</Text>
                
                <View style={[styles.infoBox, { backgroundColor: colors.inputBackground, borderColor: colors.border }]}>
                   <Text style={[styles.infoText, { textAlign: 'center', color: colors.text }]}>
                     {t('أهلاً بك')} {profile?.fullName?.split(' ')[0] || t('المستخدم')}{'\n'}
                     {(profile as any)?.isRejected ? (
                       language === 'ar' 
                         ? 'لقد تم رفض طلب انضمامك من قبل الإدارة. يرجى مراجعة الدعم الفني أو الإدارة للتفاصيل.' 
                         : 'Your join request has been rejected by the administration. Please contact support or administration.'
                     ) : (
                       t('يرجى الانتظار لحين مراجعة حسابك وتفعيله من قبل الإدارة. سيتم إخطارك فور تفعيل الحساب.')
                     )}
                   </Text>
                </View>

                <Button 
                   title={t('backToLogin')} 
                   onPress={logout} 
                   variant="outline" 
                   icon={LogOut}
                   style={styles.logoutBtn}
                />

                <View style={[styles.footerBranding, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
                   <Sparkles size={14} color={colors.primary} />
                   <Text style={[styles.footerText, { color: colors.primary }]}>DentoApp Identity System</Text>
                </View>
            </Card>
          </View>
        </SafeAreaView>
      </View>
    );
  }

  const role = profile?.role;

  const renderTabIcon = (IconComponent: any, color: string, focused: boolean) => {
    return (
      <View style={styles.iconWrapper}>
        <View style={[styles.tabIconContainer, focused && [styles.tabIconContainerActive, { backgroundColor: colors.primaryLight }]]}>
          <IconComponent size={20} color={focused ? colors.primary : colors.textSecondary} />
        </View>
        {focused && <View style={[styles.activeDot, { backgroundColor: colors.primary }]} />}
      </View>
    );
  };

  const screens = [
    <Tabs.Screen
      key="index"
      name="index"
      options={{
        title: role === 'doctor' ? t('appointments') : t('orders'),
        tabBarIcon: ({ color, focused }) => renderTabIcon(role === 'doctor' ? Calendar : Package, color, focused),
        tabBarBadge: role === 'warehouse' && badges.orders > 0 ? badges.orders : undefined,
        href: (role === 'warehouse' || role === 'doctor') ? '/' : null,
      }}
    />,
    <Tabs.Screen
      key="accounts"
      name="accounts"
      options={{
        title: t('patients'),
        tabBarIcon: ({ color, focused }) => renderTabIcon(Users, color, focused),
        href: role === 'doctor' ? '/(tabs)/accounts' : null,
      }}
    />,
    <Tabs.Screen
      key="inventory"
      name="inventory"
      options={{
        title: t('inventory'),
        tabBarIcon: ({ color, focused }) => renderTabIcon(LayoutGrid, color, focused),
        href: null,
      }}
    />,
    <Tabs.Screen
      key="materials"
      name="materials"
      options={{
        title: role === 'doctor' ? t('materials') : (role === 'warehouse' ? t('manageMaterials') : t('materials')),
        tabBarIcon: ({ color, focused }) => renderTabIcon(ShoppingCart, color, focused),
        tabBarBadge: (role === 'doctor' && badges.unreadNotifications > 0) ? badges.unreadNotifications : undefined,
        href: (role === 'doctor' || role === 'warehouse') ? '/(tabs)/materials' : null,
      }}
    />,
    <Tabs.Screen
      key="expenses"
      name="expenses"
      options={{
        title: language === 'ar' ? 'المصاريف' : 'Expenses',
        tabBarIcon: ({ color, focused }) => renderTabIcon(Banknote, color, focused),
        href: role === 'doctor' ? '/(tabs)/expenses' : null,
      }}
    />,
    <Tabs.Screen
      key="profile"
      name="profile"
      options={{
        title: t('profile'),
        tabBarIcon: ({ color, focused }) => renderTabIcon(User, color, focused),
      }}
    />,
    <Tabs.Screen
      key="approvals"
      name="approvals"
      options={{
        title: t('approvals'),
        tabBarIcon: ({ color, focused }) => renderTabIcon(UserCheck, color, focused),
        tabBarBadge: role === 'super_admin' ? (badges.adminApprovals > 0 ? badges.adminApprovals : undefined) : (role === 'admin' && badges.approvals > 0 ? badges.approvals : undefined),
        href: (role === 'admin' || role === 'super_admin') ? '/(tabs)/approvals' : null,
      }}
    />,
    <Tabs.Screen
      key="stats"
      name="stats"
      options={{
        title: t('stats'),
        tabBarIcon: ({ color, focused }) => renderTabIcon(BarChart2, color, focused),
        href: (role === 'admin' || role === 'super_admin') ? '/(tabs)/stats' : null,
      }}
    />
  ];

  const isWide = width >= 768;
  const currentTab = segments[segments.length - 1] || 'index';

  const sidebarItems = [
    {
      id: 'index',
      title: role === 'doctor' ? t('appointments') : t('orders'),
      icon: role === 'doctor' ? Calendar : Package,
      badge: role === 'warehouse' && badges.orders > 0 ? badges.orders : undefined,
      visible: role === 'warehouse' || role === 'doctor',
      path: '/' as const
    },
    {
      id: 'accounts',
      title: t('patients'),
      icon: Users,
      visible: role === 'doctor',
      path: '/(tabs)/accounts' as const
    },
    {
      id: 'materials',
      title: role === 'doctor' ? t('materials') : (role === 'warehouse' ? t('manageMaterials') : t('materials')),
      icon: ShoppingCart,
      badge: (role === 'doctor' && badges.unreadNotifications > 0) ? badges.unreadNotifications : undefined,
      visible: role === 'doctor' || role === 'warehouse',
      path: '/(tabs)/materials' as const
    },
    {
      id: 'expenses',
      title: language === 'ar' ? 'المصاريف' : 'Expenses',
      icon: Banknote,
      visible: role === 'doctor',
      path: '/(tabs)/expenses' as const
    },
    {
      id: 'approvals',
      title: t('approvals'),
      icon: UserCheck,
      badge: role === 'super_admin' ? (badges.adminApprovals > 0 ? badges.adminApprovals : undefined) : (role === 'admin' && badges.approvals > 0 ? badges.approvals : undefined),
      visible: role === 'admin' || role === 'super_admin',
      path: '/(tabs)/approvals' as const
    },
    {
      id: 'stats',
      title: t('stats'),
      icon: BarChart2,
      visible: role === 'admin' || role === 'super_admin',
      path: '/(tabs)/stats' as const
    },
    {
      id: 'profile',
      title: t('profile'),
      icon: User,
      visible: true,
      path: '/(tabs)/profile' as const
    }
  ].filter(item => item.visible);

  const orderedScreens = isRTL ? [...screens].reverse() : screens;

  const renderSidebar = () => {
    return (
      <View style={[
        styles.sidebarContainer, 
        { 
          backgroundColor: colors.surface, 
          borderRightWidth: isRTL ? 0 : 1.5,
          borderLeftWidth: isRTL ? 1.5 : 0,
          borderColor: colors.border 
        }
      ]}>
        <View style={[styles.sidebarHeader, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
          <View style={[styles.sidebarLogoContainer, { backgroundColor: colors.primaryLight }]}>
            <Sparkle size={22} color={colors.primary} />
          </View>
          <View style={{ alignItems: isRTL ? 'flex-end' : 'flex-start' }}>
            <Text style={[styles.sidebarAppName, { color: colors.text }]}>DentoApp</Text>
            <Text style={[styles.sidebarRoleName, { color: colors.textSecondary }]}>
              {role === 'super_admin' ? 'Super Admin' : role === 'admin' ? 'Admin' : role === 'warehouse' ? 'Warehouse' : 'Doctor'}
            </Text>
          </View>
        </View>

        <ScrollView style={styles.flex1} contentContainerStyle={styles.sidebarScrollContent}>
          {sidebarItems.map((item) => {
            const isActive = currentTab === item.id || (item.id === 'index' && (currentTab === '(tabs)' || currentTab === 'index'));
            const Icon = item.icon;
            return (
              <TouchableOpacity
                key={item.id}
                onPress={() => router.push(item.path)}
                style={[
                  styles.sidebarItem,
                  { flexDirection: isRTL ? 'row-reverse' : 'row' },
                  isActive && { backgroundColor: colors.primaryLight, borderColor: colors.primary }
                ]}
              >
                <Icon size={20} color={isActive ? colors.primary : colors.textSecondary} />
                <Text style={[
                  styles.sidebarItemText,
                  { color: isActive ? colors.primary : colors.text, textAlign: isRTL ? 'right' : 'left' }
                ]}>
                  {item.title}
                </Text>
                {item.badge !== undefined && item.badge > 0 && (
                  <View style={[styles.sidebarBadge, { backgroundColor: colors.error }]}>
                    <Text style={styles.sidebarBadgeText}>{item.badge}</Text>
                  </View>
                )}
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        <View style={[styles.sidebarFooter, { borderTopWidth: 1, borderColor: colors.border }]}>
          <View style={styles.sidebarUserInfo}>
            <Text style={[styles.sidebarUserName, { color: colors.text, textAlign: isRTL ? 'right' : 'left' }]} numberOfLines={1}>
              {profile?.fullName || 'User'}
            </Text>
            <Text style={[styles.sidebarUserEmail, { color: colors.textSecondary, textAlign: isRTL ? 'right' : 'left' }]} numberOfLines={1}>
              {user?.email || ''}
            </Text>
          </View>

          {/* Language Selector Bar */}
          <View style={[styles.sidebarLangSelector, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
            {(['ar', 'en', 'tr'] as const).map((lang) => (
              <TouchableOpacity
                key={lang}
                onPress={() => setLanguage(lang)}
                style={[
                  styles.sidebarLangChip,
                  language === lang && { backgroundColor: colors.primaryLight, borderColor: colors.primary }
                ]}
              >
                <Text style={[
                  styles.sidebarLangText,
                  { color: language === lang ? colors.primary : colors.textSecondary }
                ]}>
                  {lang.toUpperCase()}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <TouchableOpacity
            onPress={handleLogout}
            style={[styles.sidebarLogoutBtn, { flexDirection: isRTL ? 'row-reverse' : 'row', borderColor: colors.border }]}
          >
            <LogOut size={16} color={colors.error} />
            <Text style={[styles.sidebarLogoutText, { color: colors.error }]}>
              {t('logout') || 'Logout'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  return (
    <View style={{ flex: 1, flexDirection: isWide ? (isRTL ? 'row-reverse' : 'row') : 'column', backgroundColor: colors.background }}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} backgroundColor={colors.background} />
      {isWide && renderSidebar()}
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        <Tabs 
          initialRouteName="index"
          backBehavior="history"
          {...{ sceneContainerStyle: { backgroundColor: colors.background } } as any}
          screenOptions={{ 
            tabBarActiveTintColor: colors.primary,
            tabBarInactiveTintColor: colors.textSecondary,
            tabBarHideOnKeyboard: true,
            tabBarLabelStyle: { 
              fontSize: 10.5, 
              fontWeight: '700', 
              fontFamily: Platform.OS === 'ios' ? 'System' : 'sans-serif',
              marginTop: 2,
              marginBottom: Platform.OS === 'ios' ? 0 : 4,
            },
            tabBarStyle: isWide ? { display: 'none' } : {
              height: Platform.OS === 'ios' ? 88 : 72,
              paddingBottom: Platform.OS === 'ios' ? 24 : 12,
              paddingTop: 10,
              backgroundColor: colors.surface,
              borderTopWidth: 0,
              borderTopLeftRadius: 24,
              borderTopRightRadius: 24,
              elevation: 15,
              shadowColor: colors.shadow,
              shadowOffset: { width: 0, height: -6 },
              shadowOpacity: isDark ? 0.2 : 0.06,
              shadowRadius: 16,
              flexDirection: 'row',
            },
            headerShown: false,
          }}>
          {orderedScreens}
        </Tabs>
      </View>

      {/* Encrypted Backup Password Modal for Incoming Files */}
      <Modal
        visible={incomingRestoreModalVisible}
        transparent
        animationType="fade"
        onRequestClose={async () => {
          setIncomingRestoreModalVisible(false);
          if (cleanupTempIncoming) await cleanupTempIncoming();
        }}
      >
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', alignItems: 'center', padding: 20 }}>
          <Card style={{ width: '100%', maxWidth: 400, padding: 20, borderRadius: 16 }}>
            <View style={{ alignItems: 'center', marginBottom: 16 }}>
              <ShieldAlert size={36} color={colors.primary} />
              <Text style={{ fontSize: 18, fontWeight: '800', color: colors.text, marginTop: 8 }}>
                {language === 'ar' ? 'النسخة الاحتياطية مشفرة' : 'Encrypted Backup'}
              </Text>
              <Text style={{ fontSize: 13, color: colors.textSecondary, textAlign: 'center', marginTop: 4 }}>
                {language === 'ar'
                  ? 'يرجى إدخال كلمة مرور التشفير الخاصة بهذا الملف لتتمكن من استعادة البيانات.'
                  : 'Please enter the encryption password for this file to proceed.'}
              </Text>
            </View>

            <Input
              label={language === 'ar' ? 'كلمة مرور النسخة' : 'Backup Password'}
              value={incomingRestorePasswordInput}
              onChangeText={setIncomingRestorePasswordInput}
              secureTextEntry
              placeholder="••••••••"
              icon={Lock}
            />

            <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', gap: 10, marginTop: 16 }}>
              <Button
                title={language === 'ar' ? 'إلغاء' : 'Cancel'}
                variant="outline"
                onPress={async () => {
                  setIncomingRestoreModalVisible(false);
                  if (cleanupTempIncoming) await cleanupTempIncoming();
                }}
                style={{ flex: 1 }}
              />
              <Button
                title={language === 'ar' ? 'تأكيد واستعادة' : 'Decrypt & Restore'}
                onPress={() => {
                  if (incomingRestoreFileUri) {
                    executeIncomingRestore(incomingRestoreFileUri, cleanupTempIncoming || undefined, incomingRestorePasswordInput);
                  }
                }}
                loading={isRestoringIncoming}
                style={{ flex: 1 }}
              />
            </View>
          </Card>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'white',
  },
  pendingContainer: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  flex1: {
    flex: 1,
  },
  pendingContent: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
  },
  pendingCard: {
    alignItems: 'center',
    paddingVertical: 48,
    shadowColor: '#4F46E5',
    shadowOpacity: 0.1,
    shadowRadius: 20,
    elevation: 10,
  },
  alertIconContainer: {
    height: 96,
    width: 96,
    backgroundColor: '#FFFBEB', // amber-50
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 32,
    borderWidth: 1,
    borderColor: '#FEF3C7', // amber-100
  },
  pendingTitle: {
    fontSize: 24,
    fontWeight: '900',
    color: '#0F172A',
    textAlign: 'center',
    marginBottom: 8,
  },
  pendingSubtitle: {
    color: '#94A3B8',
    fontWeight: '700',
    fontSize: 10,
    textTransform: 'uppercase',
    letterSpacing: 4,
    marginBottom: 32,
  },
  infoBox: {
    backgroundColor: '#F8FAFC',
    padding: 24,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  infoText: {
    color: '#334155', // slate-700
    fontWeight: '700',
    textAlign: 'center',
    lineHeight: 24,
    fontSize: 14,
  },
  logoutBtn: {
    marginTop: 24,
    width: '100%',
  },
  footerBranding: {
    marginTop: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  footerText: {
    fontSize: 10,
    fontWeight: '900',
    color: '#818CF8', // indigo-400
    textTransform: 'uppercase',
    letterSpacing: 2,
  },
  langBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: 'white',
    borderRadius: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  langBarTitle: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  langBarText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#64748B',
  },
  langGrid: {
    flexDirection: 'row',
    gap: 8,
  },
  langChip: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 99,
  },
  langChipActive: {
    backgroundColor: '#EEF2FF',
    borderWidth: 1,
    borderColor: '#C7D2FE',
  },
  langChipInactive: {
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: 'transparent',
  },
  langChipText: {
    fontSize: 11,
    fontWeight: '800',
  },
  langChipTextActive: {
    color: '#4F46E5',
  },
  langChipTextInactive: {
    color: '#64748B',
  },
  iconWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    height: 44,
    width: 54,
  },
  tabIconContainer: {
    paddingVertical: 4,
    paddingHorizontal: 12,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  tabIconContainerActive: {
    backgroundColor: '#EEF2FF', // soft indigo highlight
  },
  activeDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#4F46E5',
    marginTop: 2,
  },
  sidebarContainer: {
    width: 260,
    height: '100%',
    paddingVertical: 24,
    paddingHorizontal: 16,
    flexDirection: 'column',
    alignItems: 'stretch',
    shadowColor: '#0F172A',
    shadowOffset: { width: 4, height: 0 },
    shadowOpacity: 0.04,
    shadowRadius: 12,
    elevation: 4,
  },
  sidebarHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 28,
    paddingHorizontal: 8,
  },
  sidebarLogoContainer: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sidebarAppName: {
    fontSize: 18,
    fontWeight: '900',
    letterSpacing: -0.3,
  },
  sidebarRoleName: {
    fontSize: 11,
    fontWeight: '700',
    marginTop: 1,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  sidebarScrollContent: {
    gap: 6,
    paddingVertical: 4,
  },
  sidebarItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 14,
    gap: 12,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  sidebarItemText: {
    fontSize: 14,
    fontWeight: '700',
    flex: 1,
  },
  sidebarBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 99,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sidebarBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
  },
  sidebarFooter: {
    paddingTop: 16,
    marginTop: 16,
    gap: 12,
  },
  sidebarUserInfo: {
    paddingHorizontal: 8,
    gap: 2,
  },
  sidebarUserName: {
    fontSize: 14,
    fontWeight: '800',
  },
  sidebarUserEmail: {
    fontSize: 12,
    fontWeight: '600',
  },
  sidebarLangSelector: {
    flexDirection: 'row',
    gap: 6,
    backgroundColor: 'rgba(0,0,0,0.03)',
    borderRadius: 10,
    padding: 3,
    marginTop: 4,
  },
  sidebarLangChip: {
    flex: 1,
    paddingVertical: 6,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'transparent',
  },
  sidebarLangText: {
    fontSize: 10,
    fontWeight: '800',
  },
  sidebarLogoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    marginTop: 4,
  },
  sidebarLogoutText: {
    fontSize: 13,
    fontWeight: '700',
  },
});
