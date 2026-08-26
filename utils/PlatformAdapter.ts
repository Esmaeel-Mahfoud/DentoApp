import { Platform, Share } from 'react-native';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';

// --------------------------------------------------------
// 1. Environment Detection
// --------------------------------------------------------

export const isWeb = Platform.OS === 'web';
export const isNative = Platform.OS === 'android' || Platform.OS === 'ios';

// Check for Electron global bridge or user agents (common for custom EXE/desktop shells)
export const isElectron = typeof window !== 'undefined' && (
  !!(window as any).electron || 
  !!(window as any).ipcRenderer || 
  (typeof navigator !== 'undefined' && navigator.userAgent && navigator.userAgent.toLowerCase().indexOf('electron') > -1)
);

export const isDesktop = isWeb || isElectron;

// Safely access Electron IPC renderer if available
const getElectronBridge = () => {
  if (typeof window !== 'undefined') {
    return (window as any).electron || (window as any).ipcRenderer || null;
  }
  return null;
};

// --------------------------------------------------------
// 2. FileSystem Interface & Adapter
// --------------------------------------------------------

export interface FileSystemAdapter {
  writeTextFile(path: string, content: string, options?: { encoding?: string }): Promise<boolean>;
  readTextFile(path: string, options?: { encoding?: string }): Promise<string | null>;
  deleteFile(path: string): Promise<boolean>;
  exists(path: string): Promise<boolean>;
  makeDirectory(path: string): Promise<boolean>;
  downloadFile(url: string, targetPath: string): Promise<string | null>;
  getCacheDirectory(): string;
  getDocumentDirectory(): string;
}

export const PlatformFileSystem: FileSystemAdapter = {
  async writeTextFile(path: string, content: string, options = {}) {
    try {
      const electron = getElectronBridge();
      if (isElectron && electron && typeof electron.invoke === 'function') {
        // If Electron IPC is present, write directly to desktop file system
        await electron.invoke('fs:write-file', { path, content, options });
        return true;
      }

      if (isNative) {
        const encoding = options.encoding === 'base64' 
          ? FileSystem.EncodingType.Base64 
          : FileSystem.EncodingType.UTF8;
        await FileSystem.writeAsStringAsync(path, content, { encoding });
        return true;
      } else {
        // Web storage fallback or local virtual FS
        localStorage.setItem(path, content);
        return true;
      }
    } catch (error) {
      console.error('[PlatformAdapter] FileSystem write error:', error);
      return false;
    }
  },

  async readTextFile(path: string, options = {}) {
    try {
      const electron = getElectronBridge();
      if (isElectron && electron && typeof electron.invoke === 'function') {
        return await electron.invoke('fs:read-file', { path, options });
      }

      if (isNative) {
        const encoding = options.encoding === 'base64' 
          ? FileSystem.EncodingType.Base64 
          : FileSystem.EncodingType.UTF8;
        return await FileSystem.readAsStringAsync(path, { encoding });
      } else {
        return localStorage.getItem(path);
      }
    } catch (error) {
      console.warn('[PlatformAdapter] FileSystem read error/not found:', error);
      return null;
    }
  },

  async deleteFile(path: string) {
    try {
      const electron = getElectronBridge();
      if (isElectron && electron && typeof electron.invoke === 'function') {
        return await electron.invoke('fs:delete-file', { path });
      }

      if (isNative) {
        await FileSystem.deleteAsync(path, { idempotent: true });
        return true;
      } else {
        localStorage.removeItem(path);
        return true;
      }
    } catch (error) {
      console.error('[PlatformAdapter] FileSystem delete error:', error);
      return false;
    }
  },

  async exists(path: string) {
    try {
      const electron = getElectronBridge();
      if (isElectron && electron && typeof electron.invoke === 'function') {
        return await electron.invoke('fs:exists', { path });
      }

      if (isNative) {
        const info = await FileSystem.getInfoAsync(path);
        return info.exists;
      } else {
        return localStorage.getItem(path) !== null;
      }
    } catch (error) {
      return false;
    }
  },

  async makeDirectory(path: string) {
    try {
      const electron = getElectronBridge();
      if (isElectron && electron && typeof electron.invoke === 'function') {
        return await electron.invoke('fs:make-directory', { path });
      }

      if (isNative) {
        await FileSystem.makeDirectoryAsync(path, { intermediates: true });
        return true;
      }
      return true; // Web doesn't need physical folders
    } catch (error) {
      console.error('[PlatformAdapter] FileSystem mkdir error:', error);
      return false;
    }
  },

  async downloadFile(url: string, targetPath: string) {
    try {
      const electron = getElectronBridge();
      if (isElectron && electron && typeof electron.invoke === 'function') {
        return await electron.invoke('fs:download', { url, targetPath });
      }

      if (isNative) {
        const result = await FileSystem.downloadAsync(url, targetPath);
        return result.uri;
      } else {
        // Return URL directly as local uri for Web
        return url;
      }
    } catch (error) {
      console.error('[PlatformAdapter] FileSystem download error:', error);
      return null;
    }
  },

  getCacheDirectory() {
    if (isNative) {
      return FileSystem.cacheDirectory || '';
    }
    return 'cache/';
  },

  getDocumentDirectory() {
    if (isNative) {
      return FileSystem.documentDirectory || '';
    }
    return 'documents/';
  }
};

