import { Redirect } from 'expo-router';
import { useAuth } from '../context/AuthContext';
import { View, ActivityIndicator, Text, StyleSheet, TouchableOpacity, Image, StatusBar } from 'react-native';
import { useTranslation } from '../utils/translations';
import { useState, useEffect } from 'react';
import { useTheme } from '../context/ThemeContext';

export default function Index() {
  const { user, profile, loading, authError, logout, retrySync, language } = useAuth();
  const { t } = useTranslation(language || 'ar');
  const { colors, isDark } = useTheme();

  const logoSource = require('../assets/icon.png');

  if (loading) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />
        <View style={styles.splashIconContainer}>
          <Image 
            source={logoSource} 
            style={[styles.logoImage, isDark && { tintColor: colors.primary }]} 
            resizeMode="contain" 
          />
        </View>
        
        <View style={styles.branding}>
          <Text style={[styles.title, { color: colors.text }]}>DentoApp</Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>Professional System</Text>
        </View>
      </View>
    );
  }

  // If we have no user AND no cached profile, redirect to login
  if (!user && !profile) {
    return <Redirect href="/(auth)/login" />;
  }

  // If we have a profile (even if user is not fully settled yet), we can proceed
  // This allows the app to load from cache while offline.

  // If user is logged in (or we have cached UID) but profile is still loading (unlikely if loading is false)
  if (!profile) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />
        <ActivityIndicator size="large" color={colors.primary} />
        <View style={styles.branding}>
           <Text style={[styles.titleArabic, { color: colors.text }]}>{t('مزامنة البيانات...')}</Text>
           <Text style={[styles.subtitle, { color: colors.textSecondary }]}>Syncing Identity</Text>
           {(authError || !loading) && (
             <View style={{ marginTop: 24, alignItems: 'center' }}>
               <Text style={{ color: colors.error, marginBottom: 16, textAlign: 'center', paddingHorizontal: 40, fontWeight: '700' }}>
                 {authError || t('فشل تحميل الملف الشخصي. يرجى التأكد من الاتصال بالإنترنت.')}
               </Text>
               <TouchableOpacity 
                 onPress={() => {
                   retrySync();
                 }}
                 style={{ backgroundColor: colors.success, paddingVertical: 10, paddingHorizontal: 20, borderRadius: 8, marginBottom: 12 }}
               >
                 <Text style={{ color: 'white', fontWeight: 'bold' }}>{t('إعادة محاولة المزامنة')}</Text>
               </TouchableOpacity>
               <TouchableOpacity 
                 onPress={() => {
                   logout();
                 }}
                 style={{ backgroundColor: colors.inputBackground, borderWidth: 1, borderColor: colors.border, paddingVertical: 10, paddingHorizontal: 20, borderRadius: 8 }}
               >
                 <Text style={{ color: colors.textSecondary, fontWeight: 'bold' }}>{t('العودة لتسجيل الدخول')}</Text>
               </TouchableOpacity>
             </View>
           )}
        </View>
      </View>
    );
  }

  // Role based entry
  if (profile?.role === 'admin' || profile?.role === 'super_admin') {
    return <Redirect href="/(tabs)/approvals" />;
  }
  
  if (profile?.role === 'doctor' || profile?.role === 'warehouse') {
    return <Redirect href="/(tabs)" />;
  }

  // Fallback to profile if role unknown
  return <Redirect href="/(tabs)/profile" />;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF', // Clean white background as requested
  },
  splashIconContainer: {
    height: 180,
    width: 180,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoImage: {
    width: '100%',
    height: '100%',
  },
  branding: {
    marginTop: 32,
    alignItems: 'center',
  },
  title: {
    fontSize: 22,
    fontWeight: '900',
    color: '#0F172A', // High-contrast charcoal
    letterSpacing: 0.5,
  },
  titleArabic: {
    fontSize: 18,
    fontWeight: '900',
    color: '#0F172A', // High-contrast charcoal
    marginBottom: 4,
  },
  subtitle: {
    marginTop: 8,
    fontSize: 10,
    fontWeight: '900',
    color: '#64748B', // Elegant slate subtitle
    textTransform: 'uppercase',
    letterSpacing: 6,
  },
});
