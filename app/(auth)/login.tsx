import React, { useState } from 'react';
import { View, Text, ScrollView, ActivityIndicator, KeyboardAvoidingView, Platform, SafeAreaView, StatusBar, TouchableOpacity, StyleSheet, Image } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '../../context/AuthContext';
import { useTranslation } from '../../utils/translations';
import { useTheme } from '../../context/ThemeContext';
import { Lock, Mail, ShieldCheck, ArrowRight, ArrowLeft, Sparkles, Globe } from 'lucide-react-native';
import { Card, Button, Input } from '../../components/UI';

export default function Login() {
  const [email, setEmail] = useState('');
  const [pass, setPass] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login, language, setLanguage } = useAuth();
  const { t, isRTL, flexRow, textAlign } = useTranslation(language);
  const router = useRouter();

  const logoSource = require('../../assets/icon.png');
  const { colors, isDark } = useTheme();

  const handleLogin = async () => {
    if (!email || !pass) {
      setError(t('يرجى ملء جميع الحقول'));
      return;
    }
    setError('');
    setLoading(true);
    try {
      await login(email, pass);
      router.replace('/');
    } catch (err: any) {
      console.log('[Login] Error:', err);
      let message = t('خطأ في تسجيل الدخول. يرجى التأكد من البيانات.');
      if (err.code === 'auth/invalid-credential' || err.code === 'auth/user-not-found' || err.code === 'auth/wrong-password') {
        message = t('البريد الإلكتروني أو كلمة المرور غير صحيحة.');
      } else if (err.message?.includes('network') || err.message?.includes('offline')) {
        message = t('مشكلة في الاتصال بالإنترنت.');
      }
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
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
          {/* Language Selector Top Bar */}
          <View style={[styles.langBar, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
            <View style={styles.langBarTitle}>
              <Globe size={14} color={colors.textSecondary} />
              <Text style={[styles.langBarText, { color: colors.textSecondary }]}>{t('languageLabel') || 'Language'}:</Text>
            </View>
            <View style={styles.langGrid}>
              {(['ar', 'en', 'tr'] as const).map((lang) => (
                <TouchableOpacity
                   key={lang}
                   onPress={() => setLanguage(lang)}
                   style={[
                     styles.langChip,
                     language === lang 
                       ? [styles.langChipActive, { backgroundColor: colors.primaryLight, borderColor: colors.primary }] 
                       : [styles.langChipInactive, { backgroundColor: colors.surface, borderColor: colors.border }]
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
 
          {/* Header Section */}
          <View style={styles.header}>
            <View style={styles.logoContainer}>
              <Image 
                source={logoSource} 
                style={[styles.logoImage, isDark && { tintColor: colors.primary }]} 
                resizeMode="contain" 
              />
            </View>
            <Text style={[styles.logoText, { color: colors.text }]}>DentoApp</Text>
            <Text style={[styles.logoSubtitle, { color: colors.textSecondary }]}>Professional System</Text>
          </View>
 
          <View style={styles.formContainer}>
            <Card style={styles.card}>
              <View style={[styles.cardHeader, { alignItems: isRTL ? 'flex-end' : 'flex-start' }]}>
                <Text style={[styles.cardTitle, { color: colors.text }]}>{t('تسجيل الدخول')}</Text>
                <Text style={[styles.cardSubtitle, { textAlign: isRTL ? 'right' : 'left', color: colors.textSecondary }]}>
                  {t('أهلاً بك مجدداً في عيادتك الرقمية')}
                </Text>
              </View>
 
              <Input 
                label={t('البريد الإلكتروني')}
                placeholder="name@institute.com"
                icon={Mail}
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
              />
 
              <Input 
                label={t('كلمة المرور') || t('passwordKey' as any)}
                placeholder="••••••••"
                icon={Lock}
                value={pass}
                onChangeText={setPass}
                secureTextEntry
              />
 
              {error && (
                <View style={[styles.errorBanner, isDark && { backgroundColor: '#450a0a', borderColor: '#fca5a5' }]}>
                  <Text style={[styles.errorText, isDark && { color: '#f87171' }, { textAlign: isRTL ? 'right' : 'left' }]}>{error}</Text>
                </View>
              )}
 
              <Button 
                title={t('دخول النظام')} 
                onPress={handleLogin} 
                loading={loading}
                icon={isRTL ? ArrowLeft : ArrowRight}
                style={styles.submitButton}
              />
            </Card>
 
              <View style={[styles.signupLinks, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
                <Text style={[styles.signupText, { color: colors.textSecondary }]}>{t('لا تمتلك حساباً؟')}</Text>
                <TouchableOpacity onPress={() => router.push('/(auth)/signup')}>
                  <Text style={[styles.signupLinkText, { color: colors.primary }]}>{t('إنشاء حساب جديد')}</Text>
                </TouchableOpacity>
              </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles: any = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  flex1: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: 40,
  },
  langBar: {
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 8,
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
  },
  langBarTitle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  langBarText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#64748B',
  },
  langGrid: {
    flexDirection: 'row',
    gap: 8,
  },
  langChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    borderWidth: 1,
  },
  langChipActive: {
    backgroundColor: '#EEF2FF',
    borderColor: '#4F46E5',
  },
  langChipInactive: {
    backgroundColor: 'white',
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
  header: {
    marginTop: 40,
    marginBottom: 40,
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  logoContainer: {
    marginBottom: 20,
    height: 180,
    width: 180,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoImage: {
    width: '100%',
    height: '100%',
  },
  logoText: {
    fontSize: 36,
    fontWeight: '900',
    color: '#0F172A',
    textAlign: 'center',
    letterSpacing: -1,
  },
  logoSubtitle: {
    color: '#94A3B8',
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 4,
    marginTop: 6,
    fontSize: 10,
  },
  formContainer: {
    paddingHorizontal: 24,
  },
  card: {
    marginBottom: 24,
  },
  cardHeader: {
    marginBottom: 24,
  },
  cardTitle: {
    fontSize: 22,
    fontWeight: '900',
    color: '#0F172A',
    marginBottom: 6,
  },
  cardSubtitle: {
    color: '#94A3B8',
    fontWeight: '600',
    fontSize: 13,
  },
  errorBanner: {
    marginBottom: 20,
    borderRadius: 16,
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
    marginTop: 12,
  },
  signupLinks: {
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    marginBottom: 40,
    width: '100%',
  },
  signupLinkText: {
    fontWeight: '900',
    color: '#4F46E5',
    textDecorationLine: 'underline',
  },
  signupText: {
    color: '#94A3B8',
    fontWeight: '600',
  },
});
