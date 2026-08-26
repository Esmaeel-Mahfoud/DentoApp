import { useState, useEffect } from 'react';
import { Platform } from 'react-native';
import * as FileSystem from 'expo-file-system';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuth } from '../context/AuthContext';
import { executeSql } from '../services/sqlite';

export interface TreatmentTemplate {
  id: string;
  name: string;
  materials: {
    id: string;
    name: string;
    unit: string;
    defaultQty: number;
  }[];
  doctorId: string;
  createdAt: number;
}

const TEMPLATES_FILE = (Platform.OS === 'ios' || Platform.OS === 'android')
  ? `${FileSystem.documentDirectory}treatment_templates.json`
  : 'treatment_templates_web';

export const useTemplates = () => {
  const [templates, setTemplates] = useState<TreatmentTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const { profile } = useAuth();

  const migrateLegacyTemplates = async () => {
    try {
      const isMigrated = await AsyncStorage.getItem('templates_migrated_v1');
      if (isMigrated === 'true') {
        return;
      }

      let legacyTmpls: TreatmentTemplate[] = [];

      if (Platform.OS === 'web') {
        const data = await AsyncStorage.getItem(TEMPLATES_FILE);
        if (data) {
          legacyTmpls = JSON.parse(data);
        }
      } else {
        const fileInfo = await FileSystem.getInfoAsync(TEMPLATES_FILE);
        if (fileInfo.exists) {
          const data = await FileSystem.readAsStringAsync(TEMPLATES_FILE);
          legacyTmpls = JSON.parse(data);
        }
      }

      if (legacyTmpls && legacyTmpls.length > 0) {
        console.log(`[SQLite Templates Migration] Found ${legacyTmpls.length} legacy templates. Migrating...`);
        for (const tmpl of legacyTmpls) {
          try {
            await executeSql(
              'INSERT INTO templates (id, name, materials, doctorId, createdAt) VALUES (?, ?, ?, ?, ?)',
              [
                tmpl.id,
                tmpl.name,
                JSON.stringify(tmpl.materials || []),
                tmpl.doctorId,
                tmpl.createdAt || Date.now()
              ]
            );
          } catch (insertErr) {
            console.error(`[SQLite Templates Migration] Failed to insert template ${tmpl.id}:`, insertErr);
          }
        }
        console.log(`[SQLite Templates Migration] Successfully migrated ${legacyTmpls.length} templates.`);
      }

      await AsyncStorage.setItem('templates_migrated_v1', 'true');
    } catch (err) {
      console.error('[SQLite Templates Migration] Error migrating templates:', err);
    }
  };

  const loadTemplates = async () => {
    if (!profile) {
      setTemplates([]);
      setLoading(false);
      return;
    }
    try {
      await migrateLegacyTemplates();

      const result = await executeSql(
        'SELECT * FROM templates WHERE doctorId = ?',
        [profile.uid]
      );

      const dbRows = result.rows || [];
      const parsedTemplates: TreatmentTemplate[] = dbRows.map((row: any) => {
        let parsedMaterials: any[] = [];
        try {
          parsedMaterials = typeof row.materials === 'string' ? JSON.parse(row.materials) : (row.materials || []);
        } catch {
          parsedMaterials = [];
        }

        return {
          id: row.id,
          name: row.name,
          materials: parsedMaterials,
          doctorId: row.doctorId,
          createdAt: Number(row.createdAt || Date.now())
        };
      });

      setTemplates(parsedTemplates);
    } catch (error) {
      console.error('[SQLite Templates] Load error:', error);
    } finally {
      setLoading(false);
    }
  };

  const addTemplate = async (template: Omit<TreatmentTemplate, 'id' | 'createdAt' | 'doctorId'>) => {
    if (!profile) return;
    try {
      const newTemplate: TreatmentTemplate = {
        ...template,
        id: Date.now().toString(),
        doctorId: profile.uid,
        createdAt: Date.now()
      };

      await executeSql(
        'INSERT INTO templates (id, name, materials, doctorId, createdAt) VALUES (?, ?, ?, ?, ?)',
        [
          newTemplate.id,
          newTemplate.name,
          JSON.stringify(newTemplate.materials),
          newTemplate.doctorId,
          newTemplate.createdAt
        ]
      );

      await loadTemplates();
    } catch (error) {
      console.error('[SQLite Templates] Add template error:', error);
      throw error;
    }
  };

  const deleteTemplate = async (id: string) => {
    if (!profile) return;
    try {
      await executeSql('DELETE FROM templates WHERE id = ?', [id]);
      await loadTemplates();
    } catch (error) {
      console.error('[SQLite Templates] Delete template error:', error);
      throw error;
    }
  };

  useEffect(() => {
    loadTemplates();
  }, [profile]);

  return { templates, loading, addTemplate, deleteTemplate, refresh: loadTemplates };
};
