import React, { createContext, useContext, useState, useEffect } from 'react';
import { useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Colors } from '../constants/Colors';

type ThemeType = 'light' | 'dark';
type ThemePreferenceType = 'system' | 'light' | 'dark';

interface ThemeContextType {
  theme: ThemeType;
  themePreference: ThemePreferenceType;
  setThemePreference: (pref: ThemePreferenceType) => Promise<void>;
  colors: typeof Colors.light;
  isDark: boolean;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

const THEME_PREF_KEY = 'user_theme_preference_v1';

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const systemScheme = useColorScheme();
  const [themePreference, setThemePreferenceState] = useState<ThemePreferenceType>('system');

  // Load saved preference on mount
  useEffect(() => {
    async function loadThemePreference() {
      try {
        const savedPref = await AsyncStorage.getItem(THEME_PREF_KEY);
        if (savedPref === 'light' || savedPref === 'dark' || savedPref === 'system') {
          setThemePreferenceState(savedPref);
        }
      } catch (error) {
        console.error('[ThemeContext] Failed to load theme preference:', error);
      }
    }
    loadThemePreference();
  }, []);

  const setThemePreference = async (pref: ThemePreferenceType) => {
    try {
      setThemePreferenceState(pref);
      await AsyncStorage.setItem(THEME_PREF_KEY, pref);
    } catch (error) {
      console.error('[ThemeContext] Failed to save theme preference:', error);
    }
  };

  // Determine actual active theme ('light' or 'dark')
  const theme: ThemeType = themePreference === 'system'
    ? (systemScheme === 'dark' ? 'dark' : 'light')
    : themePreference;

  const colors = Colors[theme];
  const isDark = theme === 'dark';

  return (
    <ThemeContext.Provider
      value={{
        theme,
        themePreference,
        setThemePreference,
        colors,
        isDark,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}
