import { useState, useEffect } from 'react';
import { collection, getDocs, query, orderBy, limit } from 'firebase/firestore';
import { db } from '../services/firebase';
import { useAuth } from '../context/AuthContext';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { executeSql } from '../services/sqlite';

export interface Material {
  id: string;
  name: string;
  category: string;
  price: number;
  description: string;
  imageUrl: string;
  stock: number;
  warehouseId?: string;
}

export function useMaterials() {
  const [materials, setMaterials] = useState<Material[]>([]);
  const [loading, setLoading] = useState(true);
  const { profile } = useAuth();

  const migrateLegacyMaterials = async () => {
    try {
      const isMigrated = await AsyncStorage.getItem('materials_migrated_v1');
      if (isMigrated === 'true') {
        return;
      }

      const cached = await AsyncStorage.getItem('dento_materials_cache');
      if (cached) {
        const legacyMats: Material[] = JSON.parse(cached);
        console.log(`[SQLite Materials Migration] Found ${legacyMats.length} legacy materials. Migrating...`);
        for (const mat of legacyMats) {
          try {
            await executeSql(
              'INSERT INTO materials (id, name, category, price, description, imageUrl, stock, warehouseId) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
              [
                mat.id,
                mat.name,
                mat.category,
                Number(mat.price || 0),
                mat.description || '',
                mat.imageUrl || '',
                Number(mat.stock || 0),
                mat.warehouseId || ''
              ]
            );
          } catch (insertErr) {
            console.error(`[SQLite Materials Migration] Failed to insert material ${mat.id}:`, insertErr);
          }
        }
        console.log('[SQLite Materials Migration] Successfully migrated materials.');
      }

      await AsyncStorage.setItem('materials_migrated_v1', 'true');
    } catch (err) {
      console.error('[SQLite Materials Migration] Error:', err);
    }
  };

  const loadAll = async () => {
    try {
      if (!profile) {
        setMaterials([]);
        setLoading(false);
        return;
      }

      await migrateLegacyMaterials();

      const result = await executeSql('SELECT * FROM materials ORDER BY name');
      setMaterials(result.rows || []);
    } catch (err) {
      console.log('[SQLite Materials] Load error:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchMaterialsOnline = async (force = false) => {
    if (!profile) return;
    try {
      if (force) setLoading(true);
      const q = query(collection(db, 'materials'), orderBy('name'), limit(100));
      const querySnapshot = await getDocs(q);
      const remoteMats = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Material));

      // Sync remote materials into SQLite
      for (const mat of remoteMats) {
        const check = await executeSql('SELECT id FROM materials WHERE id = ?', [mat.id]);
        if (check.rows && check.rows.length > 0) {
          await executeSql(
            'UPDATE materials SET name = ?, category = ?, price = ?, description = ?, imageUrl = ?, stock = ?, warehouseId = ? WHERE id = ?',
            [
              mat.name,
              mat.category,
              Number(mat.price || 0),
              mat.description || '',
              mat.imageUrl || '',
              Number(mat.stock || 0),
              mat.warehouseId || '',
              mat.id
            ]
          );
        } else {
          await executeSql(
            'INSERT INTO materials (id, name, category, price, description, imageUrl, stock, warehouseId) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
            [
              mat.id,
              mat.name,
              mat.category,
              Number(mat.price || 0),
              mat.description || '',
              mat.imageUrl || '',
              Number(mat.stock || 0),
              mat.warehouseId || ''
            ]
          );
        }
      }
    } catch (error: any) {
      console.log('[SQLite Materials] Online fetch failed, relying on SQLite local rows:', error);
    } finally {
      await loadAll();
    }
  };

  useEffect(() => {
    if (profile) {
      fetchMaterialsOnline(false);
    } else {
      setMaterials([]);
      setLoading(false);
    }
  }, [profile]);

  const addMaterial = async (item: Omit<Material, 'id'>) => {
    try {
      const newMat: Material = {
        ...item,
        id: Math.random().toString(36).substring(2, 9),
      };
      await executeSql(
        'INSERT INTO materials (id, name, category, price, description, imageUrl, stock, warehouseId) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        [
          newMat.id,
          newMat.name,
          newMat.category,
          Number(newMat.price || 0),
          newMat.description || '',
          newMat.imageUrl || '',
          Number(newMat.stock || 0),
          newMat.warehouseId || ''
        ]
      );
      await loadAll();
    } catch (error) {
      console.error('[SQLite Materials] Add error:', error);
      throw error;
    }
  };

  const updateMaterial = async (id: string, updates: Partial<Material>) => {
    try {
      const fields = Object.keys(updates);
      if (fields.length === 0) return;

      const setClause = fields.map(f => `${f} = ?`).join(', ');
      const params = fields.map(f => (updates as any)[f]);
      params.push(id);

      await executeSql(
        `UPDATE materials SET ${setClause} WHERE id = ?`,
        params
      );
      await loadAll();
    } catch (error) {
      console.error('[SQLite Materials] Update error:', error);
      throw error;
    }
  };

  const deleteMaterial = async (id: string) => {
    try {
      await executeSql('DELETE FROM materials WHERE id = ?', [id]);
      await loadAll();
    } catch (error) {
      console.error('[SQLite Materials] Delete error:', error);
      throw error;
    }
  };

  return { 
    materials, 
    loading, 
    refresh: () => fetchMaterialsOnline(true), 
    addMaterial, 
    updateMaterial, 
    deleteMaterial 
  };
}
