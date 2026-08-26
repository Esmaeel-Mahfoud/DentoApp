import React, { useState, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Alert,
  StyleSheet,
  Platform,
} from 'react-native';
import {
  X,
  Database,
  Download,
  Upload,
  Trash2,
  Lock,
  Eye,
  EyeOff,
  Copy,
  Check,
  Building,
  User,
  Phone,
  ShieldAlert,
  KeyRound,
  Sliders,
  ChevronDown,
  ChevronUp,
  ChevronRight,
  ClipboardList,
  BarChart3,
  Sun,
  Moon,
  Monitor,
} from 'lucide-react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTheme } from '../../context/ThemeContext';
import { useData } from '../../context/DataContext';
import { useAuth } from '../../context/AuthContext';
import { BackupService } from '../../services/BackupService';
import { Button, Input, Card } from '../UI';

interface SettingsAndBackupModalProps {
  visible: boolean;
  onClose: () => void;
  language: 'ar' | 'en' | 'tr';
  setLanguage: (lang: 'ar' | 'en' | 'tr') => void;
  localCurrency: string;
  setLocalCurrency: (curr: string) => void;
  onSaveProfile: (profileData: any) => Promise<void>;
  onOpenTemplates?: () => void;
  onOpenStats?: () => void;
}

export const SettingsAndBackupModal: React.FC<SettingsAndBackupModalProps> = ({
  visible,
  onClose,
  language,
  setLanguage,
  localCurrency,
  setLocalCurrency,
  onSaveProfile,
  onOpenTemplates,
  onOpenStats,
}) => {
  const { colors, isDark, themePreference, setThemePreference } = useTheme();
  const { profile } = useAuth();
  const { cleanOrphanImages } = useData();

  const isRTL = language === 'ar';

  // Section Collapse/Expand State
  const [sec1Open, setSec1Open] = useState(false); // Clinic & Doctor Info
  const [sec2Open, setSec2Open] = useState(false); // Display Settings
  const [sec3Open, setSec3Open] = useState(false); // Backup & Data
  const [sec4Open, setSec4Open] = useState(false); // Advanced Settings

  // Profile Form State
  const [clinicName, setClinicName] = useState('');
  const [doctorName, setDoctorName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [userRole, setUserRole] = useState<'doctor' | 'assistant' | 'warehouse'>('doctor');
  const [isSaving, setIsSaving] = useState(false);

  // Backup State
  const [isBackingUp, setIsBackingUp] = useState(false);
  const [isRestoring, setIsRestoring] = useState(false);
  const [isCleaningStorage, setIsCleaningStorage] = useState(false);

  // Backup Encryption Key / Password State
  const [backupPassword, setBackupPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isEditingPassword, setIsEditingPassword] = useState(false);
  const [newPasswordInput, setNewPasswordInput] = useState('');
  const [copied, setCopied] = useState(false);

  // Password Prompt Modal State for Restoring Encrypted Backups
  const [restorePasswordPromptVisible, setRestorePasswordPromptVisible] = useState(false);
  const [restoreFileUri, setRestoreFileUri] = useState<string | null>(null);
  const [restorePasswordInput, setRestorePasswordInput] = useState('');

  // Load / Initialize Backup Password
  useEffect(() => {
    if (visible && profile) {
      const p = profile as any;
      setClinicName(p.clinicName || '');
      setDoctorName(p.doctorName || p.fullName || p.name || '');
      setPhoneNumber(p.phoneNumber || p.phone || '');
      if (p.role === 'doctor' || p.role === 'warehouse' || p.role === 'assistant') {
        setUserRole(p.role);
      } else {
        setUserRole('doctor');
      }

      loadOrCreateBackupPassword();
    }
  }, [visible, profile]);

  const loadOrCreateBackupPassword = async () => {
    if (!profile?.uid) return;
    try {
      const key = `backup_secret_password_${profile.uid}`;
      let pwd = await AsyncStorage.getItem(key);
      if (!pwd) {
        // Auto-generate default secure clinic password (e.g. DENTO-7K8A)
        const randStr = Math.random().toString(36).substring(2, 6).toUpperCase();
        pwd = `DENTO-${randStr}`;
        await AsyncStorage.setItem(key, pwd);
      }
      setBackupPassword(pwd);
      setNewPasswordInput(pwd);
    } catch (e) {
      console.error('Error loading backup password:', e);
    }
  };

  const handleSaveBackupPassword = async () => {
    if (!profile?.uid) return;
    if (!newPasswordInput.trim()) {
      Alert.alert(
        language === 'ar' ? 'خطأ' : 'Error',
        language === 'ar' ? 'يرجى إدخال كلمة مرور صالحة' : 'Please enter a valid password'
      );
      return;
    }
    try {
      const key = `backup_secret_password_${profile.uid}`;
      await AsyncStorage.setItem(key, newPasswordInput.trim());
      setBackupPassword(newPasswordInput.trim());
      setIsEditingPassword(false);
      Alert.alert(
        language === 'ar' ? 'تم الحفظ' : 'Saved',
        language === 'ar'
          ? 'تم تحديث كلمة مرور تشفير النسخ الاحتياطي بنجاح'
          : 'Backup encryption password updated successfully'
      );
    } catch (e) {
      console.error('Failed to save password:', e);
    }
  };

  const handleCopyPassword = () => {
    if (!backupPassword) return;
    if (Platform.OS === 'web') {
      navigator.clipboard?.writeText(backupPassword);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSaveProfile = async () => {
    setIsSaving(true);
    try {
      await onSaveProfile({
        clinicName,
        doctorName,
        phoneNumber,
        role: userRole,
        currency: localCurrency,
        language,
      });
      Alert.alert(
        language === 'ar' ? 'تم الحفظ' : 'Saved',
        language === 'ar' ? 'تم تحديث البيانات بنجاح' : 'Settings updated successfully'
      );
    } catch (e) {
      console.error('Error saving profile:', e);
    } finally {
      setIsSaving(false);
    }
  };

  const handleBackup = async () => {
    if (!profile?.uid) return;
    setIsBackingUp(true);
    try {
      await BackupService.createBackup(profile.uid, false, backupPassword);
      Alert.alert(
        language === 'ar' ? 'نجاح' : 'Success',
        language === 'ar'
          ? `تم تصدير النسخة الاحتياطية وتشفيرها برمز الحماية: (${backupPassword})`
          : `Backup generated and encrypted with key: (${backupPassword})`
      );
    } catch (e) {
      console.error('Backup failed:', e);
      Alert.alert(
        language === 'ar' ? 'خطأ' : 'Error',
        language === 'ar' ? 'فشل إنشاء النسخة الاحتياطية' : 'Failed to create backup'
      );
    } finally {
      setIsBackingUp(false);
    }
  };

  const handleRestore = async () => {
    if (!profile?.uid) return;
    Alert.alert(
      language === 'ar' ? 'تحذير هام جدًا' : 'Crucial Warning',
      language === 'ar'
        ? 'استعادة النسخة الاحتياطية ستؤدي إلى مسح كافة البيانات الحالية واستبدالها بالكامل. هل تريد المتابعة؟'
        : 'Restoring will permanently replace current data. Are you sure you want to proceed?',
      [
        { text: language === 'ar' ? 'إلغاء' : 'Cancel', style: 'cancel' },
        {
          text: language === 'ar' ? 'استعادة الآن' : 'Restore Now',
          style: 'destructive',
          onPress: async () => {
            try {
              const { PlatformDocumentPicker } = await import('../../utils/PlatformAdapter');
              const res = await PlatformDocumentPicker.pickDocument({
                type: ['*/*', 'application/x-dentobackup', 'application/zip'],
                copyToCacheDirectory: true,
              });

              if (res && res.uri) {
                executeRestoreProcess(res.uri, backupPassword);
              }
            } catch (e) {
              console.error('Restore Picker error:', e);
            }
          },
        },
      ]
    );
  };

  const executeRestoreProcess = async (fileUri: string, pwd?: string) => {
    if (!profile?.uid) return;
    setIsRestoring(true);
    try {
      await BackupService.restoreBackupFromFileUri(fileUri, profile.uid, pwd);
      setRestorePasswordPromptVisible(false);
      Alert.alert(
        language === 'ar' ? 'اكتملت الاستعادة' : 'Restore Completed',
        language === 'ar'
          ? 'تم استعادة البيانات بنجاح! سيتم إعادة تحميل الصفحة الآن.'
          : 'Data restored successfully! The page will now reload.',
        [
          {
            text: 'OK',
            onPress: () => {
              if (Platform.OS === 'web') {
                window.location.reload();
              }
            },
          },
        ]
      );
    } catch (err: any) {
      console.error('Restore process error:', err);
      if (err?.message === 'PASSWORD_REQUIRED' || err?.message === 'INVALID_PASSWORD') {
        setRestoreFileUri(fileUri);
        setRestorePasswordPromptVisible(true);
        if (err?.message === 'INVALID_PASSWORD') {
          Alert.alert(
            language === 'ar' ? 'رمز الحماية خاطئ' : 'Incorrect Password',
            language === 'ar'
              ? 'كلمة مرور النسخة الاحتياطية غير صحيحة. يرجى إدخال كلمة المرور الصحيحة.'
              : 'The password provided for this encrypted backup is incorrect.'
          );
        }
      } else {
        Alert.alert(
          language === 'ar' ? 'خطأ بالاستعادة' : 'Restore Error',
          language === 'ar' ? 'الملف غير صالح أو تالف' : 'Invalid or corrupted backup file'
        );
      }
    } finally {
      setIsRestoring(false);
    }
  };

  const handleCleanStorage = async () => {
    Alert.alert(
      language === 'ar' ? 'تنظيف صور المرضى المهجورة' : 'Clean Orphan Images',
      language === 'ar'
        ? 'سيتم فحص ذاكرة الهاتف ومقارنة الصور المخزنة مع قاعدة البيانات، وحذف جميع الصور القديمة غير المربوطة بمريض لإخلاء مساحة التخزين. هل تريد المتابعة؟'
        : 'This will scan device storage, compare saved images with database records, and remove all unlinked orphan images to free space. Do you wish to continue?',
      [
        { text: language === 'ar' ? 'إلغاء' : 'Cancel', style: 'cancel' },
        {
          text: language === 'ar' ? 'بدء التنظيف' : 'Start Clean',
          onPress: async () => {
            setIsCleaningStorage(true);
            try {
              const { cleanedCount, freedBytes } = await cleanOrphanImages();
              const freedMB = (freedBytes / (1024 * 1024)).toFixed(2);
              Alert.alert(
                language === 'ar' ? 'اكتمل التنظيف' : 'Clean Completed',
                language === 'ar'
                  ? `تم حذف ${cleanedCount} صورة مهجورة، وتوفير مساحة ${freedMB} ميجابايت.`
                  : `Successfully deleted ${cleanedCount} orphan images and freed ${freedMB} MB.`
              );
            } catch (e) {
              console.error('Error cleaning storage:', e);
              Alert.alert(
                language === 'ar' ? 'خطأ' : 'Error',
                language === 'ar' ? 'حدث خطأ أثناء تنظيف الذاكرة' : 'Failed to clean storage'
              );
            } finally {
              setIsCleaningStorage(false);
            }
          },
        },
      ]
    );
  };

  return (
    <>
      <Modal visible={visible} animationType="slide" transparent={false} onRequestClose={onClose}>
        <View style={[styles.container, { backgroundColor: colors.background }]}>
          {/* Header */}
          <View style={[styles.header, { borderBottomColor: colors.border }]}>
            <Text style={[styles.headerTitle, { color: colors.text }]}>
              {language === 'ar' ? 'الإعدادات والنسخ الاحتياطي' : 'Settings & Backup'}
            </Text>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <X size={24} color={colors.text} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.content} contentContainerStyle={styles.scrollContent}>
            {/* 1. Section 1: Clinic & Doctor Info */}
            <Card style={styles.sectionCard}>
              <TouchableOpacity
                onPress={() => setSec1Open(!sec1Open)}
                activeOpacity={0.7}
                style={[styles.accordionHeader, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}
              >
                <View style={[styles.accordionHeaderLeft, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
                  <View style={[styles.sectionIconBadge, { backgroundColor: 'rgba(79, 70, 229, 0.1)' }]}>
                    <Building size={20} color="#4F46E5" />
                  </View>
                  <Text style={[styles.sectionTitleText, { color: colors.text }]}>
                    {language === 'ar' ? 'بيانات العيادة والطبيب' : 'Clinic & Doctor Info'}
                  </Text>
                </View>
                {sec1Open ? <ChevronUp size={20} color={colors.textSecondary} /> : <ChevronDown size={20} color={colors.textSecondary} />}
              </TouchableOpacity>

              {sec1Open && (
                <View style={styles.accordionBody}>
                  <Input
                    label={language === 'ar' ? 'اسم الطبيب' : 'Doctor Name'}
                    value={doctorName}
                    onChangeText={setDoctorName}
                    placeholder={language === 'ar' ? 'د. أحمد المحمود' : 'Doctor Name'}
                    icon={User}
                  />

                  <Input
                    label={language === 'ar' ? 'رقم الهاتف / الواتساب' : 'Phone / WhatsApp'}
                    value={phoneNumber}
                    onChangeText={setPhoneNumber}
                    keyboardType="phone-pad"
                    placeholder="+963..."
                    icon={Phone}
                  />

                  <Input
                    label={language === 'ar' ? 'اسم العيادة والموقع' : 'Clinic Name & Location'}
                    value={clinicName}
                    onChangeText={setClinicName}
                    placeholder={language === 'ar' ? 'مثال: عيادة الأمل - دمشق' : 'Clinic Name & Location'}
                    icon={Building}
                  />

                  <Button
                    title={language === 'ar' ? 'حفظ بيانات العيادة والطبيب' : 'Save Profile Settings'}
                    onPress={handleSaveProfile}
                    loading={isSaving}
                    style={{ marginTop: 8 }}
                  />
                </View>
              )}
            </Card>

            {/* 2. Section 2: Display Settings */}
            <Card style={styles.sectionCard}>
              <TouchableOpacity
                onPress={() => setSec2Open(!sec2Open)}
                activeOpacity={0.7}
                style={[styles.accordionHeader, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}
              >
                <View style={[styles.accordionHeaderLeft, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
                  <View style={[styles.sectionIconBadge, { backgroundColor: 'rgba(16, 185, 129, 0.1)' }]}>
                    <Sliders size={20} color="#10B981" />
                  </View>
                  <Text style={[styles.sectionTitleText, { color: colors.text }]}>
                    {language === 'ar' ? 'إعدادات العرض (العملة واللغة والمظهر)' : 'Display Settings'}
                  </Text>
                </View>
                {sec2Open ? <ChevronUp size={20} color={colors.textSecondary} /> : <ChevronDown size={20} color={colors.textSecondary} />}
              </TouchableOpacity>

              {sec2Open && (
                <View style={styles.accordionBody}>
                  {/* Language & Currency Row */}
                  <View style={styles.rowTwo}>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.inputLabel, { color: colors.text }]}>
                        {language === 'ar' ? 'اللغة' : 'Language'}
                      </Text>
                      <View style={[styles.pickerContainer, { borderColor: colors.border, backgroundColor: colors.inputBackground }]}>
                        <TouchableOpacity
                          style={[styles.langBtn, language === 'ar' && { backgroundColor: colors.primary }]}
                          onPress={() => setLanguage('ar')}
                        >
                          <Text style={{ color: language === 'ar' ? '#FFF' : colors.text, fontWeight: '700', fontSize: 13 }}>العربية</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={[styles.langBtn, language === 'en' && { backgroundColor: colors.primary }]}
                          onPress={() => setLanguage('en')}
                        >
                          <Text style={{ color: language === 'en' ? '#FFF' : colors.text, fontWeight: '700', fontSize: 13 }}>English</Text>
                        </TouchableOpacity>
                      </View>
                    </View>

                    <View style={{ flex: 1 }}>
                      <Text style={[styles.inputLabel, { color: colors.text }]}>
                        {language === 'ar' ? 'العملة' : 'Currency'}
                      </Text>
                      <View style={[styles.pickerContainer, { borderColor: colors.border, backgroundColor: colors.inputBackground, padding: 3 }]}>
                        <TouchableOpacity
                          style={[styles.langBtn, localCurrency === 'SYP' && { backgroundColor: colors.primary }]}
                          onPress={() => setLocalCurrency('SYP')}
                        >
                          <Text style={{ color: localCurrency === 'SYP' ? '#FFF' : colors.text, fontWeight: '700', fontSize: 11 }}>SYP</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={[styles.langBtn, localCurrency === 'USD' && { backgroundColor: colors.primary }]}
                          onPress={() => setLocalCurrency('USD')}
                        >
                          <Text style={{ color: localCurrency === 'USD' ? '#FFF' : colors.text, fontWeight: '700', fontSize: 11 }}>USD ($)</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  </View>

                  {/* Theme Preference */}
                  <View style={{ marginTop: 12 }}>
                    <Text style={[styles.inputLabel, { color: colors.text }]}>
                      {language === 'ar' ? 'مظهر التطبيق (المظهر النهاري / المظلم)' : 'App Theme'}
                    </Text>
                    <View style={[styles.pickerContainer, { borderColor: colors.border, backgroundColor: colors.inputBackground, padding: 4, gap: 4 }]}>
                      <TouchableOpacity
                        style={[styles.langBtn, themePreference === 'light' && { backgroundColor: colors.primary }]}
                        onPress={() => setThemePreference('light')}
                      >
                        <Text style={{ color: themePreference === 'light' ? '#FFF' : colors.text, fontWeight: '700', fontSize: 12 }}>
                          ☀️ {language === 'ar' ? 'نهاري' : 'Light'}
                        </Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[styles.langBtn, themePreference === 'dark' && { backgroundColor: colors.primary }]}
                        onPress={() => setThemePreference('dark')}
                      >
                        <Text style={{ color: themePreference === 'dark' ? '#FFF' : colors.text, fontWeight: '700', fontSize: 12 }}>
                          🌙 {language === 'ar' ? 'مظلم' : 'Dark'}
                        </Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[styles.langBtn, themePreference === 'system' && { backgroundColor: colors.primary }]}
                        onPress={() => setThemePreference('system')}
                      >
                        <Text style={{ color: themePreference === 'system' ? '#FFF' : colors.text, fontWeight: '700', fontSize: 12 }}>
                          🖥️ {language === 'ar' ? 'تلقائي' : 'System'}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>
              )}
            </Card>

            {/* 3. Section 3: Backup & Data Management */}
            <Card style={styles.sectionCard}>
              <TouchableOpacity
                onPress={() => setSec3Open(!sec3Open)}
                activeOpacity={0.7}
                style={[styles.accordionHeader, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}
              >
                <View style={[styles.accordionHeaderLeft, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
                  <View style={[styles.sectionIconBadge, { backgroundColor: 'rgba(139, 92, 246, 0.1)' }]}>
                    <Database size={20} color="#8B5CF6" />
                  </View>
                  <Text style={[styles.sectionTitleText, { color: colors.text }]}>
                    {language === 'ar' ? 'النسخ الاحتياطي وإدارة البيانات' : 'Backup & Data Management'}
                  </Text>
                </View>
                {sec3Open ? <ChevronUp size={20} color={colors.textSecondary} /> : <ChevronDown size={20} color={colors.textSecondary} />}
              </TouchableOpacity>

              {sec3Open && (
                <View style={styles.accordionBody}>
                  {/* Backup Encryption Password Box */}
                  <Text style={[styles.sectionHint, { color: colors.textSecondary }]}>
                    {language === 'ar'
                      ? 'تُحفظ جميع النسخ الاحتياطية مشفرة بكلمة المرور هذه لحماية بيانات المرضى. يمكنك تعديل كلمة السر واسترجاع البيانات في أي وقت.'
                      : 'All backup files are encrypted with this password to protect patient records. You can view or change it anytime.'}
                  </Text>

                  <View style={[styles.passwordBox, { backgroundColor: isDark ? '#1E293B' : '#F1F5F9', borderColor: colors.border }]}>
                    <View style={[styles.passwordHeader, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
                      <Text style={[styles.passwordLabel, { color: colors.textSecondary }]}>
                        {language === 'ar' ? 'كلمة المرور الحالية للتشفير:' : 'Current Encryption Password:'}
                      </Text>
                      <TouchableOpacity onPress={() => setShowPassword(!showPassword)} style={styles.iconBtn}>
                        {showPassword ? <EyeOff size={18} color={colors.text} /> : <Eye size={18} color={colors.text} />}
                      </TouchableOpacity>
                    </View>

                    <View style={[styles.passwordValueRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
                      <Text style={[styles.passwordText, { color: colors.primary }]}>
                        {showPassword ? backupPassword : '••••••••••••'}
                      </Text>

                      <TouchableOpacity onPress={handleCopyPassword} style={[styles.copyBtn, { backgroundColor: colors.cardBackground }]}>
                        {copied ? <Check size={16} color="#059669" /> : <Copy size={16} color={colors.text} />}
                        <Text style={{ fontSize: 12, fontWeight: '600', color: copied ? '#059669' : colors.text }}>
                          {copied ? (language === 'ar' ? 'تم النسخ' : 'Copied') : (language === 'ar' ? 'نسخ' : 'Copy')}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>

                  {isEditingPassword ? (
                    <View style={{ marginTop: 10 }}>
                      <Input
                        label={language === 'ar' ? 'كلمة المرور الجديدة' : 'New Password'}
                        value={newPasswordInput}
                        onChangeText={setNewPasswordInput}
                        placeholder="Enter new backup password..."
                        icon={Lock}
                      />
                      <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', gap: 8, marginTop: 8 }}>
                        <Button
                          title={language === 'ar' ? 'حفظ كلمة المرور' : 'Save Password'}
                          onPress={handleSaveBackupPassword}
                          style={{ flex: 1 }}
                        />
                        <Button
                          title={language === 'ar' ? 'إلغاء' : 'Cancel'}
                          variant="outline"
                          onPress={() => setIsEditingPassword(false)}
                        />
                      </View>
                    </View>
                  ) : (
                    <Button
                      title={language === 'ar' ? 'تعديل كلمة مرور التشفير' : 'Change Encryption Password'}
                      variant="outline"
                      icon={Lock}
                      onPress={() => setIsEditingPassword(true)}
                      style={{ marginTop: 8, marginBottom: 12 }}
                    />
                  )}

                  {/* Backup / Restore / Clean Actions */}
                  <View style={{ gap: 10, marginTop: 8 }}>
                    <Button
                      title={language === 'ar' ? 'تصدير نسخة احتياطية مشفرة' : 'Export Encrypted Backup'}
                      onPress={handleBackup}
                      loading={isBackingUp}
                      icon={Download}
                    />

                    <Button
                      title={language === 'ar' ? 'استعادة نسخة احتياطية' : 'Restore Backup File'}
                      onPress={handleRestore}
                      loading={isRestoring}
                      variant="outline"
                      icon={Upload}
                    />

                    <Button
                      title={language === 'ar' ? 'تنظيف صور المرضى المهجورة' : 'Clean Orphan Images'}
                      onPress={handleCleanStorage}
                      loading={isCleaningStorage}
                      variant="danger"
                      icon={Trash2}
                    />
                  </View>
                </View>
              )}
            </Card>

            {/* 4. Section 4: Advanced Settings */}
            <Card style={styles.sectionCard}>
              <TouchableOpacity
                onPress={() => setSec4Open(!sec4Open)}
                activeOpacity={0.7}
                style={[styles.accordionHeader, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}
              >
                <View style={[styles.accordionHeaderLeft, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
                  <View style={[styles.sectionIconBadge, { backgroundColor: 'rgba(245, 158, 11, 0.1)' }]}>
                    <KeyRound size={20} color="#F59E0B" />
                  </View>
                  <Text style={[styles.sectionTitleText, { color: colors.text }]}>
                    {language === 'ar' ? 'إعدادات متقدمة' : 'Advanced Settings'}
                  </Text>
                </View>
                {sec4Open ? <ChevronUp size={20} color={colors.textSecondary} /> : <ChevronDown size={20} color={colors.textSecondary} />}
              </TouchableOpacity>

              {sec4Open && (
                <View style={[styles.accordionBody, { gap: 10 }]}>
                  {/* Treatment Templates */}
                  <TouchableOpacity
                    onPress={() => {
                      onClose();
                      if (onOpenTemplates) onOpenTemplates();
                    }}
                    style={[
                      styles.advancedOptionItem,
                      {
                        backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : '#F8FAFC',
                        borderColor: colors.border,
                        flexDirection: isRTL ? 'row-reverse' : 'row',
                      },
                    ]}
                  >
                    <View style={[styles.advancedOptionIcon, { backgroundColor: 'rgba(79, 70, 229, 0.1)' }]}>
                      <ClipboardList size={20} color="#4F46E5" />
                    </View>
                    <View style={{ flex: 1, alignItems: isRTL ? 'flex-end' : 'flex-start' }}>
                      <Text style={{ fontSize: 14, fontWeight: '700', color: colors.text }}>
                        {language === 'ar' ? 'إضافة وإدارة قوالب المعالجة' : 'Manage Treatment Templates'}
                      </Text>
                      <Text style={{ fontSize: 12, color: colors.textSecondary, marginTop: 2, textAlign: isRTL ? 'right' : 'left' }}>
                        {language === 'ar' ? 'تخصيص أسماء الإجراءات والتكاليف والمواد الافتراضية' : 'Procedure names, prices & default materials'}
                      </Text>
                    </View>
                    <ChevronRight size={18} color={colors.textSecondary} style={{ transform: [{ scaleX: isRTL ? -1 : 1 }] }} />
                  </TouchableOpacity>

                  {/* Statistics & Analytics */}
                  <TouchableOpacity
                    onPress={() => {
                      onClose();
                      if (onOpenStats) onOpenStats();
                    }}
                    style={[
                      styles.advancedOptionItem,
                      {
                        backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : '#F8FAFC',
                        borderColor: colors.border,
                        flexDirection: isRTL ? 'row-reverse' : 'row',
                      },
                    ]}
                  >
                    <View style={[styles.advancedOptionIcon, { backgroundColor: 'rgba(16, 185, 129, 0.1)' }]}>
                      <BarChart3 size={20} color="#10B981" />
                    </View>
                    <View style={{ flex: 1, alignItems: isRTL ? 'flex-end' : 'flex-start' }}>
                      <Text style={{ fontSize: 14, fontWeight: '700', color: colors.text }}>
                        {language === 'ar' ? 'الإحصائيات والتحليل المالي والسريري' : 'Analytics & Statistics'}
                      </Text>
                      <Text style={{ fontSize: 12, color: colors.textSecondary, marginTop: 2, textAlign: isRTL ? 'right' : 'left' }}>
                        {language === 'ar' ? 'تقارير الديون والأرباح وسجلات العمليات' : 'Debts, profits, revenues & procedures report'}
                      </Text>
                    </View>
                    <ChevronRight size={18} color={colors.textSecondary} style={{ transform: [{ scaleX: isRTL ? -1 : 1 }] }} />
                  </TouchableOpacity>
                </View>
              )}
            </Card>
          </ScrollView>
        </View>
      </Modal>

      {/* Password Prompt Modal for Encrypted Backup Restore */}
      <Modal visible={restorePasswordPromptVisible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <Card style={[styles.promptModalCard, { backgroundColor: colors.surface }]}>
            <View style={{ alignItems: 'center', marginBottom: 12 }}>
              <ShieldAlert size={36} color={colors.primary} />
              <Text style={[styles.promptTitle, { color: colors.text, marginTop: 8 }]}>
                {language === 'ar' ? 'النسخة الاحتياطية مشفرة' : 'Encrypted Backup'}
              </Text>
              <Text style={[styles.promptSubtitle, { color: colors.textSecondary, textAlign: 'center' }]}>
                {language === 'ar'
                  ? 'يرجى إدخال كلمة مرور التشفير الخاصة بهذا الملف لتتمكن من استعادة البيانات.'
                  : 'Please enter the encryption password for this file to proceed.'}
              </Text>
            </View>

            <Input
              label={language === 'ar' ? 'كلمة مرور النسخة' : 'Backup Password'}
              value={restorePasswordInput}
              onChangeText={setRestorePasswordInput}
              secureTextEntry
              placeholder="••••••••"
              icon={Lock}
            />

            <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', gap: 10, marginTop: 16 }}>
              <Button
                title={language === 'ar' ? 'إلغاء' : 'Cancel'}
                variant="outline"
                onPress={() => setRestorePasswordPromptVisible(false)}
                style={{ flex: 1 }}
              />
              <Button
                title={language === 'ar' ? 'تأكيد واستعادة' : 'Decrypt & Restore'}
                onPress={() => {
                  if (restoreFileUri) {
                    executeRestoreProcess(restoreFileUri, restorePasswordInput);
                  }
                }}
                loading={isRestoring}
                style={{ flex: 1 }}
              />
            </View>
          </Card>
        </View>
      </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
  },
  closeBtn: {
    padding: 6,
  },
  content: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    gap: 16,
  },
  sectionCard: {
    padding: 16,
    borderRadius: 12,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 12,
  },
  sectionHint: {
    fontSize: 13,
    lineHeight: 18,
    marginBottom: 12,
  },
  rowTwo: {
    flexDirection: 'row',
    gap: 12,
    marginVertical: 8,
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 6,
  },
  pickerContainer: {
    flexDirection: 'row',
    borderRadius: 8,
    borderWidth: 1,
    overflow: 'hidden',
    height: 44,
    alignItems: 'center',
  },
  langBtn: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    height: '100%',
  },
  currencyInput: {
    flex: 1,
    paddingHorizontal: 12,
    fontSize: 14,
    fontWeight: '600',
  },
  passwordBox: {
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    marginVertical: 4,
  },
  passwordHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  passwordLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  passwordValueRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  passwordText: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 1,
  },
  copyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
  },
  iconBtn: {
    padding: 4,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  promptModalCard: {
    width: '100%',
    maxWidth: 400,
    padding: 20,
    borderRadius: 16,
  },
  promptTitle: {
    fontSize: 18,
    fontWeight: '800',
  },
  promptSubtitle: {
    fontSize: 13,
    marginTop: 4,
  },
  accordionHeader: {
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  accordionHeaderLeft: {
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  sectionIconBadge: {
    width: 36,
    height: 36,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sectionTitleText: {
    fontSize: 15,
    fontWeight: '700',
    flex: 1,
  },
  accordionBody: {
    marginTop: 14,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: 'rgba(150, 150, 150, 0.15)',
  },
  advancedOptionItem: {
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    gap: 12,
  },
  advancedOptionIcon: {
    width: 38,
    height: 38,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
