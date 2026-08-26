import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';

/**
 * Universal secure storage utility.
 * Uses expo-secure-store on Native platforms (iOS/Android) for hardware-encrypted storage.
 * Falls back to AsyncStorage on Web platform.
 */
export const secureSave = async (key: string, value: string): Promise<void> => {
  try {
    if (Platform.OS === 'web') {
      await AsyncStorage.setItem(key, value);
    } else {
      await SecureStore.setItemAsync(key, value);
    }
  } catch (error) {
    console.warn('[SecureStorage] Error saving key:', key, error);
    // Fallback save
    await AsyncStorage.setItem(key, value).catch(() => {});
  }
};

export const secureGet = async (key: string): Promise<string | null> => {
  try {
    if (Platform.OS === 'web') {
      return await AsyncStorage.getItem(key);
    } else {
      return await SecureStore.getItemAsync(key);
    }
  } catch (error) {
    console.warn('[SecureStorage] Error getting key:', key, error);
    // Fallback get
    try {
      return await AsyncStorage.getItem(key);
    } catch {
      return null;
    }
  }
};

export const secureDelete = async (key: string): Promise<void> => {
  try {
    if (Platform.OS === 'web') {
      await AsyncStorage.removeItem(key);
    } else {
      await SecureStore.deleteItemAsync(key);
    }
  } catch (error) {
    console.warn('[SecureStorage] Error deleting key:', key, error);
    // Fallback delete
    await AsyncStorage.removeItem(key).catch(() => {});
  }
};
