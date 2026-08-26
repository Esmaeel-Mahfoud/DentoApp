import React, { useState } from 'react';
import { View, Text, ScrollView, ActivityIndicator, KeyboardAvoidingView, Platform, SafeAreaView, TouchableOpacity, StatusBar, StyleSheet, Image, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth, UserRole } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useTranslation } from '../../utils/translations';
import { User, Phone, Mail, Lock, Stethoscope, GraduationCap, ShieldCheck, UserCircle, ArrowLeft, ArrowRight, Package, MapPin, Camera, X, Globe } from 'lucide-react-native';
import { Card, Button, Input } from '../../components/UI';
import * as ImagePicker from 'expo-image-picker';

const roles = [
  { id: 'doctor', label: 'طبيب', icon: Stethoscope },
  { id: 'warehouse', label: 'مستودع', icon: Package },
  { id: 'admin', label: 'ادمن', icon: ShieldCheck },
];

export default function Signup() {
  const { colors, isDark } = useTheme();

  // Dynamically apply theme colors to styles
  if ((styles as any).safeArea) (styles as any).safeArea = { ...(styles as any).safeArea, backgroundColor: colors.background };
  if ((styles as any).scrollContent) (styles as any).scrollContent = { ...(styles as any).scrollContent, backgroundColor: colors.background };
  if ((styles as any).backButton) (styles as any).backButton = { ...(styles as any).backButton, backgroundColor: colors.surface, borderColor: colors.border };
  if ((styles as any).headerTitle) (styles as any).headerTitle = { ...(styles as any).headerTitle, color: colors.text };
  if ((styles as any).badgeText) (styles as any).badgeText = { ...(styles as any).badgeText, color: colors.textSecondary };
  if ((styles as any).inlineLangSelector) (styles as any).inlineLangSelector = { ...(styles as any).inlineLangSelector, backgroundColor: colors.surface, borderColor: colors.border };
  if ((styles as any).langChipInactive) (styles as any).langChipInactive = { ...(styles as any).langChipInactive, backgroundColor: colors.inputBackground, borderColor: colors.border };
  if ((styles as any).langChipTextInactive) (styles as any).langChipTextInactive = { ...(styles as any).langChipTextInactive, color: colors.textSecondary };
  if ((styles as any).roleLabel) (styles as any).roleLabel = { ...(styles as any).roleLabel, color: colors.textSecondary };
  if ((styles as any).roleButtonInactive) (styles as any).roleButtonInactive = { ...(styles as any).roleButtonInactive, backgroundColor: colors.inputBackground, borderColor: colors.inputBackground };
  if ((styles as any).roleButtonActive) (styles as any).roleButtonActive = { ...(styles as any).roleButtonActive, backgroundColor: colors.primaryLight, borderColor: colors.primary };
  if ((styles as any).roleTextInactive) (styles as any).roleTextInactive = { ...(styles as any).roleTextInactive, color: colors.textSecondary };
  if ((styles as any).roleTextActive) (styles as any).roleTextActive = { ...(styles as any).roleTextActive, color: colors.primary };
  if ((styles as any).inputLabel) (styles as any).inputLabel = { ...(styles as any).inputLabel, color: colors.textSecondary };
  if ((styles as any).pickerBtn) (styles as any).pickerBtn = { ...(styles as any).pickerBtn, backgroundColor: colors.inputBackground, borderColor: colors.border };
  if ((styles as any).pickerBtnText) (styles as any).pickerBtnText = { ...(styles as any).pickerBtnText, color: colors.textSecondary };
  if ((styles as any).imagePreviewContainer) (styles as any).imagePreviewContainer = { ...(styles as any).imagePreviewContainer, borderColor: colors.border };
  if ((styles as any).errorBanner) (styles as any).errorBanner = { ...(styles as any).errorBanner, backgroundColor: isDark ? '#450a0a' : '#FFF1F2', borderColor: isDark ? '#fca5a5' : '#FFE4E6' };
  if ((styles as any).errorText) (styles as any).errorText = { ...(styles as any).errorText, color: isDark ? '#f87171' : '#E11D48' };
  if ((styles as any).loginText) (styles as any).loginText = { ...(styles as any).loginText, color: colors.textSecondary };
  if ((styles as any).loginLinkText) (styles as any).loginLinkText = { ...(styles as any).loginLinkText, color: colors.primary };

  const { register, language, setLanguage } = useAuth();
  const { t, isRTL, flexRow, textAlign } = useTranslation(language);
  
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    role: 'doctor' as UserRole,
    certificateUrl: '',
    address: '',
    clinicAddress: '',
    profileImage: '' as string | null,
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.15,
      base64: true,
    });

    if (!result.canceled && result.assets[0].base64) {
      const b64 = result.assets[0].base64;
      // 800,000 characters base64 represents ~600KB, which safely stays under the Firestore 1MB threshold.
      if (b64.length > 800000) {
        Alert.alert(
          t('تنبيه'),
          t('حجم الصورة كبير جداً حتى مع الضغط. يرجى اختيار صورة عادية أو التقاط دقة أصغر.')
        );
        return;
      }
      setFormData({ ...formData, profileImage: `data:image/jpeg;base64,${b64}` });
    }
  };

  const handleSignup = async () => {
    setError('');
    
    if (!formData.fullName || !formData.email || !formData.phone || !formData.password) {
      setError(t('يرجى ملء جميع الحقول المطلوبة.'));
      return;
    }

    if (formData.role === 'doctor' && !formData.profileImage) {
      setError(t('يرجى التقاط أو سحب صورة للشهادة الجامعية.'));
      return;
    }

    if (formData.role === 'doctor' && !formData.clinicAddress) {
      setError(t('يرجى إدخال عنوان العيادة / المركز.'));
      return;
    }

    if (formData.role === 'warehouse' && !formData.address) {
      setError(t('يرجى تحديد موقع / عنوان المستودع.'));
      return;
    }

    setLoading(true);
    try {
      const additionalData: any = {
        fullName: formData.fullName,
        email: formData.email,
        phone: formData.phone,
        role: formData.role,
        isApproved: false,
      };

      if (formData.role === 'doctor') {
        additionalData.certificateUrl = formData.profileImage;
        additionalData.profileImage = formData.profileImage;
        additionalData.address = formData.clinicAddress;
      }

      if (formData.role === 'warehouse') {
        additionalData.address = formData.address;
      }

      await register(formData.email, formData.password, additionalData);
      router.replace('/');
    } catch (err: any) {
      let message = t('فشل إنشاء الحساب.');
      if (err.code === 'auth/email-already-in-use') {
        message = t('البريد مستخدم بالفعل.');
      } else if (err.code === 'auth/weak-password') {
        message = t('كلمة المرور ضعيفة جداً.');
      } else {
        try {
          const parsed = JSON.parse(err.message);
          message = parsed.error || message;
        } catch (e) {}
      }
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex1}
      >
        <ScrollView 
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Top Header & Language Bar */}
          <View style={[styles.langBarHeader, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
            <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
               {isRTL ? <ArrowRight size={18} color="#64748B" /> : <ArrowLeft size={18} color="#64748B" />}
            </TouchableOpacity>
            
            <View style={[styles.headerTitleContainer, { alignItems: isRTL ? 'flex-end' : 'flex-start' }]}>
               <Text style={styles.headerTitle}>{t('إنشاء حساب')}</Text>
               <View style={[styles.badgeRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
                 <Text style={styles.badgeText}>Join Our Community</Text>
               </View>
            </View>
          </View>

          {/* Inline Language Pickers for signup preview ease */}
          <View style={[styles.inlineLangSelector, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
            <Globe size={14} color="#64748B" />
            <View style={styles.langGrid}>
              {(['ar', 'en', 'tr'] as const).map((lang) => (
                <TouchableOpacity
                  key={lang}
                  onPress={() => setLanguage(lang)}
                  style={[
                    styles.langChip,
                    language === lang ? styles.langChipActive : styles.langChipInactive
                  ]}
                >
                  <Text style={[
                    styles.langChipText,
                    language === lang ? styles.langChipTextActive : styles.langChipTextInactive
                  ]}>
                    {lang === 'ar' ? 'العربية' : lang === 'en' ? 'EN' : 'TR'}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <View style={styles.formContainer}>
            <Card style={styles.card}>
              <Text style={[styles.roleLabel, { textAlign }]}>{t('نوع الحساب')}</Text>
              <View style={[styles.roleGrid, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
                {roles.map((role) => (
                  <TouchableOpacity
                    key={role.id}
                    onPress={() => setFormData({ ...formData, role: role.id as UserRole })}
                    activeOpacity={0.7}
                    style={[
                      styles.roleButton,
                      formData.role === role.id ? styles.roleButtonActive : styles.roleButtonInactive
                    ]}
                  >
                    <role.icon size={20} color={formData.role === role.id ? '#4F46E5' : '#94A3B8'} />
                    <Text style={[
                      styles.roleButtonText,
                      formData.role === role.id ? styles.roleTextActive : styles.roleTextInactive
                    ]}>{t(role.label)}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <View style={styles.inputSection}>
                <Input 
                  label={t('fullName') || t('fullNameKey' as any) || t('الاسم الكامل')} 
                  icon={User} 
                  value={formData.fullName} 
                  onChangeText={t => setFormData({...formData, fullName: t})} 
                  placeholder={formData.role === 'warehouse' ? 'MedLife Center' : 'Esmaeel Mahmoud'} 
                />
                
                <Input 
                  label={t('phone') || t('phoneKey' as any) || t('رقم الهاتف')} 
                  icon={Phone} 
                  value={formData.phone} 
                  onChangeText={t => setFormData({...formData, phone: t})} 
                  placeholder="09xx xxx xxx" 
                  keyboardType="phone-pad" 
                />
                
                <Input 
                  label={t('emailLabel') || t('البريد الإلكتروني')} 
                  icon={Mail} 
                  value={formData.email} 
                  onChangeText={t => setFormData({...formData, email: t})} 
                  placeholder="name@institute.com" 
                  keyboardType="email-address" 
                  autoCapitalize="none" 
                />
                
                {formData.role === 'doctor' && (
                  <>
                    <Input 
                      label={t('clinicAddress') || t('عنوان العيادة / المركز')} 
                      icon={MapPin} 
                      value={formData.clinicAddress} 
                      onChangeText={t => setFormData({...formData, clinicAddress: t})} 
                      placeholder={t('clinicAddressPlaceholder') || "e.g., Damascus - Mazzeh - Bldg ..."} 
                    />
                    
                    <View style={styles.imagePickerSection}>
                       <Text style={[styles.inputLabel, { textAlign }]}>{t('صورة الشهادة الجامعية')}</Text>
                       {formData.profileImage ? (
                         <View style={styles.imagePreviewContainer}>
                           <Image source={{ uri: formData.profileImage }} style={styles.imagePreview} />
                           <TouchableOpacity 
                             style={styles.removeImageBtn}
                             onPress={() => setFormData({ ...formData, profileImage: null })}
                           >
                             <X size={16} color="white" />
                           </TouchableOpacity>
                         </View>
                       ) : (
                         <TouchableOpacity style={styles.pickerBtn} onPress={pickImage}>
                           <Camera size={24} color="#4F46E5" />
                           <Text style={styles.pickerBtnText}>{t('سحب صورة من المعرض')}</Text>
                         </TouchableOpacity>
                       )}
                    </View>
                  </>
                )}

                {formData.role === 'warehouse' && (
                  <Input 
                    label={t('warehouseAddress') || t('عنوان المستودع / الموقع الرئيسي')} 
                    icon={MapPin} 
                    value={formData.address} 
                    onChangeText={t => setFormData({...formData, address: t})} 
                    placeholder={t('warehouseAddressPlaceholder') || "e.g., Damascus - Hijaz Branch"} 
                  />
                )}

                <Input 
                  label={t('كلمة المرور') || t('passwordKey' as any)} 
                  icon={Lock} 
                  value={formData.password} 
                  onChangeText={t => setFormData({...formData, password: t})} 
                  placeholder="••••••••" 
                  secureTextEntry 
                />
              </View>
              
              {error && (
                <View style={styles.errorBanner}>
                  <Text style={[styles.errorText, { textAlign }]}>{error}</Text>
                </View>
              )}

              <Button 
                title={t('إنشاء حساب')} 
                onPress={handleSignup} 
                loading={loading} 
                icon={isRTL ? ArrowLeft : ArrowRight} 
                style={styles.submitButton} 
              />
            </Card>

            <TouchableOpacity onPress={() => router.back()} style={[styles.loginLink, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
              <Text style={styles.loginText}>{t('تمتلك حساباً بالفعل؟')}</Text>
              <Text style={styles.loginLinkText}>{t('دخول')}</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles: any = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  flex1: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: 40,
    backgroundColor: '#F8FAFC',
  },
  langBarHeader: {
    paddingHorizontal: 24,
    paddingTop: 24,
    paddingBottom: 12,
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backButton: {
    height: 40,
    width: 40,
    backgroundColor: 'white',
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  headerTitleContainer: {
    flex: 1,
    paddingHorizontal: 12,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: '#0F172A',
  },
  badgeRow: {
    alignItems: 'center',
    gap: 4,
  },
  badgeText: {
    fontSize: 9,
    fontWeight: '700',
    color: '#94A3B8',
    textDecorationLine: 'underline',
  },
  inlineLangSelector: {
    marginHorizontal: 24,
    marginBottom: 16,
    padding: 12,
    backgroundColor: 'white',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#ECEFF1',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  langGrid: {
    flexDirection: 'row',
    gap: 8,
  },
  langChip: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 10,
    borderWidth: 1,
  },
  langChipActive: {
    backgroundColor: '#EEF2FF',
    borderColor: '#4F46E5',
  },
  langChipInactive: {
    backgroundColor: '#F8FAFC',
    borderColor: '#E2E8F0',
  },
  langChipText: {
    fontSize: 10,
    fontWeight: '800',
  },
  langChipTextActive: {
    color: '#4F46E5',
  },
  langChipTextInactive: {
    color: '#64748B',
  },
  formContainer: {
    paddingHorizontal: 24,
  },
  card: {
    marginBottom: 24,
    padding: 24,
  },
  roleLabel: {
    fontSize: 11,
    fontWeight: '900',
    color: '#64748B',
    textTransform: 'uppercase',
    letterSpacing: 2,
    marginBottom: 16,
  },
  roleGrid: {
    justifyContent: 'space-between',
    marginBottom: 20,
    width: '100%',
  },
  inputSection: {
    marginTop: 8,
    gap: 16,
  },
  roleButton: {
    width: '31%',
    height: 80,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
    borderWidth: 2,
    padding: 4,
  },
  roleButtonActive: {
    backgroundColor: '#EEF2FF',
    borderColor: '#4F46E5',
  },
  roleButtonInactive: {
    backgroundColor: '#F8FAFC',
    borderColor: '#F8FAFC',
  },
  roleButtonText: {
    marginTop: 4,
    fontSize: 12,
    fontWeight: '900',
    textAlign: 'center',
  },
  roleTextActive: {
    color: '#4F46E5',
  },
  roleTextInactive: {
    color: '#94A3B8',
  },
  errorBanner: {
    marginBottom: 16,
    borderRadius: 12,
    backgroundColor: '#FFF1F2',
    padding: 16,
    borderWidth: 1,
    borderColor: '#FFE4E6',
  },
  errorText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#E11D48',
  },
  submitButton: {
    marginTop: 16,
  },
  loginLink: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 40,
  },
  loginLinkText: {
    fontWeight: '900',
    color: '#4F46E5',
    textDecorationLine: 'underline',
  },
  loginText: {
    color: '#94A3B8',
    fontWeight: '600',
  },
  imagePickerSection: {
    marginVertical: 4,
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: '800',
    color: '#64748B',
    marginBottom: 8,
  },
  pickerBtn: {
    height: 100,
    backgroundColor: '#F8FAFC',
    borderRadius: 16,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  pickerBtnText: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '700',
  },
  imagePreviewContainer: {
    height: 200,
    width: '100%',
    borderRadius: 16,
    overflow: 'hidden',
    position: 'relative',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  imagePreview: {
    width: '100%',
    height: '100%',
  },
  removeImageBtn: {
    position: 'absolute',
    top: 10,
    right: 10,
    backgroundColor: 'rgba(239, 68, 68, 0.8)',
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
