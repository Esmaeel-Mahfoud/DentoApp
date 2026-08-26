const tintColorLight = '#4F46E5';
const tintColorDark = '#6366F1';

export const Colors = {
  light: {
    background: '#F8FAFC', // Slate-50
    surface: '#FFFFFF',    // White
    text: '#0F172A',       // Slate-900
    textSecondary: '#64748B', // Slate-500
    border: '#E2E8F0',     // Slate-200
    inputBackground: '#F1F5F9', // Slate-100
    primary: '#4F46E5',    // Indigo-600
    primaryLight: '#EEF2FF', // Indigo-50
    success: '#10B981',    // Emerald-500
    error: '#EF4444',      // Red-500
    warning: '#F59E0B',    // Amber-500
    tint: tintColorLight,
    tabIconDefault: '#94A3B8',
    tabIconSelected: tintColorLight,
    cardBackground: '#FFFFFF',
    shadow: 'rgba(0, 0, 0, 0.05)',
  },
  dark: {
    background: '#0F172A', // Slate-900
    surface: '#1E293B',    // Slate-800
    text: '#F8FAFC',       // Slate-50
    textSecondary: '#94A3B8', // Slate-400
    border: '#334155',     // Slate-700
    inputBackground: '#1E293B', // Slate-800
    primary: '#6366F1',    // Indigo-500
    primaryLight: '#312E81', // Indigo-950
    success: '#34D399',    // Emerald-400
    error: '#F87171',      // Red-400
    warning: '#FBBF24',    // Amber-400
    tint: tintColorDark,
    tabIconDefault: '#64748B',
    tabIconSelected: tintColorDark,
    cardBackground: '#1E293B',
    shadow: 'rgba(0, 0, 0, 0.3)',
  },
};

export default Colors;