// --------------------------------------------------------
// 3. Sharing Interface & Adapter
// --------------------------------------------------------

export interface SharingAdapter {
  shareFile(fileUri: string, options?: { mimeType?: string; dialogTitle?: string }): Promise<boolean>;
  shareText(text: string, title?: string): Promise<boolean>;
}

export const PlatformSharing: SharingAdapter = {
  async shareFile(fileUri: string, options = {}) {
    try {
      const electron = getElectronBridge();
      if (isElectron && electron && typeof electron.invoke === 'function') {
        // Desktop app can invoke standard share or export file prompt
        return await electron.invoke('share:file', { fileUri, options });
      }

      if (isNative) {
        const available = await Sharing.isAvailableAsync();
        if (available) {
          await Sharing.shareAsync(fileUri, {
            mimeType: options.mimeType,
            dialogTitle: options.dialogTitle,
          });
          return true;
        }
      }

      // Web download fallback: if it's a file, trigger HTML5 browser download
      if (typeof window !== 'undefined') {
        const link = document.createElement('a');
        link.href = fileUri;
        // Try to extract name from URI
        const fileName = fileUri.split('/').pop() || 'exported_file';
        link.download = fileName;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        return true;
      }
      return false;
    } catch (error) {
      console.error('[PlatformAdapter] Sharing file error:', error);
      return false;
    }
  },

  async shareText(text: string, title?: string) {
    try {
      const electron = getElectronBridge();
      if (isElectron && electron && typeof electron.invoke === 'function') {
        return await electron.invoke('share:text', { text, title });
      }

      // Check standard web sharing api first
      if (typeof navigator !== 'undefined' && navigator.share) {
        await navigator.share({
          title: title || 'Share',
          text: text,
        });
        return true;
      }

      // Fallback to React Native / clipboard copy
      await Share.share({
        message: text,
        title: title || 'Dento Share',
      });
      return true;
    } catch (error) {
      console.error('[PlatformAdapter] Sharing text error:', error);
      return false;
    }
  }
};

// --------------------------------------------------------
// 4. Document Picker Interface & Adapter
// --------------------------------------------------------

export interface DocumentPickerAdapter {
  pickDocument(options?: { type?: string[]; copyToCacheDirectory?: boolean }): Promise<{ uri: string; name: string; size?: number } | null>;
}

export const PlatformDocumentPicker: DocumentPickerAdapter = {
  async pickDocument(options = {}) {
    try {
      const electron = getElectronBridge();
      if (isElectron && electron && typeof electron.invoke === 'function') {
        // Desktop Electron native dialog picking
        const result = await electron.invoke('picker:document', { options });
        if (result && !result.canceled) {
          return {
            uri: result.fileUri,
            name: result.name || result.fileUri.split('/').pop() || 'imported_file',
            size: result.size,
          };
        }
        return null;
      }

      // Use Expo DocumentPicker for Native & Web
      const result = await DocumentPicker.getDocumentAsync({
        type: options.type || ['*/*'],
        copyToCacheDirectory: options.copyToCacheDirectory !== false,
      });

      if (result.canceled || !result.assets || result.assets.length === 0) {
        return null;
      }

      const asset = result.assets[0];
      return {
        uri: asset.uri,
        name: asset.name,
        size: asset.size,
      };
    } catch (error) {
      console.error('[PlatformAdapter] Document picker error:', error);
      return null;
    }
  }
};
