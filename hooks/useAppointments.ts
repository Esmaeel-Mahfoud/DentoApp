import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import * as FileSystem from 'expo-file-system';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { executeSql } from '../services/sqlite';

export interface Appointment {
  id: string;
  patientName: string;
  date: string;
  time: string;
  status: 'upcoming' | 'completed' | 'cancelled' | 'archived';
  studentUid: string;
  createdAt: number;
}

const APPOINTMENTS_FILE = (Platform.OS === 'ios' || Platform.OS === 'android')
  // @ts-ignore
  ? `${FileSystem.documentDirectory || ''}dento_appointments_v4.json`
  : 'dento_appointments_v4_web';

export function useAppointments() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [archivedAppointments, setArchivedAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const { profile } = useAuth();

  const migrateLegacyAppointments = async () => {
    try {
      const isMigrated = await AsyncStorage.getItem('appointments_migrated_v1');
      if (isMigrated === 'true') {
        return;
      }

      let legacyAppts: Appointment[] = [];

      // Check Web AsyncStorage
      if (Platform.OS === 'web') {
        const data = await AsyncStorage.getItem(APPOINTMENTS_FILE);
        if (data) {
          legacyAppts = JSON.parse(data);
        }
      } else {
        // Check Native FileSystem
        const fileInfo = await FileSystem.getInfoAsync(APPOINTMENTS_FILE);
        if (fileInfo.exists) {
          const data = await FileSystem.readAsStringAsync(APPOINTMENTS_FILE);
          legacyAppts = JSON.parse(data);
        }
      }

      if (legacyAppts && legacyAppts.length > 0) {
        console.log(`[SQLite Migration] Found ${legacyAppts.length} legacy appointments. Migrating...`);
        for (const appt of legacyAppts) {
          try {
            await executeSql(
              'INSERT INTO appointments (id, patientName, date, time, status, studentUid, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?)',
              [appt.id, appt.patientName, appt.date, appt.time, appt.status, appt.studentUid, appt.createdAt]
            );
          } catch (insertErr) {
            console.error(`[SQLite Migration] Failed to insert appointment ${appt.id}:`, insertErr);
          }
        }
        console.log(`[SQLite Migration] Successfully migrated ${legacyAppts.length} appointments.`);
      }

      await AsyncStorage.setItem('appointments_migrated_v1', 'true');
    } catch (err) {
      console.error('[SQLite Migration] Error migrating appointments:', err);
    }
  };

  const loadAll = async () => {
    try {
      if (!profile) {
        setAppointments([]);
        setArchivedAppointments([]);
        setLoading(false);
        return;
      }

      // Check and execute one-time migration if needed
      await migrateLegacyAppointments();

      // Query from SQLite
      const result = await executeSql(
        'SELECT * FROM appointments WHERE studentUid = ?',
        [profile.uid]
      );

      const userAppts: Appointment[] = result.rows || [];

      // Sort by date/time
      userAppts.sort((a, b) => {
        const dateA = new Date(`${a.date} ${a.time}`).getTime();
        const dateB = new Date(`${b.date} ${b.time}`).getTime();
        return dateA - dateB;
      });

      setAppointments(userAppts.filter(a => a.status !== 'archived'));
      setArchivedAppointments(userAppts.filter(a => a.status === 'archived'));
    } catch (err) {
      console.log('[SQLite Appts] Load error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, [profile]);

  const addAppointment = async (appt: Omit<Appointment, 'id' | 'studentUid' | 'createdAt'>) => {
    if (!profile) return;
    try {
      const newAppt: Appointment = {
        ...appt,
        id: Math.random().toString(36).substring(2, 9),
        studentUid: profile.uid,
        createdAt: Date.now()
      };

      await executeSql(
        'INSERT INTO appointments (id, patientName, date, time, status, studentUid, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [newAppt.id, newAppt.patientName, newAppt.date, newAppt.time, newAppt.status, newAppt.studentUid, newAppt.createdAt]
      );

      await loadAll();
    } catch (error) {
      console.error('[SQLite Appts] Add error:', error);
      throw error;
    }
  };

  const updateStatus = async (id: string, status: Appointment['status']) => {
    setActionLoading(id);
    try {
      await executeSql(
        'UPDATE appointments SET status = ? WHERE id = ?',
        [status, id]
      );
      await loadAll();
    } catch (error) {
      console.error('[SQLite Appts] Update error:', error);
      throw error;
    } finally {
      setActionLoading(null);
    }
  };

  const deleteAppointment = async (id: string) => {
    // This bridges legacy behavior: just archives it locally
    await updateStatus(id, 'archived');
  };

  const permanentDelete = async (id: string) => {
    setActionLoading(id);
    try {
      await executeSql(
        'DELETE FROM appointments WHERE id = ?',
        [id]
      );
      await loadAll();
    } catch (error) {
      console.error('[SQLite Appts] Permanent Delete error:', error);
      throw error;
    } finally {
      setActionLoading(null);
    }
  };

  return { 
    appointments, 
    archivedAppointments, 
    addAppointment, 
    updateStatus, 
    deleteAppointment, 
    permanentDelete,
    loading, 
    actionLoading 
  };
}
