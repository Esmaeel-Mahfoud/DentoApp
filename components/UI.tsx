import React, { useState } from 'react';
import { View, Text, TouchableOpacity, TextInput, ViewProps, TextProps, TouchableOpacityProps, TextInputProps, StyleSheet, ActivityIndicator, Platform } from 'react-native';
import { LucideIcon, Eye, EyeOff } from 'lucide-react-native';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

interface CardProps extends ViewProps {
  children: React.ReactNode;
}

export const Card: React.FC<CardProps> = ({ children, style, ...props }) => {
  const { colors } = useTheme();
  return (
    <View 
      style={[
        styles.card, 
        { 
          backgroundColor: colors.cardBackground, 
          borderColor: colors.border,
          shadowColor: colors.shadow 
        }, 
        style
      ]} 
      {...props}
    >
      {children}
    </View>
  );
};

interface ButtonProps extends TouchableOpacityProps {
  title: string;
  variant?: 'primary' | 'secondary' | 'outline' | 'danger';
  icon?: LucideIcon;
  loading?: boolean;
  size?: 'small' | 'medium' | 'large';
  textStyle?: TextProps['style'];
}

export const Button: React.FC<ButtonProps> = ({ 
  title, 
  variant = 'primary', 
  icon: Icon, 
  loading, 
  size = 'medium',
  style, 
  textStyle,
  ...props 
}) => {
  const { colors, isDark } = useTheme();

  const getVariantStyle = () => {
    switch (variant) {
      case 'primary': return [styles.buttonPrimary, { backgroundColor: colors.primary, shadowColor: colors.primary }];
      case 'secondary': return [styles.buttonSecondary, { backgroundColor: colors.inputBackground, borderColor: colors.border }];
      case 'outline': return [styles.buttonOutline, { borderColor: colors.border }];
      case 'danger': return [styles.buttonDanger, { backgroundColor: isDark ? '#450a0a' : '#FEF2F2', borderColor: isDark ? '#f87171' : '#FCA5A5' }];
      default: return [styles.buttonPrimary, { backgroundColor: colors.primary, shadowColor: colors.primary }];
    }
  };

  const getSizeStyle = () => {
    switch (size) {
      case 'small': return { height: 40, paddingHorizontal: 16, borderRadius: 10 };
      case 'large': return { height: 56, paddingHorizontal: 32, borderRadius: 14 };
      default: return { height: 48, paddingHorizontal: 24, borderRadius: 12 }; // touch target is at least 48px
    }
  };

  const getTextStyle = () => {
    switch (variant) {
      case 'primary': return [styles.buttonTextWhite, { color: '#FFFFFF' }];
      case 'secondary': return [styles.buttonTextDark, { color: colors.text }];
      case 'outline': return [styles.buttonTextIndigo, { color: colors.primary }];
      case 'danger': return [styles.buttonTextRose, { color: colors.error }];
      default: return [styles.buttonTextWhite, { color: '#FFFFFF' }];
    }
  };

  const getFontSizeStyle = () => {
    switch (size) {
      case 'small': return { fontSize: 13, fontWeight: '600' as const };
      case 'large': return { fontSize: 17, fontWeight: '700' as const };
      default: return { fontSize: 15, fontWeight: '600' as const };
    }
  };

  const getIconColor = () => {
    switch (variant) {
      case 'outline': return colors.primary;
      case 'danger': return colors.error;
      case 'secondary': return colors.textSecondary;
      default: return 'white';
    }
  };

  return (
    <TouchableOpacity 
      style={[styles.buttonBase, getVariantStyle(), getSizeStyle(), style]} 
      activeOpacity={0.7}
      {...props}
    >
      {loading ? (
        <ActivityIndicator color={variant === 'outline' || variant === 'secondary' ? colors.primary : 'white'} />
      ) : (
        <>
          {Icon && (
            <Icon 
              size={size === 'small' ? 16 : 20} 
              color={getIconColor()} 
            />
          )}
          <Text style={[styles.buttonTextBase, getTextStyle(), getFontSizeStyle(), textStyle]}>{title}</Text>
        </>
      )}
    </TouchableOpacity>
  );
};

interface InputProps extends TextInputProps {
  label?: string;
  icon?: LucideIcon;
  error?: string;
  labelStyle?: any;
}

