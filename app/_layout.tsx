import { Stack } from 'expo-router';
import { AuthProvider } from '../context/AuthContext';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, Modal, Alert } from 'react-native';
import { disableDevToolsInProduction } from '../utils/security_control';
import { initDatabase } from '../services/sqlite';
import { ThemeProvider as NavigationProvider, DefaultTheme } from '@react-navigation/native';
import { DataProvider } from '../context/DataContext';
import { ThemeProvider, useTheme } from '../context/ThemeContext';

// Safeguard logs and debuggers in production environment
disableDevToolsInProduction();

export {
  // Catch any errors thrown by the Layout component.
  ErrorBoundary,
} from 'expo-router';

export const unstable_settings = {
  // Ensure that reloading on `/modal` keeps a back button present.
  initialRouteName: '(tabs)',
};

// Prevent the splash screen from auto-hiding before asset loading is complete.
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [loaded, error] = useFonts({
    // You can add fonts here
  });

  const [dbReady, setDbReady] = useState(false);

  useEffect(() => {
    if (error) throw error;
  }, [error]);

  // Initialize SQLite Database first
  useEffect(() => {
    initDatabase()
      .then(() => setDbReady(true))
      .catch(err => {
        console.error('[SQLite] Failed to initialize database:', err);
        setDbReady(true);
      });
  }, []);

  useEffect(() => {
    if ((loaded || error) && dbReady) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [loaded, error, dbReady]);

  // Safety hide fallback after 2.5 seconds max
  useEffect(() => {
    const timer = setTimeout(() => {
      SplashScreen.hideAsync().catch(() => {});
    }, 2500);
    return () => clearTimeout(timer);
  }, []);

  return (
    <ThemeProvider>
      <RootLayoutNav />
    </ThemeProvider>
  );
}

function RootLayoutNav() {
  const { colors, isDark } = useTheme();

  const [customAlert, setCustomAlert] = useState<{
    visible: boolean;
    title: string;
    message?: string;
    buttons?: Array<{
      text?: string;
      style?: 'default' | 'cancel' | 'destructive';
      onPress?: () => void;
    }>;
  }>({
    visible: false,
    title: '',
  });

  useEffect(() => {
    Alert.alert = (title, message, buttons) => {
      setCustomAlert({
        visible: true,
        title: title || '',
        message: message || '',
        buttons: buttons,
      });
    };
  }, []);

  const handleAlertButtonPress = (btn: any) => {
    setCustomAlert(prev => ({ ...prev, visible: false }));
    if (btn && btn.onPress) {
      btn.onPress();
    }
  };

  const navTheme = {
    dark: isDark,
    colors: {
      ...DefaultTheme.colors,
      background: colors.background,
      card: colors.surface,
      text: colors.text,
      border: colors.border,
      primary: colors.primary,
    },
    fonts: DefaultTheme.fonts,
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <NavigationProvider value={navTheme}>
        <AuthProvider>
          <DataProvider>
            <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}>
              <Stack.Screen name="index" options={{ headerShown: false }} />
              <Stack.Screen name="(auth)" options={{ headerShown: false }} />
              <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            </Stack>
          </DataProvider>
        </AuthProvider>
      </NavigationProvider>

      {customAlert.visible && (
        <Modal
          visible={customAlert.visible}
          transparent
          animationType="fade"
          onRequestClose={() => setCustomAlert(prev => ({ ...prev, visible: false }))}
        >
          <View style={{
            flex: 1,
            backgroundColor: 'rgba(0,0,0,0.6)',
            justifyContent: 'center',
            alignItems: 'center',
            padding: 24,
            zIndex: 99999,
          }}>
            <View style={{
              backgroundColor: colors.surface,
              borderRadius: 20,
              padding: 24,
              width: '100%',
              maxWidth: 340,
              borderWidth: 1,
              borderColor: colors.border,
              elevation: 10,
              shadowColor: '#000',
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: 0.15,
              shadowRadius: 12,
            }}>
              <Text style={{
                fontSize: 18,
                fontWeight: '900',
                color: colors.text,
                textAlign: 'center',
                marginBottom: 12,
              }}>
                {customAlert.title}
              </Text>
              
              {customAlert.message ? (
                <Text style={{
                  fontSize: 14,
                  color: colors.textSecondary,
                  textAlign: 'center',
                  marginBottom: 24,
                  lineHeight: 20,
                }}>
                  {customAlert.message}
                </Text>
              ) : null}

              <View style={{
                flexDirection: (customAlert.buttons && customAlert.buttons.length > 2) ? 'column' : 'row-reverse',
                justifyContent: 'center',
                gap: 12,
              }}>
                {(() => {
                  const defaultButtons = customAlert.buttons && customAlert.buttons.length > 0
                    ? customAlert.buttons
                    : [{ text: /[\u0600-\u06FF]/.test(customAlert.title || customAlert.message || '') ? 'موافق' : 'OK' }];

                  return defaultButtons.map((btn, index) => {
                    const isCancel = btn.style === 'cancel';
                    const isDestructive = btn.style === 'destructive';
                    
                    let btnBg = colors.primary;
                    let btnTextColor = 'white';
                    
                    if (isCancel) {
                      btnBg = colors.inputBackground;
                      btnTextColor = colors.textSecondary;
                    } else if (isDestructive) {
                      btnBg = colors.error;
                      btnTextColor = 'white';
                    }

                    return (
                      <TouchableOpacity
                        key={index}
                        onPress={() => handleAlertButtonPress(btn)}
                        style={{
                          flex: (customAlert.buttons && customAlert.buttons.length > 2) ? undefined : 1,
                          height: 48,
                          borderRadius: 12,
                          backgroundColor: btnBg,
                          alignItems: 'center',
                          justifyContent: 'center',
                          paddingHorizontal: 16,
                        }}
                      >
                        <Text style={{
                          fontWeight: '800',
                          color: btnTextColor,
                          fontSize: 14,
                        }}>
                          {btn.text}
                        </Text>
                      </TouchableOpacity>
                    );
                  });
                })()}
              </View>
            </View>
          </View>
        </Modal>
      )}
    </View>
  );
}
