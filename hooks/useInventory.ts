import { useState, useEffect } from 'react';
import * as FileSystem from 'expo-file-system';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuth } from '../context/AuthContext';
import { executeSql } from '../services/sqlite';

export interface InventoryItem {
  id: string;
  name: string;
  category: string;
  quantity: number;
  unit: string;
  minQuantity: number;
  userId: string;
  company?: string;
  color?: string;
  size?: string;
}

export function useInventory() {
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const { profile } = useAuth();

  const migrateLegacyInventory = async () => {
    try {
      const isMigrated = await AsyncStorage.getItem('inventory_migrated_v1');
      if (isMigrated === 'true') {
        return;
      }

      let legacyItems: any[] = [];

      // Try loading dento_inventory_v3 first, then fallback to inventory_v2
      const v3Key = Platform.OS === 'web' ? 'dento_inventory_v3' : `${FileSystem.documentDirectory || ''}dento_inventory_v3.json`;
      const v2Key = Platform.OS === 'web' ? 'inventory_v2' : `${FileSystem.documentDirectory || ''}inventory_v2.json`;

      let v3Data: string | null = null;
      if (Platform.OS === 'web') {
        v3Data = await AsyncStorage.getItem(v3Key);
      } else {
        const fileInfo = await FileSystem.getInfoAsync(v3Key);
        if (fileInfo.exists) {
          v3Data = await FileSystem.readAsStringAsync(v3Key);
        }
      }

      if (v3Data) {
        legacyItems = JSON.parse(v3Data);
      } else {
        let v2Data: string | null = null;
        if (Platform.OS === 'web') {
          v2Data = await AsyncStorage.getItem(v2Key);
        } else {
          const fileInfo = await FileSystem.getInfoAsync(v2Key);
          if (fileInfo.exists) {
            v2Data = await FileSystem.readAsStringAsync(v2Key);
          }
        }
        if (v2Data) {
          legacyItems = JSON.parse(v2Data);
        }
      }

      if (legacyItems && legacyItems.length > 0) {
        console.log(`[SQLite Inventory Migration] Found ${legacyItems.length} legacy items. Migrating...`);
        for (const item of legacyItems) {
          try {
            await executeSql(
              'INSERT INTO inventory (id, name, category, quantity, unit, minQuantity, userId, company, color, size) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
              [
                item.id,
                item.name,
                item.category,
                Number(item.quantity || 0),
                item.unit || '',
                Number(item.minQuantity || 0),
                item.userId || '',
                item.company || '',
                item.color || '',
                item.size || ''
              ]
            );
          } catch (insertErr) {
            console.error(`[SQLite Inventory Migration] Failed to insert item ${item.id}:`, insertErr);
          }
        }
        console.log('[SQLite Inventory Migration] Successfully migrated all legacy inventory items.');
      }

      await AsyncStorage.setItem('inventory_migrated_v1', 'true');
    } catch (err) {
      console.error('[SQLite Inventory Migration] Error migrating inventory:', err);
    }
  };

  const loadItems = async () => {
    if (!profile) {
      setItems([]);
      setLoading(false);
      return;
    }
    try {
      await migrateLegacyInventory();

      const result = await executeSql(
        'SELECT * FROM inventory WHERE userId = ?',
        [profile.uid]
      );
      setItems(result.rows || []);
    } catch (err) {
      console.log('[SQLite Inventory] Load error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadItems();
  }, [profile?.uid]);

  const addItem = async (item: Omit<InventoryItem, 'id' | 'userId'>) => {
    if (!profile) return;
    try {
      const newItem: InventoryItem = {
        ...item,
        id: Math.random().toString(36).substring(2, 9),
        userId: profile.uid
      };

      await executeSql(
        'INSERT INTO inventory (id, name, category, quantity, unit, minQuantity, userId, company, color, size) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [
          newItem.id,
          newItem.name,
          newItem.category,
          Number(newItem.quantity || 0),
          newItem.unit || '',
          Number(newItem.minQuantity || 0),
          newItem.userId,
          newItem.company || '',
          newItem.color || '',
          newItem.size || ''
        ]
      );
      await loadItems();
    } catch (error) {
      console.error('[SQLite Inventory] Add error:', error);
      throw error;
    }
  };

  const updateQuantity = async (id: string, delta: number) => {
    if (!profile) return;
    try {
      // Get current quantity
      const result = await executeSql('SELECT quantity FROM inventory WHERE id = ?', [id]);
      if (result.rows && result.rows.length > 0) {
        const currentQty = Number(result.rows[0].quantity || 0);
        const newQty = Math.max(0, currentQty + delta);
        await executeSql('UPDATE inventory SET quantity = ? WHERE id = ?', [newQty, id]);
        await loadItems();
      }
    } catch (error) {
      console.error('[SQLite Inventory] Update Quantity error:', error);
      throw error;
    }
  };

  const updateItem = async (id: string, updates: Partial<InventoryItem>) => {
    if (!profile) return;
    try {
      const fields = Object.keys(updates);
      if (fields.length === 0) return;

      const setClause = fields.map(f => `${f} = ?`).join(', ');
      const params = fields.map(f => (updates as any)[f]);
      params.push(id);

      await executeSql(
        `UPDATE inventory SET ${setClause} WHERE id = ?`,
        params
      );
      await loadItems();
    } catch (error) {
      console.error('[SQLite Inventory] Update Item error:', error);
      throw error;
    }
  };

  const deleteItem = async (id: string) => {
    if (!profile) return;
    try {
      await executeSql('DELETE FROM inventory WHERE id = ?', [id]);
      await loadItems();
    } catch (error) {
      console.error('[SQLite Inventory] Delete error:', error);
      throw error;
    }
  };

  return { items, loading, addItem, updateQuantity, updateItem, deleteItem, refresh: loadItems };
}