export const Input = React.forwardRef<TextInput, InputProps>(({ 
  label, 
  icon: Icon, 
  error, 
  secureTextEntry, 
  style, 
  labelStyle, 
  onFocus, 
  onBlur, 
  ...props 
}, ref) => {
  const [showPassword, setShowPassword] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const isPassword = secureTextEntry === true;
  const { colors, isDark } = useTheme();

  let isRTL = false;
  try {
    const auth = useAuth();
    isRTL = auth?.language === 'ar';
  } catch (err) {
    // safe fallback
  }

  const textAlignment = props.textAlign || (isRTL ? "right" : "left");

  let paddingLeft = 16;
  let paddingRight = 16;
  if (isRTL) {
    if (Icon) {
      paddingRight = 44;
    }
    if (isPassword) {
      paddingLeft = 44;
    }
  } else {
    if (Icon) {
      paddingLeft = 44;
    }
    if (isPassword) {
      paddingRight = 44;
    }
  }

  const getNormalStyle = () => {
    return {
      borderColor: colors.border,
      backgroundColor: colors.inputBackground,
      color: colors.text,
    };
  };

  const getFocusedStyle = () => {
    return {
      borderColor: colors.primary,
      backgroundColor: colors.surface,
      color: colors.text,
    };
  };

  const getErrorStyle = () => {
    return {
      borderColor: colors.error,
      backgroundColor: isDark ? '#450a0a' : '#FEF2F2',
      color: colors.text,
    };
  };

  return (
    <View style={[styles.inputContainer, style as any]}>
      {label && (
        <Text style={[styles.inputLabel, { textAlign: isRTL ? 'right' : 'left', color: colors.textSecondary }, labelStyle]}>
          {label}
        </Text>
      )}
      <View style={styles.inputWrapper}>
        <TextInput 
          ref={ref}
          style={[
            styles.input, 
            error ? getErrorStyle() : (isFocused ? getFocusedStyle() : getNormalStyle()),
            props.multiline && { height: undefined, minHeight: 56, textAlignVertical: 'top' },
            { paddingLeft, paddingRight },
            { textAlign: textAlignment },
          ]}
          placeholderTextColor={colors.textSecondary}
          secureTextEntry={isPassword && !showPassword}
          onFocus={(e) => {
            setIsFocused(true);
            if (onFocus) onFocus(e);
          }}
          onBlur={(e) => {
            setIsFocused(false);
            if (onBlur) onBlur(e);
          }}
          {...props}
        />
        {Icon && (
          <View style={[styles.inputIcon, isRTL ? { right: 14 } : { left: 14 }]}>
            <Icon size={18} color={error ? colors.error : (isFocused ? colors.primary : colors.textSecondary)} />
          </View>
        )}
        {isPassword && (
          <TouchableOpacity 
            style={[styles.eyeIcon, isRTL ? { left: 14 } : { right: 14 }]} 
            onPress={() => setShowPassword(!showPassword)}
            activeOpacity={0.6}
          >
            {showPassword ? (
              <EyeOff size={18} color={isFocused ? colors.primary : colors.textSecondary} />
            ) : (
              <Eye size={18} color={isFocused ? colors.primary : colors.textSecondary} />
            )}
          </TouchableOpacity>
        )}
      </View>
      {error && <Text style={[styles.errorText, { textAlign: isRTL ? 'right' : 'left', color: colors.error }]}>{error}</Text>}
    </View>
  );
});

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.04,
    shadowRadius: 12,
    elevation: 3,
    borderWidth: 1,
    borderColor: '#E2E8F0', // slate-200
  },
  buttonBase: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  buttonPrimary: {
    backgroundColor: '#4F46E5', // Royal Indigo
    shadowColor: '#4F46E5',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 3,
  },
  buttonSecondary: {
    backgroundColor: '#F1F5F9', // Soft light gray
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  buttonOutline: {
    backgroundColor: 'transparent',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
  },
  buttonDanger: {
    backgroundColor: '#FEF2F2', // Soft red
    borderWidth: 1.5,
    borderColor: '#FCA5A5',
  },
  buttonTextBase: {
    fontFamily: Platform.OS === 'ios' ? 'System' : 'sans-serif',
  },
  buttonTextWhite: {
    color: '#FFFFFF',
  },
  buttonTextDark: {
    color: '#1E293B', // Slate-800
  },
  buttonTextIndigo: {
    color: '#4F46E5', // Royal Indigo
  },
  buttonTextRose: {
    color: '#DC2626', // Danger red
  },
  inputContainer: {
    marginBottom: 16,
    width: '100%',
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569', // slate-600
    marginBottom: 6,
    paddingHorizontal: 2,
  },
  inputWrapper: {
    position: 'relative',
    width: '100%',
  },
  input: {
    height: 48,
    borderRadius: 12,
    fontSize: 15,
    color: '#0F172A', // slate-900
    borderWidth: 1.5,
  },
  inputNormal: {
    borderColor: '#E2E8F0', // slate-200
    backgroundColor: '#F8FAFC', // slate-50
  },
  inputFocused: {
    borderColor: '#4F46E5', // indigo-600 focus glow
    backgroundColor: '#FFFFFF',
  },
  inputError: {
    borderColor: '#FCA5A5', // red-300
    backgroundColor: '#FEF2F2', // red-50
  },
  inputIcon: {
    position: 'absolute',
    top: 15,
  },
  eyeIcon: {
    position: 'absolute',
    top: 14,
    padding: 2,
  },
  errorText: {
    fontSize: 11,
    color: '#DC2626', // red-600
    marginTop: 5,
    paddingHorizontal: 2,
    fontWeight: '500',
  },
});
