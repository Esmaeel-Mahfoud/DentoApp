import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { View, Text, ScrollView, FlatList, TouchableOpacity, SafeAreaView, StatusBar, StyleSheet, ActivityIndicator, Modal, Alert, Platform, Image, BackHandler, TextInput, Dimensions, Share, TouchableWithoutFeedback, KeyboardAvoidingView, useWindowDimensions } from 'react-native';

const { width: WINDOW_WIDTH, height: WINDOW_HEIGHT } = Dimensions.get('window');

import * as MediaLibrary from 'expo-media-library';
import * as FileSystem from 'expo-file-system';
import { useData, PatientAccount, PatientImage, PatientCase, TreatmentPlan, LabCase } from '../../context/DataContext';
import { useAuth, getCurrencySymbol } from '../../context/AuthContext';
import { Redirect, useRouter } from 'expo-router';
import { useIsFocused } from '@react-navigation/native';
import * as ImagePicker from 'expo-image-picker';
import ImageViewer from 'react-native-image-zoom-viewer';
import { 
  Users, Search, Plus, ArrowLeft, Phone, Mail, 
  ChevronRight, Calendar, CreditCard, ClipboardList, 
  PlusCircle, CheckCircle2, History, Trash2, Edit2, 
  Trash, X, FileText, ImageIcon, Calculator, Sparkles, Download, FlaskConical,
  CheckSquare, Square, Share2, UploadCloud, Eye, AlertTriangle, User, Activity,
  ChevronDown
} from 'lucide-react-native';
import { Card, Button, Input } from '../../components/UI';
import DateTimePicker from '../../components/SafeDateTimePicker';
import { BackupService } from '../../services/BackupService';
import * as DocumentPicker from 'expo-document-picker';
import { useTranslation } from '../../utils/translations';
import { useTheme } from '../../context/ThemeContext';
import { calculateFinancials } from '../../utils/finance';

function wrapText(ctx: any, text: string, x: number, y: number, maxWidth: number, lineHeight: number) {
  const words = text.split(' ');
  let line = '';
  let currentY = y;

  for (let n = 0; n < words.length; n++) {
    let testLine = line + words[n] + ' ';
    let metrics = ctx.measureText(testLine);
    let testWidth = metrics.width;
    if (testWidth > maxWidth && n > 0) {
      ctx.fillText(line.trim(), x, currentY);
      line = words[n] + ' ';
      currentY += lineHeight;
    } else {
      line = testLine;
    }
  }
  ctx.fillText(line.trim(), x, currentY);
  return currentY;
}

const drawTreatmentPlanToCanvas = (
  patientName: string, 
  caseTitle: string, 
  treatmentPlan: TreatmentPlan, 
  currency: string,
  totalCost: number,
  totalPaid: number,
  profile: any
) => {
  if (typeof document === 'undefined') return '';
  const canvas = document.createElement('canvas');
  canvas.width = 800;
  canvas.height = 1000;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // 1. Background
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Decorative border
  ctx.strokeStyle = '#4F46E5';
  ctx.lineWidth = 12;
  ctx.strokeRect(6, 6, canvas.width - 12, canvas.height - 12);

  // Subtle interior border
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 2;
  ctx.strokeRect(20, 20, canvas.width - 40, canvas.height - 40);

  // 2. Header
  // Top Banner
  ctx.fillStyle = '#F8FAFC';
  ctx.fillRect(21, 21, canvas.width - 42, 160);
  ctx.fillStyle = '#EEF2FF';
  ctx.fillRect(21, 178, canvas.width - 42, 4);

  // Clinic Title
  ctx.textAlign = 'center';
  ctx.fillStyle = '#1E293B';
  ctx.font = 'bold 28px system-ui, -apple-system, sans-serif';
  const clinicName = profile?.clinicName || 'عيادة طب الأسنان التخصصية';
  ctx.fillText(clinicName, canvas.width / 2, 80);

  ctx.fillStyle = '#4F46E5';
  ctx.font = 'bold 20px system-ui, -apple-system, sans-serif';
  ctx.fillText('خطة علاج طبيّة معتمدة', canvas.width / 2, 120);

  ctx.fillStyle = '#64748B';
  ctx.font = '14px system-ui, -apple-system, sans-serif';
  ctx.fillText(new Date().toLocaleDateString('ar-EG'), canvas.width / 2, 150);

  // 3. Patient & Case Info Card
  ctx.fillStyle = '#F1F5F9';
  ctx.fillRect(50, 210, canvas.width - 100, 110);
  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 1;
  ctx.strokeRect(50, 210, canvas.width - 100, 110);

  // Labels & Values (Right aligned for Arabic RTL)
  ctx.textAlign = 'right';
  ctx.fillStyle = '#475569';
  ctx.font = 'bold 16px system-ui, -apple-system, sans-serif';
  ctx.fillText('اسم المريض:', canvas.width - 80, 250);
  ctx.fillText('الحالة الملحقة:', canvas.width - 80, 290);

  ctx.fillStyle = '#1E293B';
  ctx.font = '16px system-ui, -apple-system, sans-serif';
  ctx.fillText(patientName, canvas.width - 190, 250);
  ctx.fillText(caseTitle, canvas.width - 190, 290);

  // Plan Status (Left aligned)
  ctx.textAlign = 'left';
  ctx.fillStyle = '#475569';
  ctx.font = 'bold 16px system-ui, -apple-system, sans-serif';
  ctx.fillText('حالة الخطة:', 80, 250);
  ctx.fillStyle = '#10B981';
  ctx.font = 'bold 18px system-ui, -apple-system, sans-serif';
  ctx.fillText('نشطة ومستمرة ✅', 80, 290);

  // 4. Plan Details (Title & Notes)
  ctx.textAlign = 'right';
  ctx.fillStyle = '#1E293B';
  ctx.font = 'bold 20px system-ui, -apple-system, sans-serif';
  ctx.fillText('تفاصيل خطة العلاج:', canvas.width - 50, 360);

  // Plan Title Box
  ctx.fillStyle = '#EEF2FF';
  ctx.fillRect(50, 380, canvas.width - 100, 45);
  ctx.strokeStyle = '#C7D2FE';
  ctx.lineWidth = 1;
  ctx.strokeRect(50, 380, canvas.width - 100, 45);
  ctx.fillStyle = '#4338CA';
  ctx.font = 'bold 16px system-ui, -apple-system, sans-serif';
  ctx.fillText(treatmentPlan.title || caseTitle, canvas.width - 70, 410);

  // Plan Notes Box
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 1.5;
  ctx.fillRect(50, 440, canvas.width - 100, 140);
  ctx.strokeRect(50, 440, canvas.width - 100, 140);

  ctx.fillStyle = '#334155';
  ctx.font = '14px system-ui, -apple-system, sans-serif';
  const notesText = treatmentPlan.details || 'لا توجد ملاحظات إضافية مسجلة.';
  
  // Wrap notes text using helper
  wrapText(ctx, notesText, canvas.width - 70, 475, canvas.width - 140, 24);

  // 5. Materials List (drawn as elegant tags/chips)
  ctx.fillStyle = '#1E293B';
  ctx.font = 'bold 20px system-ui, -apple-system, sans-serif';
  ctx.fillText('المواد والأدوات المستخدمة:', canvas.width - 50, 620);

  const materials = treatmentPlan.materials || [];
  if (materials.length > 0) {
    let currentX = canvas.width - 50;
    let currentY = 650;
    ctx.font = '13px system-ui, -apple-system, sans-serif';

    materials.forEach((mat) => {
      const textWidth = ctx.measureText(mat).width;
      const chipWidth = textWidth + 24;
      const chipHeight = 32;

      if (currentX - chipWidth < 50) {
        currentX = canvas.width - 50;
        currentY += 40;
      }

      ctx.fillStyle = '#ECFDF5';
      ctx.strokeStyle = '#A7F3D0';
      ctx.lineWidth = 1;
      
      ctx.beginPath();
      if ((ctx as any).roundRect) {
        (ctx as any).roundRect(currentX - chipWidth, currentY, chipWidth, chipHeight, 16);
      } else {
        ctx.rect(currentX - chipWidth, currentY, chipWidth, chipHeight);
      }
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#065F46';
      ctx.textAlign = 'center';
      ctx.fillText(mat, currentX - (chipWidth / 2), currentY + 20);

      currentX -= (chipWidth + 10);
    });
  } else {
    ctx.fillStyle = '#94A3B8';
    ctx.font = 'italic 14px system-ui, -apple-system, sans-serif';
    ctx.fillText('لم يتم تحديد أي مواد إضافية لهذه الخطة العلاجية.', canvas.width - 70, 660);
  }

  // 6. Financial Summary Box
  ctx.fillStyle = '#F8FAFC';
  ctx.fillRect(50, 750, canvas.width - 100, 120);
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 1;
  ctx.strokeRect(50, 750, canvas.width - 100, 120);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#475569';
  ctx.font = 'bold 14px system-ui, -apple-system, sans-serif';
  ctx.fillText('إجمالي تكلفة العلاج:', canvas.width - 80, 790);
  ctx.fillText('إجمالي المبالغ المدفوعة:', canvas.width - 80, 835);

  const remaining = totalCost - totalPaid;
  ctx.fillText('المبلغ المتبقي:', 300, 810);

  ctx.fillStyle = '#1E293B';
  ctx.font = '16px system-ui, -apple-system, sans-serif';
  ctx.fillText(`${totalCost.toLocaleString()} ${currency}`, canvas.width - 240, 790);
  ctx.fillText(`${totalPaid.toLocaleString()} ${currency}`, canvas.width - 240, 835);

  ctx.fillStyle = '#EF4444';
  ctx.font = 'bold 18px system-ui, -apple-system, sans-serif';
  ctx.fillText(`${remaining.toLocaleString()} ${currency}`, 150, 810);

  // 7. Footer
  ctx.fillStyle = '#EEF2FF';
  ctx.fillRect(21, 890, canvas.width - 42, 85);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#4F46E5';
  ctx.font = 'bold 15px system-ui, -apple-system, sans-serif';
  ctx.fillText('نتمنى لك دائماً ابتسامة صحيّة وجميلة ✨ عيادتنا في خدمتكم دائماً', canvas.width / 2, 925);

  ctx.fillStyle = '#64748B';
  ctx.font = '12px system-ui, -apple-system, sans-serif';
  const phone = profile?.phone || '';
  ctx.fillText(phone ? `للاستفسار والتواصل: ${phone}` : 'برنامج إدارة العيادة الذكي', canvas.width / 2, 950);

  return canvas.toDataURL('image/png');
};

interface PatientCardItemProps {
  acc: PatientAccount;
  isSelected: boolean;
  selectedIdsLength: number;
  onLongPress: (id: string) => void;
  onPress: (acc: PatientAccount) => void;
  getCurrencySymbol: (profile: any, currency: any) => string;
  profile: any;
  localCurrency: any;
  language: string;
  assistants: any[];
  t: (key: string) => string;
  flexRow: 'row' | 'row-reverse';
  flexStart: 'flex-start' | 'flex-end';
  flexEnd: 'flex-start' | 'flex-end';
  textAlign: 'left' | 'right';
  textAlignRev: 'left' | 'right';
  isRTL: boolean;
  styles: any;
}

const PatientCardItem = React.memo(function PatientCardItem({
  acc,
  isSelected,
  selectedIdsLength,
  onLongPress,
  onPress,
  getCurrencySymbol,
  profile,
  localCurrency,
  language,
  assistants,
  t,
  flexRow,
  flexStart,
  flexEnd,
  textAlign,
  textAlignRev,
  isRTL,
  styles
}: PatientCardItemProps) {
  const activeCases = useMemo(() => acc.cases.filter(c => c.status === 'active'), [acc.cases]);
  const totalRemaining = useMemo(() => acc.cases.reduce((sum, c) => {
    const paid = c.payments.reduce((pSum, p) => pSum + p.amount, 0);
    return sum + (c.totalCost - paid);
  }, 0), [acc.cases]);

  const assignedDocName = useMemo(() => {
    return (!acc.assignedDoctorId || acc.assignedDoctorId === 'main') 
      ? (language === 'ar' ? 'الأساسي' : 'Main') 
      : (assistants.find(a => a.id === acc.assignedDoctorId)?.name || (language === 'ar' ? 'مساعد' : 'Assistant'));
  }, [acc.assignedDoctorId, assistants, language]);

  const handleLongPress = useCallback(() => {
    onLongPress(acc.id);
  }, [acc.id, onLongPress]);

  const handlePress = useCallback(() => {
    if (selectedIdsLength > 0) {
      onLongPress(acc.id);
    } else {
      onPress(acc);
    }
  }, [acc, selectedIdsLength, onLongPress, onPress]);

  return (
    <TouchableOpacity 
      activeOpacity={0.7} 
      onLongPress={handleLongPress}
      onPress={handlePress}
    >
      <Card style={[styles.patientCard, isSelected && styles.selectedPatientCard, { borderRadius: 16, borderLeftWidth: 4, borderLeftColor: totalRemaining > 0 ? '#FDA4AF' : '#A7F3D0', padding: 14 }]}>
        <View style={[styles.patientRow, { flexDirection: flexRow, alignItems: 'center' }]}>
          <View style={[styles.patientIcon, { backgroundColor: totalRemaining > 0 ? '#FFF1F2' : '#F0FDF4', borderRadius: 14, width: 44, height: 44 }]}>
             {selectedIdsLength > 0 ? (
               isSelected ? <CheckSquare size={22} color="#4F46E5" /> : <Square size={22} color="#CBD5E1" />
             ) : (
               <Users size={20} color={totalRemaining > 0 ? '#F43F5E' : '#10B981'} />
             )}
          </View>
          <View style={[styles.patientMainInfo, { alignItems: flexStart, paddingHorizontal: 12 }]}>
             <Text style={[styles.patientName, { textAlign, fontSize: 15, fontWeight: '700', color: '#0F172A' }]}>{acc.patientName}</Text>
             <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginTop: 4 }}>
               <View style={{ backgroundColor: '#EEF2FF', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8, borderWidth: 1, borderColor: '#D9F99D' }}>
                 <Text style={{ fontSize: 10, color: '#4F46E5', fontWeight: 'bold' }}>
                   {activeCases.length} {t('حالات نشطة' as any)}
                 </Text>
               </View>
               <View style={{ backgroundColor: '#F0FDF4', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8, borderWidth: 1, borderColor: '#BBF7D0' }}>
                 <Text style={{ fontSize: 10, color: '#166534', fontWeight: 'bold' }}>
                   {assignedDocName} 👨‍⚕️
                 </Text>
               </View>
             </View>
          </View>
          <View style={[styles.debtInfo, { alignItems: flexEnd, marginRight: isRTL ? 0 : 8, marginLeft: isRTL ? 8 : 0 }]}>
             <Text style={[styles.debtLabel, { textAlign: textAlignRev, fontSize: 8, color: '#94A3B8', fontWeight: 'bold' }]}>{t('المتبقي الكلي')}</Text>
             {totalRemaining > 0 ? (
               <View style={{ backgroundColor: '#FFE4E6', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10, borderWidth: 1, borderColor: '#FECDD3', marginTop: 3 }}>
                 <Text style={{ fontSize: 11, color: '#9F1239', fontWeight: 'bold' }}>
                   {totalRemaining.toLocaleString()} {getCurrencySymbol(profile, localCurrency)}
                 </Text>
               </View>
             ) : (
               <View style={{ backgroundColor: '#D1FAE5', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10, borderWidth: 1, borderColor: '#A7F3D0', marginTop: 3 }}>
                 <Text style={{ fontSize: 11, color: '#065F46', fontWeight: 'bold' }}>
                   {language === 'ar' ? 'مسدد بالكامل' : 'Fully Paid'}
                 </Text>
               </View>
             )}
          </View>
          {selectedIdsLength === 0 && <ChevronRight size={18} color="#CBD5E1" />}
        </View>
      </Card>
    </TouchableOpacity>
  );
});

const COUNTRIES = [
  { nameAr: 'سوريا', nameEn: 'Syria', code: '+963', flag: '🇸🇾' },
  { nameAr: 'السعودية', nameEn: 'Saudi Arabia', code: '+966', flag: '🇸🇦' },
  { nameAr: 'الإمارات', nameEn: 'UAE', code: '+971', flag: '🇦🇪' },
  { nameAr: 'مصر', nameEn: 'Egypt', code: '+20', flag: '🇪🇬' },
  { nameAr: 'الأردن', nameEn: 'Jordan', code: '+962', flag: '🇯🇴' },
  { nameAr: 'العراق', nameEn: 'Iraq', code: '+964', flag: '🇮🇶' },
  { nameAr: 'لبنان', nameEn: 'Lebanon', code: '+961', flag: '🇱🇧' },
  { nameAr: 'تركيا', nameEn: 'Turkey', code: '+90', flag: '🇹🇷' },
  { nameAr: 'الكويت', nameEn: 'Kuwait', code: '+965', flag: '🇰🇼' },
  { nameAr: 'قطر', nameEn: 'Qatar', code: '+974', flag: '🇶🇦' },
  { nameAr: 'عمان', nameEn: 'Oman', code: '+968', flag: '🇴🇲' },
  { nameAr: 'البحرين', nameEn: 'Bahrain', code: '+973', flag: '🇧🇭' },
  { nameAr: 'اليمن', nameEn: 'Yemen', code: '+967', flag: '🇾🇪' },
  { nameAr: 'فلسطين', nameEn: 'Palestine', code: '+970', flag: '🇵🇸' },
  { nameAr: 'تونس', nameEn: 'Tunisia', code: '+216', flag: '🇹🇳' },
  { nameAr: 'الجزائر', nameEn: 'Algeria', code: '+213', flag: '🇩🇿' },
  { nameAr: 'المغرب', nameEn: 'Morocco', code: '+212', flag: '🇲🇦' },
  { nameAr: 'ليبيا', nameEn: 'Libya', code: '+218', flag: '🇱🇾' },
  { nameAr: 'السودان', nameEn: 'Sudan', code: '+249', flag: '🇸🇩' },
  { nameAr: 'الولايات المتحدة', nameEn: 'USA', code: '+1', flag: '🇺🇸' },
  { nameAr: 'المملكة المتحدة', nameEn: 'UK', code: '+44', flag: '🇬🇧' },
  { nameAr: 'ألمانيا', nameEn: 'Germany', code: '+49', flag: '🇩🇪' },
  { nameAr: 'فرنسا', nameEn: 'France', code: '+33', flag: '🇫🇷' },
  { nameAr: 'كندا', nameEn: 'Canada', code: '+1', flag: '🇨🇦' },
  { nameAr: 'أستراليا', nameEn: 'Australia', code: '+61', flag: '🇦🇺' },
  { nameAr: 'السويد', nameEn: 'Sweden', code: '+46', flag: '🇸🇪' },
  { nameAr: 'روسيا', nameEn: 'Russia', code: '+7', flag: '🇷🇺' },
  { nameAr: 'الصين', nameEn: 'China', code: '+86', flag: '🇨🇳' },
  { nameAr: 'الهند', nameEn: 'India', code: '+91', flag: '🇮🇳' },
  { nameAr: 'إيطاليا', nameEn: 'Italy', code: '+39', flag: '🇮🇹' },
  { nameAr: 'إسبانيا', nameEn: 'Spain', code: '+34', flag: '🇪🇸' },
  { nameAr: 'هولندا', nameEn: 'Netherlands', code: '+31', flag: '🇳🇱' },
  { nameAr: 'بلجيكا', nameEn: 'Belgium', code: '+32', flag: '🇧🇪' },
  { nameAr: 'سويسرا', nameEn: 'Switzerland', code: '+41', flag: '🇨🇭' },
  { nameAr: 'اليابان', nameEn: 'Japan', code: '+81', flag: '🇯🇵' },
  { nameAr: 'كوريا الجنوبية', nameEn: 'South Korea', code: '+82', flag: '🇰🇷' },
  { nameAr: 'البرازيل', nameEn: 'Brazil', code: '+55', flag: '🇧🇷' },
  { nameAr: 'الأرجنتين', nameEn: 'Argentina', code: '+54', flag: '🇦🇷' },
  { nameAr: 'ماليزيا', nameEn: 'Malaysia', code: '+60', flag: '🇲🇾' },
  { nameAr: 'إندونيسيا', nameEn: 'Indonesia', code: '+62', flag: '🇮🇩' },
  { nameAr: 'أوكرانيا', nameEn: 'Ukraine', code: '+380', flag: '🇺🇦' },
  { nameAr: 'بولندا', nameEn: 'Poland', code: '+48', flag: '🇵🇱' },
  { nameAr: 'رومانيا', nameEn: 'Romania', code: '+40', flag: '🇷🇴' },
  { nameAr: 'اليونان', nameEn: 'Greece', code: '+30', flag: '🇬🇷' },
  { nameAr: 'البرتغال', nameEn: 'Portugal', code: '+351', flag: '🇵🇹' },
  { nameAr: 'النمسا', nameEn: 'Austria', code: '+43', flag: '🇦🇹' },
  { nameAr: 'النرويج', nameEn: 'Norway', code: '+47', flag: '🇳🇴' },
  { nameAr: 'الدنمارك', nameEn: 'Denmark', code: '+45', flag: '🇩🇰' },
  { nameAr: 'فنلندا', nameEn: 'Finland', code: '+358', flag: '🇫🇮' },
  { nameAr: 'أيرلندا', nameEn: 'Ireland', code: '+353', flag: '🇮🇪' },
  { nameAr: 'نيوزيلندا', nameEn: 'New Zealand', code: '+64', flag: '🇳🇿' },
  { nameAr: 'باكستان', nameEn: 'Pakistan', code: '+92', flag: '🇵🇰' },
  { nameAr: 'إران', nameEn: 'Iran', code: '+98', flag: '🇮🇷' },
  { nameAr: 'أفغانستان', nameEn: 'Afghanistan', code: '+93', flag: '🇦🇫' },
  { nameAr: 'أذربيجان', nameEn: 'Azerbaijan', code: '+994', flag: '🇦🇿' },
  { nameAr: 'قبرص', nameEn: 'Cyprus', code: '+357', flag: '🇨🇾' },
  { nameAr: 'جورجيا', nameEn: 'Georgia', code: '+995', flag: '🇬🇪' },
  { nameAr: 'المجر', nameEn: 'Hungary', code: '+36', flag: '🇭🇺' },
  { nameAr: 'كرواتيا', nameEn: 'Croatia', code: '+385', flag: '🇭🇷' },
  { nameAr: 'بلغاريا', nameEn: 'Bulgaria', code: '+359', flag: '🇧🇬' },
  { nameAr: 'صربيا', nameEn: 'Serbia', code: '+381', flag: '🇷🇸' },
  { nameAr: 'سلوفاكيا', nameEn: 'Slovakia', code: '+421', flag: '🇸🇰' },
  { nameAr: 'سلوفينيا', nameEn: 'Slovenia', code: '+386', flag: '🇸🇮' },
  { nameAr: 'جمهورية التشيك', nameEn: 'Czechia', code: '+420', flag: '🇨🇿' }
];

export default function AccountsScreen() {
  const router = useRouter();
  const isFocused = useIsFocused();
  const { profile, localCurrency, language } = useAuth();
  const { t, isRTL, flexRow, flexRowRev, textAlign, textAlignRev, flexStart, flexEnd } = useTranslation(language);
  const { colors, isDark } = useTheme();

  const { width } = useWindowDimensions();
  const isWide = width >= 768;

  // Dynamic RTL/LTR style patches for AccountsScreen
  const dir = isRTL ? 'row-reverse' : 'row';
  (styles as any).flexRowCenter = { ...(styles as any).flexRowCenter, flexDirection: dir };
  (styles as any).flexRowBetween = { ...(styles as any).flexRowBetween, flexDirection: dir };
  (styles as any).modalFooter = { ...(styles as any).modalFooter, flexDirection: dir };
  (styles as any).summaryRow = { ...(styles as any).summaryRow, flexDirection: dir };
  (styles as any).caseHeader = { ...(styles as any).caseHeader, flexDirection: dir };
  (styles as any).caseStats = { ...(styles as any).caseStats, flexDirection: dir };
  (styles as any).paymentInfo = { ...(styles as any).paymentInfo, flexDirection: dir };
  (styles as any).caseActions = { ...(styles as any).caseActions, flexDirection: dir };
  (styles as any).modalHeader = { ...(styles as any).modalHeader, flexDirection: dir };
  (styles as any).tabContainer = { ...(styles as any).tabContainer, flexDirection: dir };
  (styles as any).cardHeaderSmall = { ...(styles as any).cardHeaderSmall, flexDirection: dir };
  (styles as any).medicalActions = { ...(styles as any).medicalActions, flexDirection: dir };
  
  (styles as any).caseTitleRow = { ...(styles as any).caseTitleRow, alignItems: isRTL ? 'flex-end' : 'flex-start' };
  (styles as any).totalValueContainer = { ...(styles as any).totalValueContainer, alignItems: isRTL ? 'flex-end' : 'flex-start' };
  (styles as any).paymentAmountCol = { ...(styles as any).paymentAmountCol, alignItems: isRTL ? 'flex-end' : 'flex-start' };

  if (isWide) {
    (styles as any).modalOverlay = { 
      ...(styles as any).modalOverlay, 
      justifyContent: 'center', 
      alignItems: 'center',
      padding: 40,
    };
    (styles as any).modalContentGlue = { 
      ...(styles as any).modalContentGlue, 
      justifyContent: 'center', 
      alignItems: 'center',
      flex: 0,
    };
    (styles as any).bottomSheetCard = { 
      ...(styles as any).bottomSheetCard, 
      width: '100%',
      maxWidth: 600,
      borderRadius: 24,
      borderTopLeftRadius: 24,
      borderTopRightRadius: 24,
      paddingBottom: 24,
      elevation: 20,
    };
  }

  // Safely apply dynamic theme colors to the styles object inside AccountsScreen
  if ((styles as any).container) (styles as any).container = { ...(styles as any).container, backgroundColor: colors.background };
  if ((styles as any).appBar) {
    (styles as any).appBar = {
      ...(styles as any).appBar,
      backgroundColor: colors.surface,
      borderBottomColor: colors.border
    };
  }
  if ((styles as any).headerTitle) (styles as any).headerTitle = { ...(styles as any).headerTitle, color: colors.text };
  if ((styles as any).headerSubtitle) (styles as any).headerSubtitle = { ...(styles as any).headerSubtitle, color: colors.textSecondary };
  if ((styles as any).backButton) {
    (styles as any).backButton = {
      ...(styles as any).backButton,
      backgroundColor: colors.inputBackground,
      borderColor: colors.border
    };
  }
  if ((styles as any).searchHeader) (styles as any).searchHeader = { ...(styles as any).searchHeader, backgroundColor: colors.background };
  if ((styles as any).patientCard) {
    (styles as any).patientCard = {
      ...(styles as any).patientCard,
      backgroundColor: colors.surface,
      borderColor: colors.border,
      borderWidth: 1,
    };
  }
  if ((styles as any).selectedPatientCard) {
    (styles as any).selectedPatientCard = {
      ...(styles as any).selectedPatientCard,
      borderColor: colors.primary,
      backgroundColor: colors.primaryLight
    };
  }
  if ((styles as any).patientIcon) (styles as any).patientIcon = { ...(styles as any).patientIcon, backgroundColor: colors.inputBackground };
  if ((styles as any).patientName) (styles as any).patientName = { ...(styles as any).patientName, color: colors.text };
  if ((styles as any).caseBadge) (styles as any).caseBadge = { ...(styles as any).caseBadge, color: colors.primary, backgroundColor: colors.primaryLight };
  if ((styles as any).debtLabel) (styles as any).debtLabel = { ...(styles as any).debtLabel, color: colors.textSecondary };
  if ((styles as any).emptyText) (styles as any).emptyText = { ...(styles as any).emptyText, color: colors.textSecondary };
  if ((styles as any).loadingText) (styles as any).loadingText = { ...(styles as any).loadingText, color: colors.textSecondary };
  if ((styles as any).fab) (styles as any).fab = { ...(styles as any).fab, backgroundColor: colors.primary, borderColor: colors.surface };
  if ((styles as any).fabSmall) (styles as any).fabSmall = { ...(styles as any).fabSmall, backgroundColor: colors.primary, borderColor: colors.surface };
  if ((styles as any).caseCard) (styles as any).caseCard = { ...(styles as any).caseCard, backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1 };
  if ((styles as any).caseTitle) (styles as any).caseTitle = { ...(styles as any).caseTitle, color: colors.text };
  if ((styles as any).caseDate) (styles as any).caseDate = { ...(styles as any).caseDate, color: colors.textSecondary };
  if ((styles as any).totalLabel) (styles as any).totalLabel = { ...(styles as any).totalLabel, color: colors.textSecondary };
  if ((styles as any).totalValue) (styles as any).totalValue = { ...(styles as any).totalValue, color: colors.text };
  if ((styles as any).caseStats) (styles as any).caseStats = { ...(styles as any).caseStats, backgroundColor: colors.inputBackground };
  if ((styles as any).statDivider) (styles as any).statDivider = { ...(styles as any).statDivider, backgroundColor: colors.border };
  if ((styles as any).statLabel) (styles as any).statLabel = { ...(styles as any).statLabel, color: colors.textSecondary };
  if ((styles as any).statValue) (styles as any).statValue = { ...(styles as any).statValue, color: colors.text };
  if ((styles as any).paymentsList) (styles as any).paymentsList = { ...(styles as any).paymentsList, borderTopColor: colors.border };
  if ((styles as any).paymentsTitle) (styles as any).paymentsTitle = { ...(styles as any).paymentsTitle, color: colors.textSecondary };
  if ((styles as any).noPayments) (styles as any).noPayments = { ...(styles as any).noPayments, color: colors.textSecondary };
  if ((styles as any).paymentItem) {
    (styles as any).paymentItem = {
      ...(styles as any).paymentItem,
      backgroundColor: colors.inputBackground,
    };
  }
  if ((styles as any).paymentAmount) (styles as any).paymentAmount = { ...(styles as any).paymentAmount, color: colors.text };
  if ((styles as any).paymentDate) (styles as any).paymentDate = { ...(styles as any).paymentDate, color: colors.textSecondary };
  if ((styles as any).paymentNote) (styles as any).paymentNote = { ...(styles as any).paymentNote, color: colors.textSecondary };
  if ((styles as any).addPaymentBtn) (styles as any).addPaymentBtn = { ...(styles as any).addPaymentBtn, backgroundColor: colors.primaryLight };
  if ((styles as any).addPaymentText) (styles as any).addPaymentText = { ...(styles as any).addPaymentText, color: colors.primary };
  if ((styles as any).closeCaseBtn) (styles as any).closeCaseBtn = { ...(styles as any).closeCaseBtn, backgroundColor: isDark ? '#064e3b' : '#ECFDF5' };
  if ((styles as any).closeCaseText) (styles as any).closeCaseText = { ...(styles as any).closeCaseText, color: colors.success };
  if ((styles as any).deleteAccountButton) (styles as any).deleteAccountButton = { ...(styles as any).deleteAccountButton, backgroundColor: isDark ? '#450a0a' : '#FFF1F2' };
  if ((styles as any).editPaymentIcon) (styles as any).editPaymentIcon = { ...(styles as any).editPaymentIcon, backgroundColor: colors.inputBackground };
  if ((styles as any).bottomSheetCard) (styles as any).bottomSheetCard = { ...(styles as any).bottomSheetCard, backgroundColor: colors.surface };
  if ((styles as any).modalTitle) (styles as any).modalTitle = { ...(styles as any).modalTitle, color: colors.text };
  if ((styles as any).offlineBadge) (styles as any).offlineBadge = { ...(styles as any).offlineBadge, backgroundColor: colors.inputBackground };
  if ((styles as any).offlineDot) (styles as any).offlineDot = { ...(styles as any).offlineDot, backgroundColor: colors.textSecondary };
  if ((styles as any).offlineText) (styles as any).offlineText = { ...(styles as any).offlineText, color: colors.textSecondary };
  if ((styles as any).tabBorderContainer) (styles as any).tabBorderContainer = { ...(styles as any).tabBorderContainer, borderTopColor: colors.border };
  if ((styles as any).tabItem) (styles as any).tabItem = { ...(styles as any).tabItem, backgroundColor: colors.inputBackground };
  if ((styles as any).activeTabItem) {
    (styles as any).activeTabItem = {
      ...(styles as any).activeTabItem,
      backgroundColor: colors.primaryLight,
      borderColor: colors.primary
    };
  }
  if ((styles as any).tabLabel) (styles as any).tabLabel = { ...(styles as any).tabLabel, color: colors.textSecondary };
  if ((styles as any).activeTabLabel) (styles as any).activeTabLabel = { ...(styles as any).activeTabLabel, color: colors.primary };
  if ((styles as any).historyCard) (styles as any).historyCard = { ...(styles as any).historyCard, backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1 };
  if ((styles as any).cardTitleSmall) (styles as any).cardTitleSmall = { ...(styles as any).cardTitleSmall, color: colors.text };
  if ((styles as any).medicalInput) {
    (styles as any).medicalInput = {
      ...(styles as any).medicalInput,
      backgroundColor: colors.inputBackground,
      color: colors.text
    };
  }
  if ((styles as any).editHistoryButton) (styles as any).editHistoryButton = { ...(styles as any).editHistoryButton, backgroundColor: colors.primaryLight };
  if ((styles as any).editHistoryText) (styles as any).editHistoryText = { ...(styles as any).editHistoryText, color: colors.primary };
  if ((styles as any).medicalViewContainer) {
    (styles as any).medicalViewContainer = {
      ...(styles as any).medicalViewContainer,
      backgroundColor: colors.inputBackground,
      borderColor: colors.border
    };
  }
  if ((styles as any).medicalViewText) (styles as any).medicalViewText = { ...(styles as any).medicalViewText, color: colors.text };
  if ((styles as any).uploadCard) {
    (styles as any).uploadCard = {
      ...(styles as any).uploadCard,
      backgroundColor: colors.surface,
      borderColor: colors.border
    };
  }
  if ((styles as any).uploadIconContainer) (styles as any).uploadIconContainer = { ...(styles as any).uploadIconContainer, backgroundColor: colors.primaryLight };
  if ((styles as any).uploadTitle) (styles as any).uploadTitle = { ...(styles as any).uploadTitle, color: colors.text };
  if ((styles as any).uploadSubtitle) (styles as any).uploadSubtitle = { ...(styles as any).uploadSubtitle, color: colors.textSecondary };
  if ((styles as any).imageCard) {
    (styles as any).imageCard = {
      ...(styles as any).imageCard,
      backgroundColor: colors.surface,
      borderColor: colors.border
    };
  }
  if ((styles as any).imageFooter) (styles as any).imageFooter = { ...(styles as any).imageFooter, backgroundColor: colors.inputBackground };
  if ((styles as any).imageDate) (styles as any).imageDate = { ...(styles as any).imageDate, color: colors.textSecondary };
  if ((styles as any).imageNotePreview) (styles as any).imageNotePreview = { ...(styles as any).imageNotePreview, color: colors.textSecondary };
  if ((styles as any).deleteImageIcon) (styles as any).deleteImageIcon = { ...(styles as any).deleteImageIcon, backgroundColor: isDark ? '#450a0a' : '#FFF1F2' };
  if ((styles as any).emptyGridText) (styles as any).emptyGridText = { ...(styles as any).emptyGridText, color: colors.textSecondary };
  if ((styles as any).inputLabelSimple) (styles as any).inputLabelSimple = { ...(styles as any).inputLabelSimple, color: colors.textSecondary };
  if ((styles as any).templateBtn) {
    (styles as any).templateBtn = {
      ...(styles as any).templateBtn,
      backgroundColor: colors.inputBackground,
      borderColor: colors.border
    };
  }
  if ((styles as any).activeTemplateBtn) {
    (styles as any).activeTemplateBtn = {
      ...(styles as any).activeTemplateBtn,
      backgroundColor: colors.primaryLight,
      borderColor: colors.primary
    };
  }
  if ((styles as any).templateBtnText) (styles as any).templateBtnText = { ...(styles as any).templateBtnText, color: colors.textSecondary };
  if ((styles as any).activeTemplateBtnText) (styles as any).activeTemplateBtnText = { ...(styles as any).activeTemplateBtnText, color: colors.primary };
  if ((styles as any).loadingContainer) (styles as any).loadingContainer = { ...(styles as any).loadingContainer, backgroundColor: colors.background };
  if ((styles as any).paymentItem) (styles as any).paymentItem = { ...(styles as any).paymentItem, backgroundColor: colors.surface };
  const { 
    accounts, 
    templates, 
    assistants = [],
    loading, 
    addCase, 
    addPayment, 
    updatePayment,
    updateCaseStatus, 
    deleteCase,
    updateCase,
    deleteAccount,
    updateMedicalHistory,
    updatePatientWhatsapp,
    addPatientImage,
    deletePatientImage,
    assignPatientDoctor,
    updateTreatmentPlan,
    updateLabCase,
    fetchPatientsPaginated,
    refreshAll 
  } = useData();
  
  const [searchQuery, setSearchQuery] = useState('');
  const [searchVal, setSearchVal] = useState('');
  const [selectedDoctorFilter, setSelectedDoctorFilter] = useState<string>('all');

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearchQuery(searchVal);
    }, 400);
    return () => clearTimeout(timer);
  }, [searchVal]);

  const [paginatedPatients, setPaginatedPatients] = useState<PatientAccount[]>([]);
  const [totalPatientsCount, setTotalPatientsCount] = useState(0);
  const [totalOwedAmount, setTotalOwedAmount] = useState(0);
  const [isQueryLoading, setIsQueryLoading] = useState(false);
  const PAGE_SIZE = 20;

  const loadDynamicData = useCallback(async (q: string, doc: string, offsetValue: number, isAppend: boolean) => {
    setIsQueryLoading(true);
    try {
      const result = await fetchPatientsPaginated(q, doc, PAGE_SIZE, offsetValue);
      
      if (isAppend) {
        setPaginatedPatients(prev => {
          const existingIds = new Set(prev.map(p => p.id));
          const newPatients = result.patients.filter(p => !existingIds.has(p.id));
          return [...prev, ...newPatients];
        });
      } else {
        setPaginatedPatients(result.patients);
      }
      setTotalPatientsCount(result.totalCount);
      setTotalOwedAmount(result.totalOwed);
    } catch (err) {
      console.error('[AccountsScreen] Error fetching paginated patients:', err);
    } finally {
      setIsQueryLoading(false);
    }
  }, [fetchPatientsPaginated]);

  useEffect(() => {
    loadDynamicData(searchQuery, selectedDoctorFilter, 0, false);
  }, [searchQuery, selectedDoctorFilter, accounts, loadDynamicData]);

  const handleLoadMore = useCallback(() => {
    if (isQueryLoading || paginatedPatients.length >= totalPatientsCount) return;
    loadDynamicData(searchQuery, selectedDoctorFilter, paginatedPatients.length, true);
  }, [isQueryLoading, paginatedPatients.length, totalPatientsCount, searchQuery, selectedDoctorFilter, loadDynamicData]);
  
  // Selection state
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  if (profile?.role !== 'doctor') {
    return <Redirect href="/(tabs)/profile" />;
  }
  
  // Selection states
  const [selectedAccount, setSelectedAccount] = useState<PatientAccount | null>(null);
  const [detailsTab, setDetailsTab] = useState<'billing' | 'medical' | 'radiology'>('medical');
  const [editingCaseId, setEditingCaseId] = useState<string | null>(null);
  
  // Modal states
  const [showAddCase, setShowAddCase] = useState(false);
  const [showAddPayment, setShowAddPayment] = useState<{caseId: string, paymentId?: string, currentAmount?: number} | null>(null);
  
  // Form states
  const [caseForm, setCaseForm] = useState({ title: '', cost: '', patientName: '', expectedSessions: '', patientPhone: '' });
  const [selectedCountry, setSelectedCountry] = useState({ nameAr: 'سوريا', nameEn: 'Syria', code: '+963', flag: '🇸🇾' });
  const [countryCodeInput, setCountryCodeInput] = useState('+963');
  const [showSuggestions, setShowSuggestions] = useState(false);

  const openAddCaseModal = () => {
    setEditingCaseId(null);
    setCaseForm({ title: '', cost: '', patientName: '', expectedSessions: '', patientPhone: '' });
    setSelectedTemplateId('');
    setSelectedCountry({ nameAr: 'سوريا', nameEn: 'Syria', code: '+963', flag: '🇸🇾' });
    setCountryCodeInput('+963');
    setShowSuggestions(false);
    setShowAddCase(true);
  };
  const [paymentForm, setPaymentForm] = useState({ amount: '', date: new Date(), note: '' });
  const [medicalForm, setMedicalForm] = useState('');
  const [whatsappForm, setWhatsappForm] = useState('');
  const [editSelectedCountry, setEditSelectedCountry] = useState({ nameAr: 'سوريا', nameEn: 'Syria', code: '+963', flag: '🇸🇾' });
  const [editCountryCodeInput, setEditCountryCodeInput] = useState('+963');
  const [editPhoneBody, setEditPhoneBody] = useState('');
  const [editShowSuggestions, setEditShowSuggestions] = useState(false);
  const [isEditingMedical, setIsEditingMedical] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [isSavingHistory, setIsSavingHistory] = useState(false);

  // Radiology states
  const [viewingImage, setViewingImage] = useState<PatientImage | null>(null);
  const [imageNoteForm, setImageNoteForm] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [isSharing, setIsSharing] = useState(false);
  const [isImporting, setIsImporting] = useState(false);

  // Treatment Plan states
  const [showTreatmentPlanModal, setShowTreatmentPlanModal] = useState<{caseId: string, accountId: string} | null>(null);
  const [treatmentPlanForm, setTreatmentPlanForm] = useState<TreatmentPlan>({
    title: '',
    materials: [],
    details: '',
    expectedSessions: 1
  });
  const [newMaterialInput, setNewMaterialInput] = useState('');
  
  // Share Preview state
  const [sharePreview, setSharePreview] = useState<{
    patientName: string;
    patientCase: PatientCase;
  } | null>(null);
  
  // Lab Case inside Treatment Plan state
  const [labCaseFormInPlan, setLabCaseFormInPlan] = useState<{
    hasLabCase: boolean;
    labName: string;
    status: 'contacted' | 'sent' | 'received' | 'not_needed';
    expectedDate: string;
    notes: string;
  }>({
    hasLabCase: false,
    labName: '',
    status: 'contacted',
    expectedDate: '',
    notes: ''
  });

  const openTreatmentPlanModal = (accountId: string, patientCase: PatientCase) => {
    const plan = patientCase.treatmentPlan || {
      title: patientCase.title || '',
      materials: [],
      details: '',
      expectedSessions: 1,
      completedSessions: 0
    };
    setTreatmentPlanForm({
      title: plan.title,
      materials: [...(plan.materials || [])],
      details: plan.details || '',
      expectedSessions: plan.expectedSessions || 1,
      completedSessions: plan.completedSessions || 0
    });
    setNewMaterialInput('');

    setShowTreatmentPlanModal({ caseId: patientCase.id, accountId });
  };

  const handleSaveTreatmentPlan = async () => {
    if (!showTreatmentPlanModal) return;
    try {
      // 1. Save treatment plan
      await updateTreatmentPlan(
        showTreatmentPlanModal.accountId,
        showTreatmentPlanModal.caseId,
        treatmentPlanForm
      );

      setShowTreatmentPlanModal(null);
      Alert.alert(t('تم بنجاح'), language === 'ar' ? 'تم حفظ التغييرات بنجاح' : 'Changes saved successfully');
    } catch (error) {
      Alert.alert(t('خطأ'), t('فشل حفظ التغييرات'));
    }
  };

  // Laboratory Case states
  const [showLabCaseModal, setShowLabCaseModal] = useState<{caseId: string, accountId: string} | null>(null);
  const [labCaseForm, setLabCaseForm] = useState<{
    hasLabCase: boolean;
    labName: string;
    status: 'contacted' | 'sent' | 'received' | 'not_needed';
    expectedDate: string;
    notes: string;
  }>({
    hasLabCase: false,
    labName: '',
    status: 'sent',
    expectedDate: '',
    notes: ''
  });

  const [showExpectedDatePicker, setShowExpectedDatePicker] = useState(false);
  const [quickProgressingLabCase, setQuickProgressingLabCase] = useState<{
    accountId: string;
    caseId: string;
    labCase: LabCase;
  } | null>(null);
  const [quickProgressDate, setQuickProgressDate] = useState<Date>(new Date());
  const [showQuickDatePicker, setShowQuickDatePicker] = useState(false);

  const handleQuickProgressLabStatus = async (accountId: string, caseId: string, labCase: LabCase, forceContactedDate?: string) => {
    try {
      let nextStatus: 'contacted' | 'sent' | 'received' = 'contacted';
      let updatedCase = { ...labCase };

      if (labCase.status === 'sent') {
        nextStatus = 'contacted';
        updatedCase.status = nextStatus;
        if (forceContactedDate) {
          updatedCase.expectedDate = forceContactedDate;
        }
      } else if (labCase.status === 'contacted') {
        nextStatus = 'received';
        updatedCase.status = nextStatus;
      } else {
        return; // Already received
      }

      await updateLabCase(accountId, caseId, {
        ...updatedCase,
        updatedAt: Date.now()
      });

      Alert.alert(
        language === 'ar' ? 'تم بنجاح' : 'Success',
        language === 'ar' ? 'تم ترفيع حالة الطلب المخبري بنجاح 🎉' : 'Lab status advanced successfully 🎉'
      );
    } catch (error) {
      Alert.alert(language === 'ar' ? 'خطأ' : 'Error', language === 'ar' ? 'فشل التحديث' : 'Failed to update status');
    }
  };

  const openLabCaseModal = (accountId: string, patientCase: PatientCase) => {
    const lab = patientCase.labCase || {
      id: '',
      labName: '',
      status: 'sent',
      expectedDate: '',
      notes: '',
      updatedAt: Date.now()
    };
    setLabCaseForm({
      hasLabCase: !!patientCase.labCase,
      labName: lab.labName || '',
      status: lab.status || 'sent',
      expectedDate: lab.expectedDate || '',
      notes: lab.notes || ''
    });
    setShowLabCaseModal({ caseId: patientCase.id, accountId });
  };

  const handleSaveLabCase = async () => {
    if (!showLabCaseModal) return;
    try {
      if (!labCaseForm.hasLabCase) {
        // If toggle is off, delete the lab case
        await updateLabCase(showLabCaseModal.accountId, showLabCaseModal.caseId, undefined);
      } else {
        if (!labCaseForm.labName.trim()) {
          Alert.alert(t('خطأ'), language === 'ar' ? 'يرجى إدخال اسم المختبر/المخبري' : 'Please enter the lab/technician name');
          return;
        }
        await updateLabCase(showLabCaseModal.accountId, showLabCaseModal.caseId, {
          id: Math.random().toString(36).substring(2, 9),
          labName: labCaseForm.labName,
          status: labCaseForm.status,
          expectedDate: labCaseForm.expectedDate,
          notes: labCaseForm.notes,
          updatedAt: Date.now()
        });
      }
      setShowLabCaseModal(null);
      Alert.alert(t('تم بنجاح'), language === 'ar' ? 'تم حفظ الحالة المخبرية بنجاح' : 'Lab case saved successfully');
    } catch (error) {
      Alert.alert(t('خطأ'), language === 'ar' ? 'فشل حفظ الحالة المخبرية' : 'Failed to save lab case');
    }
  };

  // Image Capture states
  const [captureTarget, setCaptureTarget] = useState<{
    patientName: string;
    caseTitle: string;
    plan: TreatmentPlan;
    currency: string;
    totalCost: number;
    totalPaid: number;
  } | null>(null);

  const nativeCaptureRef = React.useRef<View>(null);
  const onCaptureReadyRef = React.useRef<(() => void) | null>(null);
  const materialsInputRef = React.useRef<TextInput>(null);

  const renderCaptureArea = () => {
    if (Platform.OS === 'web' || !captureTarget) return null;
    return (
      <View style={{ position: 'absolute', left: 0, top: 0, opacity: 0.01, zIndex: -1000 }}>
        <View 
          collapsable={false} 
          ref={nativeCaptureRef} 
          onLayout={() => {
            if (onCaptureReadyRef.current) {
              onCaptureReadyRef.current();
              onCaptureReadyRef.current = null;
            }
          }}
          style={{
            width: 600,
            padding: 30,
            backgroundColor: '#FFFFFF',
            borderWidth: 10,
            borderColor: '#4F46E5',
            borderRadius: 8,
          }}>
          {/* Clinic Name Header */}
          <View style={{ alignItems: 'center', marginBottom: 20, borderBottomWidth: 2, borderBottomColor: '#EEF2FF', paddingBottom: 15 }}>
            <Text style={{ fontSize: 24, fontWeight: 'bold', color: '#1E293B', textAlign: 'center' }}>
              {(profile as any)?.clinicName || 'عيادة طب الأسنان التخصصية'}
            </Text>
            <Text style={{ fontSize: 16, fontWeight: 'bold', color: '#4F46E5', textAlign: 'center', marginTop: 4 }}>
              {language === 'ar' ? 'خطة علاج طبيّة معتمدة' : 'Approved Medical Treatment Plan'}
            </Text>
            <Text style={{ fontSize: 11, color: '#64748B', marginTop: 4 }}>
              {new Date().toLocaleDateString('ar-EG')}
            </Text>
          </View>

          {/* Patient Info */}
          <View style={{ backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 12, padding: 15, marginBottom: 20 }}>
            <View style={{ flexDirection: 'row-reverse', justifyContent: 'space-between', marginBottom: 8 }}>
              <Text style={{ fontSize: 14, fontWeight: 'bold', color: '#475569' }}>
                {language === 'ar' ? 'اسم المريض:' : 'Patient Name:'}
              </Text>
              <Text style={{ fontSize: 14, fontWeight: 'bold', color: '#1E293B' }}>{captureTarget.patientName}</Text>
            </View>
            <View style={{ flexDirection: 'row-reverse', justifyContent: 'space-between', marginBottom: 8 }}>
              <Text style={{ fontSize: 14, fontWeight: 'bold', color: '#475569' }}>
                {language === 'ar' ? 'الحالة:' : 'Case:'}
              </Text>
              <Text style={{ fontSize: 14, color: '#1E293B' }}>{captureTarget.caseTitle}</Text>
            </View>
            <View style={{ flexDirection: 'row-reverse', justifyContent: 'space-between' }}>
              <Text style={{ fontSize: 14, fontWeight: 'bold', color: '#475569' }}>
                {language === 'ar' ? 'حالة خطة العلاج:' : 'Plan Status:'}
              </Text>
              <Text style={{ fontSize: 14, fontWeight: 'bold', color: '#10B981' }}>
                {language === 'ar' ? 'نشطة ومستمرة ✅' : 'Active ✅'}
              </Text>
            </View>
          </View>

          {/* Plan Title & Details */}
          <Text style={{ fontSize: 16, fontWeight: 'bold', color: '#1E293B', marginBottom: 8, textAlign: 'right' }}>
            {language === 'ar' ? 'تفاصيل خطة العلاج:' : 'Treatment Plan Details:'}
          </Text>
          <View style={{ backgroundColor: '#EEF2FF', borderWidth: 1, borderColor: '#C7D2FE', borderRadius: 8, padding: 12, marginBottom: 12 }}>
            <Text style={{ fontSize: 14, fontWeight: 'bold', color: '#4338CA', textAlign: 'right' }}>
              {captureTarget.plan.title || captureTarget.caseTitle}
            </Text>
          </View>

          <View style={{ backgroundColor: '#FFFFFF', borderWidth: 1.5, borderColor: '#E2E8F0', borderRadius: 10, padding: 15, marginBottom: 20, minHeight: 120 }}>
            <Text style={{ fontSize: 13, color: '#334155', lineHeight: 22, textAlign: 'right' }}>
              {captureTarget.plan.details || (language === 'ar' ? 'لا توجد ملاحظات إضافية مسجلة.' : 'No additional notes registered.')}
            </Text>
          </View>

          {/* Materials */}
          <Text style={{ fontSize: 16, fontWeight: 'bold', color: '#1E293B', marginBottom: 8, textAlign: 'right' }}>
            {language === 'ar' ? 'المواد والأدوات المستخدمة:' : 'Used Materials & Tools:'}
          </Text>
          {captureTarget.plan.materials && captureTarget.plan.materials.length > 0 ? (
            <View style={{ flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 8, marginBottom: 20 }}>
              {captureTarget.plan.materials.map((mat, mIdx) => (
                <View key={mIdx} style={{ backgroundColor: '#ECFDF5', borderWidth: 1, borderColor: '#A7F3D0', borderRadius: 16, paddingHorizontal: 12, paddingVertical: 6 }}>
                  <Text style={{ fontSize: 12, color: '#065F46', fontWeight: 'bold' }}>{mat}</Text>
                </View>
              ))}
            </View>
          ) : (
            <Text style={{ fontSize: 12, color: '#94A3B8', fontStyle: 'italic', marginBottom: 20, textAlign: 'right' }}>
              {language === 'ar' ? 'لم يتم تحديد أي مواد إضافية.' : 'No materials specified.'}
            </Text>
          )}

          {/* Financial Summary */}
          <View style={{ backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 12, padding: 15, marginBottom: 25 }}>
            <View style={{ flexDirection: 'row-reverse', justifyContent: 'space-between', marginBottom: 8 }}>
              <Text style={{ fontSize: 13, fontWeight: 'bold', color: '#475569' }}>
                {language === 'ar' ? 'إجمالي تكلفة العلاج:' : 'Total Cost:'}
              </Text>
              <Text style={{ fontSize: 13, color: '#1E293B' }}>
                {captureTarget.totalCost.toLocaleString()} {captureTarget.currency}
              </Text>
            </View>
            <View style={{ flexDirection: 'row-reverse', justifyContent: 'space-between', marginBottom: 8 }}>
              <Text style={{ fontSize: 13, fontWeight: 'bold', color: '#475569' }}>
                {language === 'ar' ? 'المبالغ المدفوعة:' : 'Paid Amount:'}
              </Text>
              <Text style={{ fontSize: 13, color: '#1E293B' }}>
                {captureTarget.totalPaid.toLocaleString()} {captureTarget.currency}
              </Text>
            </View>
            <View style={{ borderTopWidth: 1, borderTopColor: '#E2E8F0', marginTop: 6, paddingTop: 6, flexDirection: 'row-reverse', justifyContent: 'space-between' }}>
              <Text style={{ fontSize: 14, fontWeight: 'bold', color: '#EF4444' }}>
                {language === 'ar' ? 'المبلغ المتبقي للدفعة:' : 'Remaining Balance:'}
              </Text>
              <Text style={{ fontSize: 15, fontWeight: 'bold', color: '#EF4444' }}>
                {(captureTarget.totalCost - captureTarget.totalPaid).toLocaleString()} {captureTarget.currency}
              </Text>
            </View>
          </View>

          {/* Footer */}
          <View style={{ backgroundColor: '#EEF2FF', borderRadius: 12, padding: 12, alignItems: 'center' }}>
            <Text style={{ fontSize: 13, fontWeight: 'bold', color: '#4F46E5', textAlign: 'center' }}>
              {language === 'ar' ? 'نتمنى لك دائماً ابتسامة صحيّة وجميلة ✨ عيادتنا في خدمتكم دائماً' : 'Wishing you a healthy & beautiful smile!'}
            </Text>
            {profile?.phone ? (
              <Text style={{ fontSize: 11, color: '#64748B', marginTop: 4 }}>
                {language === 'ar' ? `للاستفسار والتواصل: ${profile.phone}` : `Contact: ${profile.phone}`}
              </Text>
            ) : null}
          </View>
        </View>
      </View>
    );
  };

  const handleShareTreatmentPlanAsImage = async (patientName: string, patientCase: PatientCase) => {
    console.log('[CaptureLog] handleShareTreatmentPlanAsImage started for:', patientName);
    if (!patientCase.treatmentPlan) {
      console.log('[CaptureLog] Aborting: No treatment plan exists for patientCase');
      return;
    }
    const plan = patientCase.treatmentPlan;
    const totalPaid = patientCase.payments ? patientCase.payments.reduce((sum, p) => sum + p.amount, 0) : 0;
    const currency = getCurrencySymbol(profile, localCurrency);
    console.log('[CaptureLog] Case Title:', patientCase.title, 'Total Cost:', patientCase.totalCost, 'Total Paid:', totalPaid);

    if (Platform.OS === 'web') {
      console.log('[CaptureLog] Platform is Web. Rendering with Canvas.');
      try {
        // High-fidelity Canvas rendering for Web
        const dataUrl = drawTreatmentPlanToCanvas(
          patientName,
          patientCase.title,
          plan,
          currency,
          patientCase.totalCost,
          totalPaid,
          profile
        );

        if (!dataUrl) {
          throw new Error('Canvas rendering failed');
        }
        console.log('[CaptureLog] Canvas successfully rendered to data URL');

        // Create a download link for Web
        const link = document.createElement('a');
        link.download = `خطة_علاج_${patientName}.png`;
        link.href = dataUrl;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        console.log('[CaptureLog] Download triggered on Web');

        Alert.alert(
          language === 'ar' ? 'تم حفظ الصورة' : 'Image Saved',
          language === 'ar' ? 'تم تحميل خطة العلاج كصورة PNG بنجاح.' : 'Treatment plan has been successfully downloaded as a PNG image.'
        );
      } catch (error) {
        console.error('[CaptureLog] Web share image error:', error);
        Alert.alert(t('خطأ'), language === 'ar' ? 'فشل توليد خطة العلاج كصورة.' : 'Failed to generate treatment plan as an image.');
      }
    } else {
      console.log('[CaptureLog] Platform is Native. Setting captureTarget...');
      setCaptureTarget({
        patientName,
        caseTitle: patientCase.title,
        plan,
        currency,
        totalCost: patientCase.totalCost,
        totalPaid
      });

      // Wait briefly for layout of the off-screen view
      try {
        console.log('[CaptureLog] Waiting for off-screen view layout...');
        let layoutTriggered = false;
        const waitForLayout = new Promise<void>((resolve) => {
          onCaptureReadyRef.current = () => {
            console.log('[CaptureLog] onCaptureReadyRef triggered (onLayout event fired)');
            layoutTriggered = true;
            resolve();
          };
        });

        const timeoutFallback = new Promise<void>((resolve) => {
          setTimeout(() => {
            console.log('[CaptureLog] timeoutFallback triggered (800ms limit reached)');
            resolve();
          }, 800);
        });

        await Promise.race([waitForLayout, timeoutFallback]);
        console.log('[CaptureLog] Layout wait finished. Did onLayout trigger?', layoutTriggered);

        console.log('[CaptureLog] Requiring react-native-view-shot and expo-sharing...');
        const { captureRef } = require('react-native-view-shot');
        const Sharing = require('expo-sharing');

        if (!nativeCaptureRef.current) {
          console.error('[CaptureLog] Error: nativeCaptureRef.current is null!');
          throw new Error('Native capture ref is not ready (ref is null)');
        }
        console.log('[CaptureLog] nativeCaptureRef.current is successfully bound to view');

        console.log('[CaptureLog] Calling captureRef on nativeCaptureRef...');
        const localUri = await captureRef(nativeCaptureRef, {
          format: 'png',
          quality: 1.0,
          result: 'tmpfile'
        });
        console.log('[CaptureLog] captureRef completed successfully. File saved at:', localUri);

        console.log('[CaptureLog] Checking if expo-sharing is available...');
        const sharingAvailable = await Sharing.isAvailableAsync();
        console.log('[CaptureLog] expo-sharing available state:', sharingAvailable);

        if (sharingAvailable) {
          console.log('[CaptureLog] Invoking Sharing.shareAsync with URI...');
          await Sharing.shareAsync(localUri, {
            mimeType: 'image/png',
            dialogTitle: language === 'ar' ? 'مشاركة خطة العلاج كصورة' : 'Share Treatment Plan as Image',
            UTI: 'public.png'
          });
          console.log('[CaptureLog] Sharing.shareAsync call completed.');
        } else {
          console.log('[CaptureLog] Sharing is NOT available on this device');
          Alert.alert(t('خطأ'), language === 'ar' ? 'المشاركة غير متاحة على هذا الجهاز' : 'Sharing is not available on this device');
        }
      } catch (error: any) {
        console.error('[CaptureLog] Native image capture failed with error:', error);
        const errorMsg = error?.message || String(error);
        Alert.alert(
          t('خطأ'), 
          language === 'ar' 
            ? `فشل تصوير ومشاركة خطة العلاج.\nالتفاصيل: ${errorMsg}` 
            : `Failed to capture and share treatment plan.\nDetails: ${errorMsg}`
        );
      } finally {
        console.log('[CaptureLog] Cleaning up captureTarget and references.');
        setCaptureTarget(null);
        onCaptureReadyRef.current = null;
      }
    }
  };

  const handleShareTreatmentPlan = async (patientName: string, patientCase: PatientCase) => {
    if (!patientCase.treatmentPlan) return;
    const plan = patientCase.treatmentPlan;
    const totalPaid = patientCase.payments ? patientCase.payments.reduce((sum, p) => sum + p.amount, 0) : 0;
    const remaining = patientCase.totalCost - totalPaid;
    const currency = getCurrencySymbol(profile, localCurrency);

    const materialsText = plan.materials && plan.materials.length > 0
      ? plan.materials.map((m, idx) => `  ${idx + 1}. ${m}`).join('\n')
      : (language === 'ar' ? '  - لا توجد مواد مضافة.' : '  - No materials listed.');

    const shareMessage = language === 'ar' ? `
📋 *خطة العلاج الطبيّة* 📋

👤 *المريض:* ${patientName}
🦷 *الحالة:* ${patientCase.title}

✨ *عنوان الخطة:* ${plan.title || patientCase.title}

🛠️ *المواد المستخدمة في العلاج:*
${materialsText}

📝 *تفاصيل وملاحظات إضافية:*
${plan.details || '-'}

---
💰 *الملخص المالي الخاص بالحالة:*
• التكلفة الإجمالية: ${patientCase.totalCost.toLocaleString()} ${currency}
• المبلغ المدفوع: ${totalPaid.toLocaleString()} ${currency}
• المبلغ المتبقي: ${remaining.toLocaleString()} ${currency}

🩺 *مع تمنياتنا لكم بالشفاء العاجل*
    `.trim() : `
📋 *Medical Treatment Plan* 📋

👤 *Patient Name:* ${patientName}
🦷 *Case Title:* ${patientCase.title}

✨ *Plan Title:* ${plan.title || patientCase.title}

🛠️ *Used Materials:*
${materialsText}

📝 *Details & Notes:*
${plan.details || '-'}

---
💰 *Financial Summary:*
• Total Cost: ${patientCase.totalCost.toLocaleString()} ${currency}
• Paid Amount: ${totalPaid.toLocaleString()} ${currency}
• Remaining Balance: ${remaining.toLocaleString()} ${currency}

🩺 *Wishing you a speedy recovery!*
    `.trim();

    try {
      await Share.share({
        message: shareMessage,
        title: language === 'ar' ? 'خطة علاج المريض' : 'Patient Treatment Plan'
      });
    } catch (error) {
      Alert.alert(t('خطأ'), t('فشل مشاركة خطة العلاج'));
    }
  };

  // Selection state
  const [selectedTemplateId, setSelectedTemplateId] = useState('');

  useEffect(() => {
    if (selectedAccount) {
      setMedicalForm(selectedAccount.medicalHistory || '');
      const fullNumber = selectedAccount.patientWhatsapp || '';
      setWhatsappForm(fullNumber);
      
      let matchedCountry = COUNTRIES[0];
      let codePart = '+963';
      let bodyPart = fullNumber;
      
      if (fullNumber) {
        // Sort by code length descending to match longest code first
        const sortedCountries = [...COUNTRIES].sort((a, b) => b.code.length - a.code.length);
        for (const country of sortedCountries) {
          if (fullNumber.startsWith(country.code)) {
            matchedCountry = country;
            codePart = country.code;
            bodyPart = fullNumber.slice(country.code.length);
            break;
          }
        }
        if (bodyPart === fullNumber && fullNumber.startsWith('+')) {
          codePart = fullNumber.slice(0, 4);
          bodyPart = fullNumber.slice(4);
        }
      } else {
        bodyPart = '';
      }
      
      setEditSelectedCountry(matchedCountry);
      setEditCountryCodeInput(codePart);
      setEditPhoneBody(bodyPart);
      setEditShowSuggestions(false);
      setIsEditingMedical(!(selectedAccount.medicalHistory && selectedAccount.medicalHistory.trim().length > 0));
    }
  }, [selectedAccount?.id]);

  const filteredAccounts = useMemo(() => {
    const arr = [...paginatedPatients];
    try {
      arr.length = totalPatientsCount;
    } catch (e) {
      console.warn('[filteredAccounts] Failed to set array length:', e);
    }
    return arr;
  }, [paginatedPatients, totalPatientsCount]);

  const visibleAccounts = paginatedPatients;

  const stats = useMemo(() => {
    return { totalOwed: totalOwedAmount, patientCount: totalPatientsCount };
  }, [totalOwedAmount, totalPatientsCount]);

  const handleSaveMedicalHistory = async () => {
    if (!selectedAccount) return;
    setIsSavingHistory(true);
    try {
      // Build final whatsapp number
      let cleaned = editPhoneBody.replace(/[^0-9]/g, '');
      if (cleaned.startsWith('0')) {
        cleaned = cleaned.substring(1);
      }
      const codeClean = editCountryCodeInput.startsWith('+') ? editCountryCodeInput.trim() : `+${editCountryCodeInput.trim()}`;
      const finalWhatsapp = cleaned ? (codeClean + cleaned) : '';

      await updateMedicalHistory(selectedAccount.id, medicalForm);
      await updatePatientWhatsapp(selectedAccount.id, finalWhatsapp);
      setWhatsappForm(finalWhatsapp); // keep local flat sync
      setIsEditingMedical(false);
      Alert.alert(t('تم بنجاح'), t('تم تحديث البيانات بنجاح'));
    } catch (e) {
      Alert.alert(t('خطأ'), t('فشل في حفظ البيانات'));
    } finally {
      setIsSavingHistory(false);
    }
  };

  const [pendingImage, setPendingImage] = useState<string | null>(null);

  // Handle Android Back Button
  useEffect(() => {
    const backAction = () => {
      if (!isFocused) return false;

      if (selectedIds.length > 0) {
        setSelectedIds([]);
        return true;
      }
      if (viewingImage) {
        setViewingImage(null);
        return true;
      }
      if (pendingImage) {
        setPendingImage(null);
        return true;
      }
      if (showAddPayment) {
        setShowAddPayment(null);
        return true;
      }
      if (showTreatmentPlanModal) {
        setShowTreatmentPlanModal(null);
        return true;
      }
      if (showAddCase) {
        setShowAddCase(false);
        return true;
      }
      if (selectedAccount) {
        setSelectedAccount(null);
        return true;
      }
      if (Platform.OS !== 'web') {
        const mainScreen = (profile?.role === 'admin' || profile?.role === 'super_admin') ? '/(tabs)/approvals' : '/(tabs)';
        router.replace(mainScreen);
        return true;
      }
      return false;
    };

    const backHandler = BackHandler.addEventListener(
      'hardwareBackPress',
      backAction
    );

    return () => backHandler.remove();
  }, [selectedAccount, showAddCase, showAddPayment, showTreatmentPlanModal, pendingImage, viewingImage, selectedIds, isFocused, profile?.role]);

  const handlePickImage = async () => {
    if (!selectedAccount) return;
    
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        quality: 0.7,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        setPendingImage(result.assets[0].uri);
        setImageNoteForm('');
      }
    } catch (e) {
      Alert.alert(t('خطأ'), t('فشل في الوصول للصور' as any) || t('فشل في الوصول للصور'));
    }
  };

  const confirmUploadImage = async () => {
    if (!selectedAccount || !pendingImage) return;
    setIsUploading(true);
    try {
      await addPatientImage(selectedAccount.id, pendingImage, imageNoteForm);
      setPendingImage(null);
      setImageNoteForm('');
      Alert.alert(t('تم بنجاح'), t('تم إضافة صورة الأشعة للسجل'));
    } catch (e) {
      Alert.alert(t('خطأ'), t('فشل في رفع الصورة'));
    } finally {
      setIsUploading(false);
    }
  };

  const saveToGallery = async (uri: string) => {
    try {
      const { status } = await MediaLibrary.requestPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(t('فشل' as any) || t('فشل'), t('يرجى منح صلاحية الوصول للاستوديو'));
        return;
      }

      if (uri.startsWith('http')) {
        const fileUri = FileSystem.cacheDirectory + 'temp_' + Date.now() + '.jpg';
        await FileSystem.downloadAsync(uri, fileUri);
        await MediaLibrary.saveToLibraryAsync(fileUri);
      } else {
        // Local file uri
        await MediaLibrary.saveToLibraryAsync(uri);
      }
      Alert.alert(t('نجاح' as any) || t('نجاح'), t('تم حفظ الصورة في الاستوديو'));
    } catch (e) {
      console.error(e);
      Alert.alert(t('خطأ'), t('فشل حفظ الصورة'));
    }
  };

  const handleDeleteImage = (imageId: string) => {
    if (!selectedAccount) return;
    Alert.alert(t('حذف صورة'), t('هل أنت متأكد من حذف هذه الصورة من السجل؟'), [
      { text: t('إلغاء'), style: 'cancel' },
      { text: t('حذف'), style: 'destructive', onPress: () => deletePatientImage(selectedAccount.id, imageId) }
    ]);
  };

  const handleCreateCase = async () => {
    const name = selectedAccount ? selectedAccount.patientName : caseForm.patientName;
    if (!name || !caseForm.title || !caseForm.cost) {
      Alert.alert(t('تنبيه' as any) || t('تنبيه'), t('يرجى ملء جميع الحقول'));
      return;
    }
    try {
      if (editingCaseId && selectedAccount) {
        await updateCase(selectedAccount.id, editingCaseId, caseForm.title, parseFloat(caseForm.cost));
        Alert.alert(t('نجاح'), t('تم تعديل الحالة بنجاح'));
      } else {
        let cleanPhone = caseForm.patientPhone.trim().replace(/^0+/, '');
        const codeInputClean = countryCodeInput.replace('+', '').trim();
        const codeInputWithPlus = countryCodeInput.startsWith('+') ? countryCodeInput.trim() : `+${countryCodeInput.trim()}`;
        if (cleanPhone.startsWith(codeInputWithPlus) || cleanPhone.startsWith(codeInputClean)) {
          cleanPhone = cleanPhone.substring(cleanPhone.startsWith('+') ? codeInputWithPlus.length : codeInputClean.length);
        }
        cleanPhone = cleanPhone.replace(/\D/g, '');
        const fullPhone = cleanPhone ? `${codeInputWithPlus}${cleanPhone}` : undefined;

        const sessionsNum = parseInt(caseForm.expectedSessions) || undefined;
        await addCase(name, caseForm.title, parseFloat(caseForm.cost), fullPhone, sessionsNum);
        Alert.alert(t('نجاح'), t('تم إضافة الحالة بنجاح'));
      }
      setShowAddCase(false);
      setEditingCaseId(null);
      setCaseForm({ title: '', cost: '', patientName: '', expectedSessions: '', patientPhone: '' });
      setSelectedTemplateId('');
      // If we were in an account, it will refresh automatically
    } catch (error) {
      Alert.alert(t('خطأ'), editingCaseId ? t('فشل في تعديل الحالة') : t('فشل في إضافة الحالة'));
    }
  };

  const handleAddPayment = async () => {
    if (!selectedAccount || !showAddPayment || !paymentForm.amount) return;
    
    // Find the latest version of this account from the hook's state
    const liveAccount = paginatedPatients.find(a => a.id === selectedAccount.id) || accounts.find(a => a.id === selectedAccount.id);
    if (!liveAccount) return;

    // Find the case and calculate remaining using live data
    const currentCase = liveAccount.cases.find(c => c.id === showAddPayment.caseId);
    if (!currentCase) return;

    const totalPaidBefore = currentCase.payments
      .filter(p => p.id !== showAddPayment.paymentId)
      .reduce((sum, p) => sum + p.amount, 0);
    
    const newAmount = parseFloat(paymentForm.amount);
    const remaining = currentCase.totalCost - totalPaidBefore;

    if (newAmount > remaining) {
      Alert.alert(t('خطأ'), `${t('المبلغ المدخل أكبر من المتبقي وهو')} (${remaining.toLocaleString()} ${getCurrencySymbol(profile, localCurrency)})`);
      return;
    }

    try {
      if (showAddPayment.paymentId) {
        await updatePayment(
          liveAccount.id,
          showAddPayment.caseId,
          showAddPayment.paymentId,
          newAmount,
          paymentForm.date.toLocaleDateString('en-CA'),
          paymentForm.note
        );
      } else {
        await addPayment(
           liveAccount.id, 
          showAddPayment.caseId, 
          newAmount, 
          paymentForm.date.toLocaleDateString('en-CA'),
          paymentForm.note
        );
      }
      setShowAddPayment(null);
      setPaymentForm({ amount: '', date: new Date(), note: '' });
    } catch (error) {
      Alert.alert(t('خطأ'), t('فشل في عملية الدفع'));
    }
  };

  const handleDeleteAccount = async () => {
    if (!selectedAccount) return;
    Alert.alert(
      t('تأكيد الحذف' as any) || t('تأكيد الحذف'),
      `${t('هل أنت متأكد من حذف كامل سجل الحساب المالي للمريض' as any) || 'هل أنت متأكد من حذف كامل سجل الحساب المالي للمريض'} ${selectedAccount.patientName}؟`,
      [
        { text: t('إلغاء'), style: 'cancel' },
        { 
          text: t('حذف سجل المريض' as any) || t('حذف سجل المريض'), 
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteAccount(selectedAccount.id);
              setSelectedAccount(null);
              Alert.alert(t('تم بنجاح'), t('تم حذف سجل المريض بالكامل'));
            } catch (e) {
              Alert.alert(t('خطأ'), t('فشل الحذف'));
            }
          }
        }
      ]
    );
  };

  const toggleSelection = useCallback((id: string) => {
    setSelectedIds(prev => 
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  }, []);

  const bulkDelete = () => {
    Alert.alert(
      t('حذف بالجملة'),
      `${t('هل أنت متأكد من حذف')} ${selectedIds.length} ${t('مواعيد مختارة؟' as any) || t('مواعيد مختارة؟')}`,
      [
        { text: t('إلغاء'), style: 'cancel' },
        { 
          text: t('حذف الكل'), 
          style: 'destructive',
          onPress: async () => {
             try {
                for (const id of selectedIds) {
                  await deleteAccount(id);
                }
                setSelectedIds([]);
                Alert.alert(t('تم الحذف'), t('تم حذف السجلات المحددة بنجاح'));
             } catch (e) {
                Alert.alert(t('خطأ'), t('حدث خطأ أثناء الحذف الجماعي'));
             }
          }
        }
      ]
    );
  };

  const handleSharePatient = async () => {
    if (!selectedAccount) return;
    setIsSharing(true);
    try {
      await BackupService.sharePatient(selectedAccount);
    } catch (e) {
      Alert.alert(t('خطأ'), t('فشل في مشاركة السجل'));
    } finally {
      setIsSharing(false);
    }
  };

  const handleImportPatientManual = async () => {
    setIsImporting(true);
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: 'application/octet-stream', // Matches .dento shared file
        copyToCacheDirectory: true
      });
      
      if (result.canceled) return;
      
      const res = await BackupService.importPatientFromFile(result.assets[0].uri, profile.uid);
      if (res.success) {
        Alert.alert(t('تم الاستيراد'), `${t('تم استيراد سجل المريض')} ${res.patientName} ${t('تم بنجاح')}`);
        await refreshAll(); // Reload from file
      }
    } catch (e: any) {
      Alert.alert(t('خطأ في الاستيراد'), e.message || t('الملف غير صالح'));
    } finally {
      setIsImporting(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#4F46E5" />
        <Text style={styles.loadingText}>{t('جاري تحميل السجلات...')}</Text>
      </View>
    );
  }

  // Details View (Account Archive)
  if (selectedAccount) {
    // Re-find in list to get live updates
    const liveAccount = paginatedPatients.find(a => a.id === selectedAccount.id) || accounts.find(a => a.id === selectedAccount.id) || selectedAccount;
    
    return (
      <View style={styles.container}>
        <SafeAreaView style={styles.appBar}>
          <View style={[styles.header, { flexDirection: isRTL ? 'row' : 'row-reverse' }]}>
            <TouchableOpacity onPress={() => setSelectedAccount(null)} style={[styles.backButton, { marginLeft: isRTL ? 0 : 16, marginRight: isRTL ? 16 : 0 }]}>
              <X size={24} color="#64748B" />
            </TouchableOpacity>
            <View style={styles.flex1} />
            <TouchableOpacity 
              onPress={handleSharePatient} 
              style={[styles.headerIconBtn, { backgroundColor: '#EEF2FF' }]}
              disabled={isSharing}
            >
              {isSharing ? <ActivityIndicator size="small" color="#4F46E5" /> : <Share2 size={20} color="#4F46E5" />}
            </TouchableOpacity>
            <TouchableOpacity onPress={handleDeleteAccount} style={[styles.headerIconBtn, { backgroundColor: '#FFF1F2' }]}>
              <Trash2 size={20} color="#E11D48" />
            </TouchableOpacity>
            <View style={[styles.headerTitleContainer, { alignItems: isRTL ? 'flex-end' : 'flex-start' }]}>
              <Text style={[styles.headerTitle, { textAlign }]}>{liveAccount.patientName}</Text>
              <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', alignItems: 'center', gap: 6, marginTop: 2 }}>
                <Text style={[styles.headerSubtitle, { textAlign, marginVertical: 0 }]}>{t('أرشيف المريض الشامل')}</Text>
                <View style={{ backgroundColor: '#EEF2FF', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 12, borderWidth: 1, borderColor: '#C7D2FE' }}>
                  <Text style={{ fontSize: 10, color: '#4F46E5', fontWeight: 'bold' }}>
                    {(!liveAccount.assignedDoctorId || liveAccount.assignedDoctorId === 'main') 
                      ? (language === 'ar' ? 'الأساسي' : 'Main') 
                      : (assistants.find(a => a.id === liveAccount.assignedDoctorId)?.name || (language === 'ar' ? 'مساعد' : 'Assistant'))}
                  </Text>
                </View>
              </View>
            </View>
          </View>
          <View style={styles.tabBorderContainer}>
            <ScrollView 
              horizontal 
              showsHorizontalScrollIndicator={false} 
              contentContainerStyle={styles.tabContainer}
             showsVerticalScrollIndicator={false}>
              <TouchableOpacity 
                onPress={() => setDetailsTab('medical')} 
                style={[styles.tabItem, detailsTab === 'medical' && styles.activeTabItem]}
              >
                <ClipboardList size={18} color={detailsTab === 'medical' ? '#4F46E5' : '#64748B'} />
                <Text style={[styles.tabLabel, detailsTab === 'medical' && styles.activeTabLabel]}>
                  {language === 'ar' ? 'خطة العلاج' : 'Treatment Plan'}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity 
                onPress={() => setDetailsTab('radiology')} 
                style={[styles.tabItem, detailsTab === 'radiology' && styles.activeTabItem]}
              >
                <ImageIcon size={18} color={detailsTab === 'radiology' ? '#4F46E5' : '#64748B'} />
                <Text style={[styles.tabLabel, detailsTab === 'radiology' && styles.activeTabLabel]}>{t('الأشعة')}</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                onPress={() => setDetailsTab('billing')} 
                style={[styles.tabItem, detailsTab === 'billing' && styles.activeTabItem]}
              >
                <CreditCard size={18} color={detailsTab === 'billing' ? '#4F46E5' : '#64748B'} />
                <Text style={[styles.tabLabel, detailsTab === 'billing' && styles.activeTabLabel]}>{t('الفواتير والدفع')}</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </SafeAreaView>

        <ScrollView contentContainerStyle={styles.detailsContent} showsVerticalScrollIndicator={false}>
          {detailsTab === 'medical' && (
            <>
              {/* Patient Contact & Assigned Doctor Card */}
              <Card style={{ padding: 18, marginBottom: 16, borderRadius: 16 }}>
                <View style={[styles.cardHeaderSmall, { marginBottom: 12 }]}>
                  <View style={styles.flexRowCenter}>
                    <Phone size={18} color="#4F46E5" />
                    <Text style={[styles.cardTitleSmall, { marginLeft: 6 }]}>
                      {language === 'ar' ? 'معلومات التواصل والطبيب المعالج' : 'Contact & Doctor Info'}
                    </Text>
                  </View>
                  {!isEditingMedical && (
                    <TouchableOpacity onPress={() => setIsEditingMedical(true)} style={styles.editHistoryButton}>
                      <Edit2 size={15} color="#4F46E5" />
                      <Text style={styles.editHistoryText}>{t('تعديل')}</Text>
                    </TouchableOpacity>
                  )}
                </View>

                {isEditingMedical ? (
                  <View>
                    <View style={{ marginBottom: 14, position: 'relative', zIndex: 2000 }}>
                      <Text style={{ fontSize: 13, fontWeight: '700', color: colors.textSecondary, textAlign, marginBottom: 6 }}>
                        {language === 'ar' ? 'رقم واتساب المريض' : 'Patient WhatsApp Number'}
                      </Text>
                      <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center', position: 'relative', zIndex: 100 }}>
                        
                        {/* Country code container with inline text input & absolute suggestions dropdown */}
                        <View style={{ position: 'relative', width: 110, zIndex: 110 }}>
                          <View style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            gap: 6,
                            borderWidth: 1.5,
                            borderColor: colors.border,
                            borderRadius: 12,
                            paddingHorizontal: 8,
                            height: 48,
                            backgroundColor: colors.inputBackground,
                          }}>
                            {/* Flag Emoji */}
                            <Text style={{ fontSize: 18 }}>{editSelectedCountry.flag}</Text>
                            
                            {/* Editable Code Input */}
                            <TextInput
                              style={{
                                flex: 1,
                                fontSize: 14,
                                fontWeight: 'bold',
                                color: colors.text,
                                padding: 0,
                                textAlign: 'left'
                              }}
                              value={editCountryCodeInput}
                              onChangeText={(text) => {
                                let val = text;
                                if (val && !val.startsWith('+')) {
                                  val = '+' + val;
                                }
                                val = val.replace(/[^\+0-9]/g, '');
                                setEditCountryCodeInput(val);
                                setEditShowSuggestions(true);

                                const typedDigits = val.replace(/[^0-9]/g, '');
                                const exactMatch = COUNTRIES.find(c => c.code.replace('+', '') === typedDigits);
                                if (exactMatch) {
                                  setEditSelectedCountry(exactMatch);
                                }
                              }}
                              onFocus={() => setEditShowSuggestions(true)}
                              keyboardType="phone-pad"
                            />
                          </View>

                          {/* Invisible overlay to dismiss suggestions list when tapping outside */}
                          {editShowSuggestions && (
                            <TouchableOpacity
                              style={{
                                position: 'absolute',
                                top: -1000,
                                bottom: -1000,
                                left: -1000,
                                right: -1000,
                                zIndex: 998,
                              }}
                              activeOpacity={1}
                              onPress={() => setEditShowSuggestions(false)}
                            />
                          )}

                          {/* Suggestions Dropdown */}
                          {editShowSuggestions && (
                            <View style={{
                              position: 'absolute',
                              top: 52,
                              left: 0,
                              width: 250,
                              backgroundColor: colors.surface,
                              borderRadius: 12,
                              borderWidth: 1,
                              borderColor: colors.border,
                              shadowColor: '#000',
                              shadowOffset: { width: 0, height: 4 },
                              shadowOpacity: 0.1,
                              shadowRadius: 12,
                              elevation: 5,
                              maxHeight: 200,
                              zIndex: 999,
                              overflow: 'hidden'
                            }}>
                              <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={true}>
                                {(() => {
                                  const typedDigits = editCountryCodeInput.replace(/[^0-9]/g, '');
                                  const filtered = typedDigits 
                                    ? COUNTRIES.filter(c => c.code.replace('+', '').startsWith(typedDigits))
                                    : COUNTRIES;
                                  
                                  if (filtered.length === 0) {
                                    return (
                                      <View style={{ padding: 12, alignItems: 'center' }}>
                                        <Text style={{ fontSize: 12, color: colors.textSecondary }}>
                                          {language === 'ar' ? 'لا توجد دول مطابقة' : 'No matching countries'}
                                        </Text>
                                      </View>
                                    );
                                  }

                                  return filtered.map(c => (
                                    <TouchableOpacity
                                      key={`${c.code}-${c.nameEn}`}
                                      onPress={() => {
                                        setEditSelectedCountry(c);
                                        setEditCountryCodeInput(c.code);
                                        setEditShowSuggestions(false);
                                      }}
                                      style={{
                                        flexDirection: isRTL ? 'row-reverse' : 'row',
                                        alignItems: 'center',
                                        justifyContent: 'space-between',
                                        paddingVertical: 10,
                                        paddingHorizontal: 12,
                                        borderBottomWidth: 1,
                                        borderBottomColor: colors.border
                                      }}
                                    >
                                      <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', alignItems: 'center', gap: 8 }}>
                                        <Text style={{ fontSize: 18 }}>{c.flag}</Text>
                                        <Text style={{ fontSize: 12, color: colors.text, fontWeight: '500' }}>
                                          {language === 'ar' ? c.nameAr : c.nameEn}
                                        </Text>
                                      </View>
                                      <Text style={{ fontSize: 12, fontWeight: 'bold', color: colors.primary }}>{c.code}</Text>
                                    </TouchableOpacity>
                                  ));
                                })()}
                              </ScrollView>
                            </View>
                          )}
                        </View>

                        {/* Phone Text Input */}
                        <TextInput
                          style={{
                            flex: 1,
                            borderWidth: 1.5,
                            borderColor: colors.border,
                            borderRadius: 12,
                            paddingHorizontal: 12,
                            height: 48,
                            backgroundColor: colors.inputBackground,
                            fontSize: 14,
                            color: colors.text,
                            fontWeight: 'bold',
                            textAlign: 'left'
                          }}
                          placeholder="999123456"
                          placeholderTextColor={colors.textSecondary}
                          keyboardType="phone-pad"
                          value={editPhoneBody}
                          onChangeText={t => {
                            const cleaned = t.replace(/[^0-9]/g, '');
                            setEditPhoneBody(cleaned);
                          }}
                        />
                      </View>
                    </View>

                    <View style={{ marginBottom: 14 }}>
                      <Text style={{ fontSize: 13, fontWeight: '700', color: colors.textSecondary, textAlign, marginBottom: 6 }}>
                        {language === 'ar' ? 'التاريخ المرضي / الحساسية / ملاحظات طبية' : 'Medical History / Allergies / Clinical Notes'}
                      </Text>
                      <TextInput 
                        placeholder={language === 'ar' ? 'مثال: يعاني من حساسية البنسلين، السكري، ضغط الدم...' : 'e.g. Penicillin allergy, diabetes, high blood pressure...'} 
                        value={medicalForm} 
                        onChangeText={setMedicalForm}
                        placeholderTextColor={colors.textSecondary}
                        multiline
                        numberOfLines={4}
                        style={{
                          backgroundColor: colors.inputBackground,
                          borderRadius: 12,
                          borderWidth: 1.5,
                          borderColor: colors.border,
                          padding: 12,
                          fontSize: 14,
                          color: colors.text,
                          textAlign: isRTL ? 'right' : 'left',
                          minHeight: 100,
                          textAlignVertical: 'top'
                        }}
                      />
                    </View>
                    
                    <View style={styles.medicalActions}>
                      <Button 
                        title={isSavingHistory ? t('جاري الحفظ...') : t('حفظ التغييرات')} 
                        onPress={handleSaveMedicalHistory} 
                        loading={isSavingHistory}
                        style={styles.flex1}
                      />
                      <Button 
                        title={t('إلغاء')} 
                        onPress={() => {
                          const fullNumber = liveAccount?.patientWhatsapp || '';
                          setWhatsappForm(fullNumber);
                          setMedicalForm(liveAccount?.medicalHistory || '');
                          
                          let matchedCountry = COUNTRIES[0];
                          let codePart = '+963';
                          let bodyPart = fullNumber;
                          
                          if (fullNumber) {
                            const sortedCountries = [...COUNTRIES].sort((a, b) => b.code.length - a.code.length);
                            for (const country of sortedCountries) {
                              if (fullNumber.startsWith(country.code)) {
                                matchedCountry = country;
                                codePart = country.code;
                                bodyPart = fullNumber.slice(country.code.length);
                                break;
                              }
                            }
                            if (bodyPart === fullNumber && fullNumber.startsWith('+')) {
                              codePart = fullNumber.slice(0, 4);
                              bodyPart = fullNumber.slice(4);
                            }
                          } else {
                            bodyPart = '';
                          }
                          setEditSelectedCountry(matchedCountry);
                          setEditCountryCodeInput(codePart);
                          setEditPhoneBody(bodyPart);
                          setEditShowSuggestions(false);
                          setIsEditingMedical(false);
                        }} 
                        variant="secondary"
                        style={styles.cancelMedicalBtn}
                      />
                    </View>
                  </View>
                ) : (
                  <View>
                    {liveAccount?.patientWhatsapp ? (
                      <View style={[styles.flexRowCenter, { marginBottom: 16, padding: 12, backgroundColor: isDark ? '#064e3b' : '#ECFDF5', borderRadius: 12, borderWidth: 1, borderColor: isDark ? '#059669' : '#A7F3D0' }]}>
                        <Phone size={18} color={isDark ? '#34d399' : '#059669'} style={{ marginRight: 8 }} />
                        <Text style={{ color: isDark ? '#34d399' : '#047857', fontWeight: 'bold', flex: 1, textAlign }}>
                          {language === 'ar' ? 'رقم الواتساب: ' : 'WhatsApp: '} {liveAccount.patientWhatsapp}
                        </Text>
                      </View>
                    ) : (
                      <View style={[styles.flexRowCenter, { marginBottom: 16, padding: 12, backgroundColor: colors.inputBackground, borderRadius: 12, borderWidth: 1, borderColor: colors.border }]}>
                        <Phone size={18} color={colors.textSecondary} style={{ marginRight: 8 }} />
                        <Text style={{ color: colors.textSecondary, fontStyle: 'italic', flex: 1, textAlign }}>
                          {language === 'ar' ? 'لا يوجد رقم واتساب مسجل للمريض.' : 'No WhatsApp number registered for patient.'}
                        </Text>
                      </View>
                    )}

                    {/* Medical History Section */}
                    <View style={{ marginTop: 6, paddingTop: 14, borderTopWidth: 1, borderTopColor: isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(15, 23, 42, 0.05)' }}>
                      <Text style={{ fontSize: 13, fontWeight: 'bold', color: colors.text, textAlign, marginBottom: 8 }}>
                        {language === 'ar' ? 'التاريخ المرضي والسريري:' : 'Medical & Clinical History:'}
                      </Text>
                      {liveAccount?.medicalHistory && liveAccount.medicalHistory.trim().length > 0 ? (
                        <View style={{ backgroundColor: isDark ? '#450a0a' : '#FFF5F5', padding: 12, borderRadius: 12, borderWidth: 1, borderColor: isDark ? '#ef4444' : '#FEE2E2', flexDirection: isRTL ? 'row-reverse' : 'row', alignItems: 'flex-start', gap: 8 }}>
                          <AlertTriangle size={18} color="#EF4444" style={{ marginTop: 2 }} />
                          <Text style={{ color: isDark ? '#fca5a5' : '#991B1B', fontWeight: 'bold', flex: 1, textAlign, fontSize: 13 }}>
                            {liveAccount.medicalHistory}
                          </Text>
                        </View>
                      ) : (
                        <View style={{ backgroundColor: colors.inputBackground, padding: 12, borderRadius: 12, borderWidth: 1, borderColor: colors.border, flexDirection: isRTL ? 'row-reverse' : 'row', alignItems: 'center', gap: 8 }}>
                          <ClipboardList size={18} color={colors.textSecondary} />
                          <Text style={{ color: colors.textSecondary, fontStyle: 'italic', flex: 1, textAlign, fontSize: 13 }}>
                            {language === 'ar' ? 'لا يوجد أمراض سابقة أو سوابق مرضية مسجلة.' : 'No previous medical history or allergies recorded.'}
                          </Text>
                        </View>
                      )}
                    </View>
                  </View>
                )}

                {/* Treating Doctor Selector (Always visible at the bottom of the card!) */}
                <View style={{ marginTop: 12, paddingTop: 14, borderTopWidth: 1, borderTopColor: '#F1F5F9' }}>
                  <Text style={{ fontSize: 13, fontWeight: 'bold', color: '#1E293B', textAlign, marginBottom: 8 }}>
                    {language === 'ar' ? 'الطبيب المعالج للمريض:' : 'Treating Doctor for patient:'}
                  </Text>
                  <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', flexWrap: 'wrap', gap: 8 }}>
                    {/* Option for Main Doctor */}
                    <TouchableOpacity
                      onPress={async () => {
                        await assignPatientDoctor(liveAccount.id, 'main');
                      }}
                      style={{
                        paddingVertical: 10,
                        paddingHorizontal: 14,
                        borderRadius: 20,
                        backgroundColor: (!liveAccount.assignedDoctorId || liveAccount.assignedDoctorId === 'main') ? '#EEF2FF' : '#F8FAFC',
                        borderWidth: 1,
                        borderColor: (!liveAccount.assignedDoctorId || liveAccount.assignedDoctorId === 'main') ? '#4F46E5' : '#E2E8F0',
                        minHeight: 40,
                        justifyContent: 'center',
                        alignItems: 'center'
                      }}
                    >
                      <Text style={{
                        fontSize: 12,
                        fontWeight: 'bold',
                        color: (!liveAccount.assignedDoctorId || liveAccount.assignedDoctorId === 'main') ? '#4F46E5' : '#64748B',
                      }}>
                        {language === 'ar' ? 'طبيب العيادة الأساسي (الافتراضي)' : 'Main Clinic Doctor (Default)'}
                      </Text>
                    </TouchableOpacity>

                    {/* Options for Assistant Doctors */}
                    {assistants.map((assistant) => {
                      const isSelected = liveAccount.assignedDoctorId === assistant.id;
                      return (
                        <TouchableOpacity
                          key={assistant.id}
                          onPress={async () => {
                            await assignPatientDoctor(liveAccount.id, assistant.id);
                          }}
                          style={{
                            paddingVertical: 10,
                            paddingHorizontal: 14,
                            borderRadius: 20,
                            backgroundColor: isSelected ? '#EEF2FF' : '#F8FAFC',
                            borderWidth: 1,
                            borderColor: isSelected ? '#4F46E5' : '#E2E8F0',
                            minHeight: 40,
                            justifyContent: 'center',
                            alignItems: 'center'
                          }}
                        >
                          <Text style={{
                            fontSize: 12,
                            fontWeight: 'bold',
                            color: isSelected ? '#4F46E5' : '#64748B',
                          }}>
                            {assistant.name} ({assistant.commission}%)
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>
              </Card>

              {/* Treatment Plans Section */}
              <Card style={{ padding: 18, borderRadius: 16 }}>
                <View style={[styles.cardHeaderSmall, { marginBottom: 16 }]}>
                  <View style={styles.flexRowCenter}>
                    <Sparkles size={18} color="#4F46E5" />
                    <Text style={[styles.cardTitleSmall, { marginLeft: 6 }]}>
                      {language === 'ar' ? 'خطط العلاج لكل حالة' : 'Treatment Plans'}
                    </Text>
                  </View>
                </View>

                {liveAccount.cases.length === 0 ? (
                  <View style={{ alignItems: 'center', paddingVertical: 30 }}>
                    <ClipboardList size={36} color="#CBD5E1" />
                    <Text style={{ fontSize: 13, color: '#64748B', marginTop: 10, textAlign: 'center' }}>
                      {language === 'ar' ? 'لا توجد حالات علاجية مسجلة لإعداد خطة لها.' : 'No cases registered to create a treatment plan for.'}
                    </Text>
                  </View>
                ) : (
                  <View style={{ gap: 16 }}>
                    {liveAccount.cases.map(c => {
                      const hasPlan = !!c.treatmentPlan;
                      const plan = c.treatmentPlan;
                      return (
                        <View key={c.id} style={{
                          padding: 16,
                          backgroundColor: colors.inputBackground,
                          borderRadius: 16,
                          borderWidth: 1,
                          borderColor: colors.border,
                          borderLeftWidth: 5,
                          borderLeftColor: hasPlan ? (isDark ? '#818CF8' : '#4F46E5') : (isDark ? '#475569' : '#94A3B8'),
                          elevation: 1,
                          shadowColor: '#000',
                          shadowOffset: { width: 0, height: 1 },
                          shadowOpacity: isDark ? 0.2 : 0.05,
                          shadowRadius: 2
                        }}>
                          {/* Case Header */}
                          <View style={{ 
                            flexDirection: isRTL ? 'row-reverse' : 'row', 
                            justifyContent: 'space-between', 
                            alignItems: 'center', 
                            marginBottom: 12,
                            paddingBottom: 8,
                            borderBottomWidth: 1,
                            borderBottomColor: colors.border
                          }}>
                            <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', alignItems: 'center', gap: 6 }}>
                              <View style={{ 
                                width: 8, 
                                height: 8, 
                                borderRadius: 4, 
                                backgroundColor: hasPlan ? (isDark ? '#818CF8' : '#4F46E5') : (isDark ? '#475569' : '#94A3B8') 
                              }} />
                              <Text style={{ fontSize: 15, fontWeight: 'bold', color: colors.text }}>
                                {c.title}
                              </Text>
                            </View>
                            <View style={{ 
                              backgroundColor: hasPlan 
                                ? (isDark ? 'rgba(99, 102, 241, 0.2)' : '#EEF2FF') 
                                : (isDark ? '#1E293B' : '#F1F5F9'),
                              paddingHorizontal: 8,
                              paddingVertical: 3,
                              borderRadius: 8
                            }}>
                              <Text style={{ fontSize: 11, fontWeight: 'bold', color: hasPlan ? (isDark ? '#818CF8' : '#4F46E5') : colors.textSecondary }}>
                                {hasPlan ? (language === 'ar' ? 'تمت تهيئة الخطة' : 'Plan Configured') : (language === 'ar' ? 'لم تُهيّأ بعد' : 'No plan')}
                              </Text>
                            </View>
                          </View>

                          {/* Plan Details representation */}
                          {hasPlan && plan ? (
                            <View style={{ gap: 10, marginBottom: 14 }}>
                              {plan.title ? (
                                <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', alignItems: 'flex-start', gap: 6 }}>
                                  <ClipboardList size={14} color={colors.textSecondary} style={{ marginTop: 2 }} />
                                  <Text style={{ fontSize: 13, fontWeight: '700', color: colors.text, flex: 1, textAlign }}>
                                    {language === 'ar' ? 'مسمى الخطة: ' : 'Plan Title: '}
                                    <Text style={{ fontWeight: 'normal', color: colors.textSecondary }}>{plan.title}</Text>
                                  </Text>
                                </View>
                              ) : null}

                              {/* Materials */}
                              {plan.materials && plan.materials.length > 0 ? (
                                <View style={{ alignItems: isRTL ? 'flex-end' : 'flex-start', marginTop: 4 }}>
                                  <Text style={{ fontSize: 12, fontWeight: '700', color: colors.textSecondary, marginBottom: 4 }}>
                                    {language === 'ar' ? 'المواد المضافة يدوياً للمريض:' : 'Manually Added Materials:'}
                                  </Text>
                                  <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', flexWrap: 'wrap', gap: 6 }}>
                                    {plan.materials.map((mat, mIdx) => (
                                      <View key={mIdx} style={{
                                        backgroundColor: isDark ? 'rgba(99, 102, 241, 0.2)' : '#EEF2FF',
                                        paddingHorizontal: 8,
                                        paddingVertical: 3,
                                        borderRadius: 12,
                                        borderWidth: 1,
                                        borderColor: isDark ? '#4F46E5' : '#C7D2FE'
                                      }}>
                                        <Text style={{ fontSize: 11, color: isDark ? '#818CF8' : '#4F46E5', fontWeight: '600' }}>{mat}</Text>
                                      </View>
                                    ))}
                                  </View>
                                </View>
                              ) : null}

                              {/* Plan Details notes */}
                              {plan.details ? (
                                <View style={{ backgroundColor: colors.surface, padding: 10, borderRadius: 12, borderWidth: 1, borderColor: colors.border, marginTop: 4 }}>
                                  <Text style={{ fontSize: 11, fontWeight: 'bold', color: colors.textSecondary, textAlign, marginBottom: 2 }}>
                                    {language === 'ar' ? 'تفاصيل وملاحظات خطة العلاج:' : 'Plan Details & Notes:'}
                                  </Text>
                                  <Text style={{ fontSize: 12, color: colors.text, lineHeight: 18, textAlign }}>{plan.details}</Text>
                                </View>
                              ) : null}
                            </View>
                          ) : (
                            <Text style={{ fontSize: 12, color: colors.textSecondary, fontStyle: 'italic', textAlign, marginTop: 4, marginBottom: 12 }}>
                              {language === 'ar' ? 'لا توجد خطة علاجية مهيأة لهذه الحالة بعد.' : 'No treatment plan configured for this case yet.'}
                            </Text>
                          )}

                          {/* Redesigned Actions Section (Surgical spacing, non-cluttered layout) */}
                          <View style={{ gap: 8, marginTop: 4 }}>
                            {/* Line 1: Primary Action Button (The single clear gate for configuration) */}
                            <TouchableOpacity 
                              onPress={() => openTreatmentPlanModal(liveAccount.id, c)}
                              style={{
                                flexDirection: isRTL ? 'row-reverse' : 'row',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: 6,
                                backgroundColor: isDark ? 'rgba(99, 102, 241, 0.2)' : '#EEF2FF',
                                borderWidth: 1.5,
                                borderColor: isDark ? '#4F46E5' : '#C7D2FE',
                                paddingVertical: 12,
                                borderRadius: 12,
                                minHeight: 45
                              }}
                            >
                              <Edit2 size={14} color={isDark ? '#818CF8' : '#4F46E5'} />
                              <Text style={{ fontSize: 13, fontWeight: 'bold', color: isDark ? '#818CF8' : '#4F46E5' }}>
                                {hasPlan ? (language === 'ar' ? 'تعديل خطة العلاج 📝' : 'Edit Treatment Plan 📝') : (language === 'ar' ? 'إعداد خطة العلاج 📝' : 'Configure Treatment Plan 📝')}
                              </Text>
                            </TouchableOpacity>

                            {/* Line 2: Preview & Share Action Button */}
                            {hasPlan && (
                              <TouchableOpacity 
                                onPress={() => setSharePreview({ patientName: liveAccount.patientName, patientCase: c })}
                                style={{
                                  flexDirection: isRTL ? 'row-reverse' : 'row',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  gap: 6,
                                  backgroundColor: '#F5F3FF',
                                  borderWidth: 1.5,
                                  borderColor: '#DDD6FE',
                                  paddingVertical: 12,
                                  borderRadius: 12,
                                  minHeight: 45
                                }}
                              >
                                <Eye size={14} color="#7C3AED" />
                                <Text style={{ fontSize: 13, fontWeight: 'bold', color: '#7C3AED' }}>
                                  {language === 'ar' ? 'معاينة ومشاركة خطة العلاج 👁️' : 'Preview & Share Plan 👁️'}
                                </Text>
                              </TouchableOpacity>
                            )}
                          </View>
                        </View>
                      );
                    })}
                  </View>
                )}
              </Card>
            </>
          )}

          {detailsTab === 'radiology' && (
            <View style={styles.radiologyContainer}>
              <TouchableOpacity style={styles.uploadCard} onPress={handlePickImage}>
                <View style={styles.uploadIconContainer}>
                  <Plus size={32} color="#4F46E5" />
                </View>
                <Text style={styles.uploadTitle}>{t('رفع صورة أشعة جديدة')}</Text>
                <Text style={styles.uploadSubtitle}>{t('اختر من مكتبة الصور')}</Text>
              </TouchableOpacity>

              <View style={styles.imageGrid}>
                {(!liveAccount.images || liveAccount.images.length === 0) ? (
                  <View style={styles.emptyGridState}>
                    <ImageIcon size={48} color="#E2E8F0" />
                    <Text style={styles.emptyGridText}>{t('لا توجد صور أشعة محفوظة')}</Text>
                  </View>
                ) : (
                  liveAccount.images.map(img => (
                    <TouchableOpacity 
                      key={img.id} 
                      style={styles.imageCard}
                      onPress={() => setViewingImage(img)}
                    >
                      <Image source={{ uri: img.uri }} style={styles.imagePreview} resizeMode="cover" />
                      <View style={styles.imageFooter}>
                        <View style={styles.imageInfo}>
                          <Text style={styles.imageDate}>{img.date}</Text>
                          {img.note && <Text style={styles.imageNotePreview} numberOfLines={1}>{img.note}</Text>}
                        </View>
                        <TouchableOpacity onPress={() => handleDeleteImage(img.id)} style={styles.deleteImageIcon}>
                          <Trash2 size={12} color="#E11D48" />
                        </TouchableOpacity>
                      </View>
                    </TouchableOpacity>
                  ))
                )}
              </View>
            </View>
          )}

          {detailsTab === 'billing' && (
            <>
              {liveAccount.cases.length === 0 ? (
            <View style={styles.emptyState}>
              <History size={48} color="#E2E8F0" />
              <Text style={styles.emptyText}>{t('لا توجد حالات مسجلة لهذا المريض')}</Text>
              <Button 
                title={t('إضافة أول حالة')} 
                onPress={openAddCaseModal} 
                style={{marginTop: 24}}
              />
            </View>
          ) : (
            liveAccount.cases.sort((a,b) => b.createdAt - a.createdAt).map(c => {
              const totalPaid = c.payments.reduce((sum, p) => sum + p.amount, 0);
              const remaining = c.totalCost - totalPaid;
              
              const getCaseStatusBadge = (status: string) => {
                const isAr = language === 'ar';
                if (status === 'completed') {
                  return (
                    <View style={{ backgroundColor: '#DCFCE7', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, borderWidth: 1, borderColor: '#A7F3D0' }}>
                      <Text style={{ fontSize: 11, color: '#15803D', fontWeight: 'bold' }}>
                        {isAr ? 'منتهي ✅' : 'Completed ✅'}
                      </Text>
                    </View>
                  );
                } else if (status === 'active') {
                  return (
                    <View style={{ backgroundColor: '#DBEAFE', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, borderWidth: 1, borderColor: '#BFDBFE' }}>
                      <Text style={{ fontSize: 11, color: '#1E40AF', fontWeight: 'bold' }}>
                        {isAr ? 'قيد العلاج ⚡' : 'Active ⚡'}
                      </Text>
                    </View>
                  );
                } else {
                  return (
                    <View style={{ backgroundColor: '#F1F5F9', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, borderWidth: 1, borderColor: '#E2E8F0' }}>
                      <Text style={{ fontSize: 11, color: '#475569', fontWeight: 'bold' }}>
                        {isAr ? 'معلق ⏳' : 'Pending ⏳'}
                      </Text>
                    </View>
                  );
                }
              };

              const getPaymentStatusBadge = (rem: number, paid: number, cost: number) => {
                const isAr = language === 'ar';
                if (cost === 0) {
                  return (
                    <View style={{ backgroundColor: '#F1F5F9', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, borderWidth: 1, borderColor: '#E2E8F0' }}>
                      <Text style={{ fontSize: 11, color: '#475569', fontWeight: 'bold' }}>
                        {isAr ? 'مجاني 🎁' : 'Free 🎁'}
                      </Text>
                    </View>
                  );
                }
                if (rem <= 0) {
                  return (
                    <View style={{ backgroundColor: '#D1FAE5', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, borderWidth: 1, borderColor: '#A7F3D0' }}>
                      <Text style={{ fontSize: 11, color: '#065F46', fontWeight: 'bold' }}>
                        {isAr ? 'مدفوع 🟢' : 'Paid 🟢'}
                      </Text>
                    </View>
                  );
                } else if (paid > 0) {
                  return (
                    <View style={{ backgroundColor: '#FEF3C7', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, borderWidth: 1, borderColor: '#FDE68A' }}>
                      <Text style={{ fontSize: 11, color: '#92400E', fontWeight: 'bold' }}>
                        {isAr ? 'متبقي 🟡' : 'Remaining 🟡'}
                      </Text>
                    </View>
                  );
                } else {
                  return (
                    <View style={{ backgroundColor: '#FFE4E6', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, borderWidth: 1, borderColor: '#FECDD3' }}>
                      <Text style={{ fontSize: 11, color: '#9F1239', fontWeight: 'bold' }}>
                        {isAr ? 'ذمم 🔴' : 'Debt 🔴'}
                      </Text>
                    </View>
                  );
                }
              };

              return (
                <Card key={c.id} style={[styles.caseCard, { borderRadius: 20, padding: 18, borderLeftWidth: 4, borderLeftColor: c.status === 'completed' ? '#A7F3D0' : '#C7D2FE', marginBottom: 16 }]}>
                  {/* Status Badges Group */}
                  <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 14 }}>
                    {getCaseStatusBadge(c.status)}
                    {getPaymentStatusBadge(remaining, totalPaid, c.totalCost)}
                  </View>

                  <View style={[styles.caseHeader, { marginBottom: 14, flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
                    <View style={[styles.caseTitleRow, { paddingHorizontal: 0, alignItems: isRTL ? 'flex-end' : 'flex-start' }]}>
                      <View style={{ flexDirection: flexRow, alignItems: 'center', gap: 8 }}>
                        <Text style={[styles.caseTitle, { fontSize: 17, fontWeight: '700', color: '#0F172A' }]}>{c.title}</Text>
                        
                        <TouchableOpacity 
                          style={{ padding: 6, backgroundColor: '#F1F5F9', borderRadius: 8 }} 
                          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                          onPress={() => {
                            setCaseForm({ 
                              title: c.title, 
                              cost: c.totalCost.toString(), 
                              patientName: liveAccount.patientName,
                              expectedSessions: c.treatmentPlan?.expectedSessions?.toString() || '',
                              patientPhone: ''
                            });
                            setEditingCaseId(c.id);
                            setShowAddCase(true);
                          }}
                        >
                          <Edit2 size={13} color="#4F46E5" />
                        </TouchableOpacity>

                        <TouchableOpacity 
                          style={{ padding: 6, backgroundColor: '#FFE4E6', borderRadius: 8 }} 
                          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                          onPress={() => {
                            Alert.alert(
                              t('حذف الحالة'),
                              t('هل أنت متأكد من حذف هذه الحالة وكل سجلات الدفع التابعة لها؟'),
                              [
                                  { text: t('إلغاء'), style: 'cancel' },
                                { 
                                  text: t('حذف'), 
                                  style: 'destructive', 
                                  onPress: () => deleteCase(liveAccount.id, c.id) 
                                }
                              ]
                            );
                          }}
                        >
                          <Trash2 size={13} color="#E11D48" />
                        </TouchableOpacity>
                      </View>
                      <Text style={[styles.caseDate, { fontSize: 11, color: '#64748B', marginTop: 4 }]}>
                        {new Date(c.createdAt).toLocaleDateString(language === 'ar' ? 'ar-SY' : 'en-US', { day: 'numeric', month: 'short', year: 'numeric' })}
                      </Text>
                    </View>
                    <View style={[styles.totalValueContainer, { alignItems: isRTL ? 'flex-start' : 'flex-end' }]}>
                       <Text style={[styles.totalLabel, { fontSize: 9, color: '#64748B', fontWeight: 'bold' }]}>{t('التكلفة الإجمالية')}</Text>
                       <Text style={[styles.totalValue, { fontSize: 16, fontWeight: '800', color: '#0F172A', marginTop: 2 }]}>{c.totalCost.toLocaleString()} {getCurrencySymbol(profile, localCurrency)}</Text>
                    </View>
                  </View>

                  <View style={[styles.caseStats, { backgroundColor: '#F8FAFC', borderRadius: 16, padding: 14, marginBottom: 16, borderWidth: 1, borderColor: '#F1F5F9', flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
                    <View style={styles.caseStatItem}>
                      <Text style={[styles.statLabel, { color: '#64748B', fontSize: 10, fontWeight: '600' }]}>{t('المدفوع')}</Text>
                      <Text style={[styles.statValue, { color: '#16A34A', fontSize: 13, fontWeight: '700', marginTop: 2 }]}>{totalPaid.toLocaleString()} {getCurrencySymbol(profile, localCurrency)}</Text>
                    </View>
                    <View style={[styles.statDivider, { backgroundColor: 'rgba(15, 23, 42, 0.05)' }]} />
                    <View style={styles.caseStatItem}>
                      <Text style={[styles.statLabel, { color: '#64748B', fontSize: 10, fontWeight: '600' }]}>{t('المتبقي')}</Text>
                      <Text style={[styles.statValue, { color: remaining > 0 ? '#DC2626' : '#64748B', fontSize: 13, fontWeight: '700', marginTop: 2 }]}>
                        {remaining.toLocaleString()} {getCurrencySymbol(profile, localCurrency)}
                      </Text>
                    </View>
                    <View style={[styles.statDivider, { backgroundColor: 'rgba(15, 23, 42, 0.05)' }]} />
                    <View style={styles.caseStatItem}>
                      <Text style={[styles.statLabel, { color: '#64748B', fontSize: 10, fontWeight: '600' }]}>{language === 'ar' ? 'عدد الجلسات' : 'Sessions'}</Text>
                      <Text style={[styles.statValue, { color: '#4F46E5', fontSize: 13, fontWeight: '700', marginTop: 2 }]}>
                        {c.treatmentPlan?.completedSessions || 0}
                      </Text>
                    </View>
                  </View>

                  <View style={[styles.paymentsList, { borderTopWidth: 1, borderTopColor: 'rgba(15, 23, 42, 0.05)', paddingTop: 14, gap: 10 }]}>
                    <Text style={[styles.paymentsTitle, { fontSize: 12, fontWeight: 'bold', color: '#1E293B', textAlign, marginBottom: 4 }]}>{t('سجل الدفعات:')}</Text>
                    {c.payments.length === 0 ? (
                      <Text style={[styles.noPayments, { fontStyle: 'italic', color: '#94A3B8', fontSize: 11, textAlign }]}>{t('لا توجد دفعات مسجلة')}</Text>
                    ) : (
                      c.payments.map((p, idx) => (
                        <View key={p.id} style={[styles.paymentItem, { backgroundColor: '#F8FAFC', padding: 12, borderRadius: 12, borderWidth: 1, borderColor: '#F1F5F9', marginBottom: 6 }]}>
                          <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                            <View style={{ alignItems: isRTL ? 'flex-end' : 'flex-start' }}>
                               <Text style={{ fontSize: 13, fontWeight: 'bold', color: '#0F172A' }}>{p.amount.toLocaleString()} {getCurrencySymbol(profile, localCurrency)}</Text>
                               <Text style={{ fontSize: 10, color: '#64748B', marginTop: 2 }}>{p.date}</Text>
                            </View>
                            <TouchableOpacity 
                              onPress={() => {
                                setPaymentForm({ 
                                  amount: p.amount.toString(), 
                                  date: new Date(p.date), 
                                  note: p.note || '' 
                                });
                                setShowAddPayment({ caseId: c.id, paymentId: p.id, currentAmount: p.amount });
                              }}
                              style={{ width: 34, height: 34, borderRadius: 10, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#E2E8F0' }}
                            >
                               <Edit2 size={12} color="#4F46E5" />
                            </TouchableOpacity>
                          </View>
                          {p.note ? <Text style={{ fontSize: 11, color: '#475569', marginTop: 4, textAlign }}>{p.note}</Text> : null}
                        </View>
                      ))
                    )}
                  </View>

                  <View style={[styles.caseActions, { marginTop: 14, gap: 12 }]}>
                    <TouchableOpacity 
                      style={[styles.addPaymentBtn, { height: 42, borderRadius: 12, justifyContent: 'center', alignItems: 'center' }]} 
                      onPress={() => setShowAddPayment({caseId: c.id})}
                    >
                      <PlusCircle size={16} color="#4F46E5" />
                      <Text style={[styles.addPaymentText, { fontSize: 11, fontWeight: 'bold' }]}>{t('إضافة دفعة')}</Text>
                    </TouchableOpacity>
                    
                    {c.status === 'active' && (
                      <TouchableOpacity 
                        style={[styles.closeCaseBtn, { height: 42, borderRadius: 12, justifyContent: 'center', alignItems: 'center' }]}
                        onPress={() => updateCaseStatus(liveAccount.id, c.id, 'completed')}
                      >
                        <CheckCircle2 size={16} color="#10B981" />
                        <Text style={[styles.closeCaseText, { fontSize: 11, fontWeight: 'bold' }]}>{t('إغلاق الحالة')}</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                </Card>
              );
            })
          )}
            </>
          )}
        </ScrollView>

        {/* Context-aware FAB */}
        {(!isEditingMedical || detailsTab !== 'medical') && (
          <TouchableOpacity 
            style={[styles.fabSmall, { right: 24, left: undefined }]} 
            onPress={() => {
              if (detailsTab === 'billing') openAddCaseModal();
              else if (detailsTab === 'radiology') handlePickImage();
              else setIsEditingMedical(true);
            }}
          >
            {detailsTab === 'medical' ? (
              <Edit2 size={24} color="white" />
            ) : (
              <Plus size={24} color="white" />
            )}
          </TouchableOpacity>
        )}

         {/* Modals for Details View */}
        <Modal visible={!!pendingImage} transparent animationType="slide">
          <TouchableOpacity 
            style={styles.modalOverlay} 
            activeOpacity={1} 
            onPress={() => setPendingImage(null)}
          >
            <TouchableOpacity activeOpacity={1}>
              <Card style={styles.modalCard}>
                <View style={styles.modalHeader}>
                  <Text style={styles.modalTitle}>{t('إضافة ملاحظة على الصورة')}</Text>
                  <TouchableOpacity onPress={() => setPendingImage(null)}>
                    <X size={20} color="#64748B" />
                  </TouchableOpacity>
                </View>
                
                {pendingImage && (
                  <Image source={{ uri: pendingImage }} style={styles.pendingImagePreview} resizeMode="contain" />
                )}
                
                <Input 
                  placeholder={t('أدخل ملاحظة اختيارية (مثلاً: الفك العلوي يمين)')} 
                  value={imageNoteForm} 
                  onChangeText={setImageNoteForm}
                />
                
                <View style={styles.modalFooter}>
                  <Button 
                    title={t('Cancel')} 
                    onPress={() => setPendingImage(null)} 
                    variant="secondary" 
                    style={styles.flex1} 
                  />
                  <Button 
                    title={isUploading ? t('جاري الرفع...') : t('تأكيد الرفع')} 
                    onPress={confirmUploadImage} 
                    loading={isUploading}
                    style={styles.flex2} 
                  />
                </View>
              </Card>
            </TouchableOpacity>
          </TouchableOpacity>
        </Modal>

        <Modal 
          visible={!!viewingImage} 
          transparent 
          animationType="fade" 
          statusBarTranslucent 
          onRequestClose={() => setViewingImage(null)}
        >
          <View style={styles.fullscreenOverlay}>
             <SafeAreaView style={[styles.fullscreenHeader, { backgroundColor: 'rgba(0,0,0,0.8)' }]}>
              <View style={styles.flexRowBetween}>
                {viewingImage && (
                  <TouchableOpacity 
                    onPress={() => saveToGallery(viewingImage.uri)} 
                    style={[styles.saveBtnCircle, { backgroundColor: '#10B981', zIndex: 100 }]}
                    hitSlop={{ top: 20, bottom: 20, left: 20, right: 20 }}
                  >
                    <Download size={24} color="white" />
                  </TouchableOpacity>
                )}
                <View style={{ flex: 1, alignItems: 'flex-end', paddingHorizontal: 16 }}>
                  <Text style={styles.fullscreenDate}>{viewingImage?.date}</Text>
                  <Text style={styles.fullscreenNote} numberOfLines={1}>{viewingImage?.note || 'بدون ملاحظات'}</Text>
                </View>
                <TouchableOpacity 
                   onPress={() => setViewingImage(null)} 
                   style={[styles.fullscreenClose, { backgroundColor: 'rgba(255,255,255,0.2)', zIndex: 100 }]}
                   hitSlop={{ top: 20, bottom: 20, left: 20, right: 20 }}
                >
                  <X size={32} color="white" />
                </TouchableOpacity>
              </View>
            </SafeAreaView>
            
            {viewingImage && (
              <ImageViewer
                imageUrls={[{ url: viewingImage.uri }]}
                onCancel={() => setViewingImage(null)}
                enableSwipeDown
                onSwipeDown={() => setViewingImage(null)}
                renderIndicator={() => null}
                style={styles.flex1}
                backgroundColor="black"
              />
            )}
          </View>
        </Modal>

        <Modal visible={showAddCase} animationType="slide" transparent>
          <TouchableOpacity 
            style={styles.modalOverlay} 
            activeOpacity={1} 
            onPress={() => { setShowAddCase(false); setEditingCaseId(null); setCaseForm({ title: '', cost: '', patientName: '', expectedSessions: '', patientPhone: '' }); setSelectedTemplateId(''); }}
          >
            <TouchableOpacity activeOpacity={1}>
              <Card style={styles.modalCard}>
                <View style={styles.modalHeader}>
                  <Text style={styles.modalTitle}>{editingCaseId ? t('تعديل حالة علاجية') : t('إضافة حالة علاجية')}</Text>
                  <TouchableOpacity onPress={() => { setShowAddCase(false); setEditingCaseId(null); setCaseForm({ title: '', cost: '', patientName: '', expectedSessions: '', patientPhone: '' }); setSelectedTemplateId(''); }}>
                    <X size={20} color="#64748B" />
                  </TouchableOpacity>
                </View>
                <Input label={t('عنوان الحالة')} placeholder={t('مثلاً: تقويم، علاج عصب...')} value={caseForm.title} onChangeText={t => setCaseForm({...caseForm, title: t})} />
                
                {!editingCaseId && templates.length > 0 && (
                  <View style={styles.templateSection}>
                    <Text style={[styles.inputLabelSimple, { textAlign }]}>{t('أو اختر من قوالب الحالات الجاهزة:')}</Text>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={[styles.templatePicker, { flexDirection: flexRow }]} showsVerticalScrollIndicator={false}>
                       {templates.map(tmp => (
                         <TouchableOpacity 
                           key={tmp.id} 
                           style={[styles.templateBtn, selectedTemplateId === tmp.id && styles.activeTemplateBtn]}
                           onPress={() => {
                             setSelectedTemplateId(tmp.id);
                             setCaseForm({ 
                               ...caseForm, 
                               title: tmp.name,
                               cost: tmp.basePrice ? tmp.basePrice.toString() : caseForm.cost,
                               expectedSessions: tmp.expectedSessions ? tmp.expectedSessions.toString() : '1'
                             });
                           }}
                         >
                            <Text style={[styles.templateBtnText, selectedTemplateId === tmp.id && styles.activeTemplateBtnText]}>{tmp.name}</Text>
                         </TouchableOpacity>
                       ))}
                    </ScrollView>
                  </View>
                )}

                <Input label={t('التكلفة الإجمالية')} keyboardType="numeric" placeholder="0" value={caseForm.cost} onChangeText={t => setCaseForm({...caseForm, cost: t})} />
                

                <Button title={editingCaseId ? t('تعديل الحالة') : t('حفظ الحالة')} onPress={handleCreateCase} style={{marginTop: 16}} />
              </Card>
            </TouchableOpacity>
          </TouchableOpacity>
        </Modal>

        <Modal visible={!!showAddPayment} animationType="slide" transparent>
          <TouchableOpacity 
            style={styles.modalOverlay} 
            activeOpacity={1} 
            onPress={() => setShowAddPayment(null)}
          >
            <TouchableOpacity activeOpacity={1}>
              <Card style={styles.modalCard}>
                <View style={styles.modalHeader}>
                  <Text style={styles.modalTitle}>{t('تسجيل دفعة جديدة' as any)}</Text>
                  <TouchableOpacity onPress={() => setShowAddPayment(null)}>
                    <X size={20} color="#64748B" />
                  </TouchableOpacity>
                </View>
                <Input label={t('المبلغ' as any)} keyboardType="numeric" placeholder="0" value={paymentForm.amount} onChangeText={t => setPaymentForm({...paymentForm, amount: t})} />
                <TouchableOpacity onPress={() => setShowDatePicker(true)}>
                  <Input label={t('التاريخ' as any)} icon={Calendar} value={paymentForm.date.toLocaleDateString()} editable={false} pointerEvents="none" />
                </TouchableOpacity>

                <Input label={t('ملاحظة (اختياري)' as any)} placeholder="..." value={paymentForm.note} onChangeText={t => setPaymentForm({...paymentForm, note: t})} />
                <Button title={t('تأكيد الدفعة')} onPress={handleAddPayment} style={{marginTop: 16}} />
              </Card>
            </TouchableOpacity>
          </TouchableOpacity>
        </Modal>

        {/* Treatment Plan Modal */}
        <Modal 
          visible={!!showTreatmentPlanModal} 
          animationType="slide" 
          transparent
          onRequestClose={() => setShowTreatmentPlanModal(null)}
        >
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            style={{ flex: 1 }}
          >
            <TouchableOpacity 
              style={styles.modalOverlay} 
              activeOpacity={1} 
              onPress={() => setShowTreatmentPlanModal(null)}
            >
              <View style={styles.modalContentGlue}>
                <TouchableWithoutFeedback>
                  <Card style={styles.bottomSheetCard}>
                    <View style={styles.modalHeader}>
                      <Text style={styles.modalTitle}>
                        {language === 'ar' ? 'خطة علاج الحالة' : 'Case Treatment Plan'}
                      </Text>
                      <TouchableOpacity onPress={() => setShowTreatmentPlanModal(null)}>
                        <X size={20} color="#64748B" />
                      </TouchableOpacity>
                    </View>

                    <ScrollView 
                      style={{ maxHeight: WINDOW_HEIGHT * 0.7 }} 
                      showsVerticalScrollIndicator={false}
                      keyboardShouldPersistTaps="handled"
                    >
                    {/* Plan Title */}
                    <Input 
                      label={language === 'ar' ? 'عنوان خطة العلاج' : 'Treatment Plan Title'} 
                      placeholder={language === 'ar' ? 'مثال: تقويم الفك السفلي والمتابعة الدوريّة' : 'e.g. Lower jaw orthodontics and follow-up'} 
                      value={treatmentPlanForm.title} 
                      onChangeText={t => setTreatmentPlanForm(prev => ({ ...prev, title: t }))} 
                    />

                    {/* Materials Manual Adding */}
                    <View style={{ marginBottom: 16 }}>
                      <Text style={{ fontSize: 13, fontWeight: '700', color: colors.textSecondary, textAlign, marginBottom: 4 }}>
                        {language === 'ar' ? 'المواد المضافة يدوياً للمريض' : 'Manually Added Materials'}
                      </Text>
                      <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', gap: 8, alignItems: 'center' }}>
                        <TextInput
                          ref={materialsInputRef}
                          placeholder={language === 'ar' ? 'مثال: سلك معدني، مطاط...' : 'e.g. Metal wire, rubber...'}
                          value={newMaterialInput}
                          onChangeText={setNewMaterialInput}
                          returnKeyType="done"
                          blurOnSubmit={false}
                          onSubmitEditing={() => {
                            if (newMaterialInput.trim()) {
                              setTreatmentPlanForm(prev => ({
                                ...prev,
                                materials: [...prev.materials, newMaterialInput.trim()]
                              }));
                              setNewMaterialInput('');
                            }
                          }}
                          placeholderTextColor={colors.textSecondary}
                          style={{
                            flex: 1,
                            backgroundColor: colors.inputBackground,
                            borderWidth: 1,
                            borderColor: colors.border,
                            borderRadius: 12,
                            paddingHorizontal: 16,
                            height: 48,
                            textAlign: isRTL ? 'right' : 'left',
                            color: colors.text,
                            fontSize: 14
                          }}
                        />
                        <TouchableOpacity 
                          onPress={() => {
                            if (newMaterialInput.trim()) {
                              setTreatmentPlanForm(prev => ({
                                ...prev,
                                materials: [...prev.materials, newMaterialInput.trim()]
                              }));
                              setNewMaterialInput('');
                              // Refocus to keep keyboard active
                              setTimeout(() => {
                                materialsInputRef.current?.focus();
                              }, 50);
                            }
                          }}
                          style={{
                            backgroundColor: colors.primary,
                            height: 48,
                            paddingHorizontal: 16,
                            borderRadius: 12,
                            justifyContent: 'center',
                            alignItems: 'center'
                          }}
                        >
                          <Text style={{ color: 'white', fontWeight: 'bold', fontSize: 14 }}>
                            {language === 'ar' ? 'إضافة +' : 'Add +'}
                          </Text>
                        </TouchableOpacity>
                      </View>

                      {/* Displaying Materials as tags/chips */}
                      {treatmentPlanForm.materials.length > 0 ? (
                        <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
                          {treatmentPlanForm.materials.map((mat, index) => (
                            <View key={index} style={{
                              flexDirection: isRTL ? 'row-reverse' : 'row',
                              alignItems: 'center',
                              backgroundColor: isDark ? 'rgba(99, 102, 241, 0.2)' : '#EEF2FF',
                              borderColor: isDark ? '#4F46E5' : '#C7D2FE',
                              borderWidth: 1,
                              borderRadius: 16,
                              paddingHorizontal: 10,
                              paddingVertical: 4,
                              gap: 6
                            }}>
                              <Text style={{ fontSize: 12, color: isDark ? '#818CF8' : '#4F46E5', fontWeight: '700' }}>{mat}</Text>
                              <TouchableOpacity onPress={() => {
                                setTreatmentPlanForm(prev => ({
                                  ...prev,
                                  materials: prev.materials.filter((_, idx) => idx !== index)
                                }));
                              }}>
                                <X size={12} color={isDark ? '#818CF8' : '#4F46E5'} />
                              </TouchableOpacity>
                            </View>
                          ))}
                        </View>
                      ) : (
                        <Text style={{ fontSize: 11, color: colors.textSecondary, fontStyle: 'italic', textAlign, marginTop: 6 }}>
                          {language === 'ar' ? 'لم يتم إضافة أي مواد بعد.' : 'No materials added yet.'}
                        </Text>
                      )}
                    </View>

                    {/* Details Text Area */}
                    <View style={{ marginBottom: 20 }}>
                      <Text style={{ fontSize: 13, fontWeight: '700', color: colors.textSecondary, textAlign, marginBottom: 4 }}>
                        {language === 'ar' ? 'التفاصيل والملاحظات الإضافية' : 'Additional Details & Notes'}
                      </Text>
                      <TextInput 
                        multiline 
                        numberOfLines={5} 
                        placeholder={language === 'ar' ? 'اكتب هنا تفاصيل وملاحظات خطة العلاج للمريض...' : 'Write patient treatment plan details and notes here...'} 
                        placeholderTextColor={colors.textSecondary}
                        value={treatmentPlanForm.details} 
                        onChangeText={t => setTreatmentPlanForm(prev => ({ ...prev, details: t }))} 
                        style={{
                          backgroundColor: colors.inputBackground,
                          borderWidth: 1,
                          borderColor: colors.border,
                          borderRadius: 12,
                          padding: 12,
                          height: 100,
                          textAlignVertical: 'top',
                          textAlign: isRTL ? 'right' : 'left',
                          color: colors.text,
                          fontSize: 14
                        }}
                      />
                    </View>
                  </ScrollView>

                  <View style={styles.modalFooter}>
                    <Button 
                      title={language === 'ar' ? 'إلغاء' : 'Cancel'} 
                      onPress={() => setShowTreatmentPlanModal(null)} 
                      variant="secondary" 
                      style={styles.flex1} 
                    />
                    <Button 
                      title={language === 'ar' ? 'حفظ الخطة' : 'Save Plan'} 
                      onPress={handleSaveTreatmentPlan} 
                      style={styles.flex2} 
                    />
                  </View>
                </Card>
              </TouchableWithoutFeedback>
            </View>
          </TouchableOpacity>
          </KeyboardAvoidingView>
        </Modal>

        {/* Lab Case Management Modal */}
        <Modal 
          visible={!!showLabCaseModal} 
          animationType="slide" 
          transparent
          onRequestClose={() => setShowLabCaseModal(null)}
        >
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            style={{ flex: 1 }}
          >
            <TouchableOpacity 
              style={styles.modalOverlay} 
              activeOpacity={1} 
              onPress={() => setShowLabCaseModal(null)}
            >
              <View style={styles.modalContentGlue}>
                <TouchableWithoutFeedback>
                  <Card style={styles.bottomSheetCard}>
                    <View style={styles.modalHeader}>
                      <Text style={styles.modalTitle}>
                        {language === 'ar' ? 'إعداد الحالة المخبرية 🔬' : 'Configure Lab Case 🔬'}
                      </Text>
                      <TouchableOpacity onPress={() => setShowLabCaseModal(null)}>
                        <X size={20} color="#64748B" />
                      </TouchableOpacity>
                    </View>

                    <ScrollView 
                      style={{ maxHeight: WINDOW_HEIGHT * 0.7 }} 
                      showsVerticalScrollIndicator={false}
                      keyboardShouldPersistTaps="handled"
                    >
                    <TouchableOpacity 
                      onPress={() => setLabCaseForm(prev => ({ ...prev, hasLabCase: !prev.hasLabCase }))}
                      style={{
                        flexDirection: isRTL ? 'row-reverse' : 'row',
                        alignItems: 'center',
                        backgroundColor: labCaseForm.hasLabCase ? (isDark ? '#451a03' : '#FFFBEB') : colors.inputBackground,
                        padding: 14,
                        borderRadius: 12,
                        borderWidth: 1.5,
                        borderColor: labCaseForm.hasLabCase ? (isDark ? '#d97706' : '#FCD34D') : colors.border,
                        marginBottom: 16,
                        justifyContent: 'space-between'
                      }}
                    >
                      <Text style={{ fontSize: 14, fontWeight: 'bold', color: colors.text }}>
                        {language === 'ar' ? 'هل يوجد حالة مخبرية لهذا العلاج؟' : 'Is there a laboratory case for this treatment?'}
                      </Text>
                      <View style={{
                        width: 24,
                        height: 24,
                        borderRadius: 12,
                        borderWidth: 2,
                        borderColor: labCaseForm.hasLabCase ? (isDark ? '#f59e0b' : '#D97706') : colors.textSecondary,
                        justifyContent: 'center',
                        alignItems: 'center',
                        backgroundColor: labCaseForm.hasLabCase ? (isDark ? '#f59e0b' : '#D97706') : 'transparent'
                      }}>
                        {labCaseForm.hasLabCase && (
                          <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: 'white' }} />
                        )}
                      </View>
                    </TouchableOpacity>

                    {labCaseForm.hasLabCase && (
                      <View>
                        {/* Lab / Tech Name */}
                        <Input 
                          label={language === 'ar' ? 'اسم المختبر / المخبري' : 'Lab / Technician Name'} 
                          placeholder={language === 'ar' ? 'مثال: مختبر دمشق التخصصي' : 'e.g. Damascus Dental Lab'} 
                          value={labCaseForm.labName} 
                          onChangeText={t => setLabCaseForm(prev => ({ ...prev, labName: t }))} 
                        />

                        {/* Lab Status Selection */}
                        <View style={{ marginBottom: 16 }}>
                          <Text style={{ fontSize: 13, fontWeight: '700', color: colors.textSecondary, textAlign, marginBottom: 6 }}>
                            {language === 'ar' ? 'حالة الطلب المخبري' : 'Lab Request Status'}
                          </Text>
                          <View style={{ gap: 8 }}>
                            {[
                              { value: 'sent', labelAr: '1. اكتشاف حالة مخبرية 🧪', labelEn: '1. Registered Case 🧪' },
                              { value: 'contacted', labelAr: '2. تم التواصل مع المخبري 📞', labelEn: '2. Contacted Lab Tech 📞' },
                              { value: 'received', labelAr: '3. تم الاستلام ✅', labelEn: '3. Received ✅' },
                            ].map((opt) => {
                              const isSel = labCaseForm.status === opt.value;
                              return (
                                <TouchableOpacity
                                  key={opt.value}
                                  onPress={() => setLabCaseForm(prev => ({ ...prev, status: opt.value as any }))}
                                  style={{
                                    flexDirection: isRTL ? 'row-reverse' : 'row',
                                    alignItems: 'center',
                                    padding: 12,
                                    borderRadius: 10,
                                    borderWidth: 1.5,
                                    borderColor: isSel ? colors.primary : colors.border,
                                    backgroundColor: isSel ? colors.primaryLight : colors.surface,
                                    gap: 8
                                  }}
                                >
                                  <View style={{
                                    width: 16,
                                    height: 16,
                                    borderRadius: 8,
                                    borderWidth: 2,
                                    borderColor: isSel ? colors.primary : colors.textSecondary,
                                    justifyContent: 'center',
                                    alignItems: 'center',
                                  }}>
                                    {isSel && (
                                      <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: colors.primary }} />
                                    )}
                                  </View>
                                  <Text style={{ fontSize: 13, fontWeight: isSel ? '700' : 'normal', color: isSel ? colors.primary : colors.textSecondary, textAlign }}>
                                    {language === 'ar' ? opt.labelAr : opt.labelEn}
                                  </Text>
                                </TouchableOpacity>
                              );
                            })}
                          </View>
                        </View>

                        {/* Expected Date - Calendar input */}
                        <View style={{ marginBottom: 16 }}>
                          <Text style={{ fontSize: 13, fontWeight: '700', color: colors.textSecondary, textAlign: isRTL ? 'right' : 'left', marginBottom: 6 }}>
                            {language === 'ar' ? 'تاريخ الوصول المتوقع 📅' : 'Expected Arrival Date 📅'}
                          </Text>
                          <TouchableOpacity
                            onPress={() => setShowExpectedDatePicker(true)}
                            style={{
                              flexDirection: isRTL ? 'row-reverse' : 'row',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              backgroundColor: colors.inputBackground,
                              borderWidth: 1.5,
                              borderColor: colors.border,
                              borderRadius: 12,
                              padding: 12,
                            }}
                          >
                            <Text style={{ fontSize: 14, color: labCaseForm.expectedDate ? colors.text : colors.textSecondary }}>
                              {labCaseForm.expectedDate || (language === 'ar' ? 'اختر التاريخ من التقويم...' : 'Select expected arrival date...')}
                            </Text>
                            <Calendar size={18} color={colors.textSecondary} />
                          </TouchableOpacity>
                        </View>

                        {showExpectedDatePicker && (
                          <DateTimePicker
                            value={labCaseForm.expectedDate ? new Date(labCaseForm.expectedDate) : new Date()}
                            mode="date"
                            display="spinner"
                            onChange={(e: any, d?: Date) => {
                              setShowExpectedDatePicker(Platform.OS === 'ios');
                              if (d) {
                                const formatted = d.toISOString().split('T')[0];
                                setLabCaseForm(prev => ({ ...prev, expectedDate: formatted }));
                              }
                            }}
                          />
                        )}

                        {/* Lab Notes */}
                        <View style={{ marginBottom: 20 }}>
                          <Text style={{ fontSize: 13, fontWeight: '700', color: colors.textSecondary, textAlign, marginBottom: 4 }}>
                            {language === 'ar' ? 'تفاصيل وملاحظات الطلب (نوع التلبيسة، المقاس...)' : 'Order Details & Notes'}
                          </Text>
                          <TextInput 
                            multiline 
                            numberOfLines={3} 
                            placeholder={language === 'ar' ? 'مثال: تلبيسة زيركون لون A2 للسن 11...' : 'e.g. Zircon crown shade A2 for tooth 11...'} 
                            value={labCaseForm.notes} 
                            onChangeText={t => setLabCaseForm(prev => ({ ...prev, notes: t }))} 
                            style={{
                              backgroundColor: colors.inputBackground,
                              borderWidth: 1,
                              borderColor: colors.border,
                              borderRadius: 12,
                              padding: 12,
                              height: 80,
                              textAlignVertical: 'top',
                              textAlign: isRTL ? 'right' : 'left',
                              color: colors.text,
                              fontSize: 14
                            }}
                          />
                        </View>
                      </View>
                    )}
                  </ScrollView>

                  <View style={styles.modalFooter}>
                    <Button 
                      title={language === 'ar' ? 'إلغاء' : 'Cancel'} 
                      onPress={() => setShowLabCaseModal(null)} 
                      variant="secondary" 
                      style={styles.flex1} 
                    />
                    <Button 
                      title={language === 'ar' ? 'حفظ التغييرات' : 'Save Changes'} 
                      onPress={handleSaveLabCase} 
                      style={styles.flex2} 
                    />
                  </View>
                </Card>
              </TouchableWithoutFeedback>
            </View>
          </TouchableOpacity>
          </KeyboardAvoidingView>
        </Modal>

        {/* Styled Date Picker Modal */}
        {Platform.OS === 'ios' ? (
          <Modal visible={showDatePicker} animationType="fade" transparent statusBarTranslucent>
            <TouchableOpacity 
              style={[styles.modalOverlay, { justifyContent: 'center', alignItems: 'center', padding: 20 }]} 
              activeOpacity={1} 
              onPress={() => setShowDatePicker(false)}
            >
              <TouchableOpacity activeOpacity={1} style={{ width: '90%', maxWidth: 400 }}>
                <Card style={[styles.modalCard, { borderRadius: 32 }]}>
                  <View style={styles.modalHeader}>
                    <Text style={styles.modalTitle}>{t('اختر التاريخ')}</Text>
                    <TouchableOpacity onPress={() => setShowDatePicker(false)}>
                      <X size={20} color={colors.textSecondary} />
                    </TouchableOpacity>
                  </View>
                  <View style={{ height: 200, justifyContent: 'center' }}>
                    <DateTimePicker 
                        value={paymentForm.date} 
                        mode="date" 
                        display="spinner" 
                        onChange={(e: any, d?: Date) => {
                          if(d) setPaymentForm({...paymentForm, date: d});
                        }} 
                        textColor={colors.text}
                    />
                  </View>
                  <Button title={t('تأكيد التاريخ')} onPress={() => setShowDatePicker(false)} style={{ marginTop: 20 }} />
                </Card>
              </TouchableOpacity>
            </TouchableOpacity>
          </Modal>
        ) : (
          showDatePicker && (
            <DateTimePicker 
                value={paymentForm.date} 
                mode="date" 
                display="spinner" 
                onChange={(e: any, d?: Date) => {
                  setShowDatePicker(false);
                  if(d) setPaymentForm({...paymentForm, date: d});
                }} 
            />
          )
        )}

        {/* Share Preview Modal (Rendered inside the Patient Details view to display instantly!) */}
        <Modal
          visible={!!sharePreview}
          transparent={true}
          animationType="fade"
          onRequestClose={() => setSharePreview(null)}
        >
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            style={{ flex: 1 }}
          >
            <View style={{ flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.6)', justifyContent: 'center', alignItems: 'center', padding: 16 }}>
              <TouchableOpacity 
                style={StyleSheet.absoluteFill} 
                activeOpacity={1} 
                onPress={() => setSharePreview(null)}
              />
              <Card style={{
                width: '100%',
                maxWidth: 550,
                backgroundColor: '#FFFFFF',
                borderRadius: 24,
                padding: 24,
                maxHeight: WINDOW_HEIGHT * 0.85,
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: 0.15,
                shadowRadius: 16,
                elevation: 10,
                zIndex: 10
              }}>
                {/* Header */}
                <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15, paddingBottom: 10, borderBottomWidth: 1, borderBottomColor: '#F1F5F9' }}>
                  <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', alignItems: 'center', gap: 6 }}>
                    <Eye size={20} color="#4F46E5" />
                    <Text style={{ fontSize: 16, fontWeight: 'bold', color: '#1E293B' }}>
                      {language === 'ar' ? 'معاينة ومشاركة خطة العلاج 👁️' : 'Treatment Plan Preview & Share 👁️'}
                    </Text>
                  </View>
                  <TouchableOpacity onPress={() => setSharePreview(null)} style={{ padding: 4 }}>
                    <X size={20} color="#64748B" />
                  </TouchableOpacity>
                </View>

                {sharePreview && (() => {
                  const pc = sharePreview.patientCase;
                  const plan = pc.treatmentPlan || { title: '', expectedSessions: 1, details: '', materials: [] };
                  const totalPaid = pc.payments ? pc.payments.reduce((sum, p) => sum + p.amount, 0) : 0;
                  const remaining = pc.totalCost - totalPaid;
                  const currency = getCurrencySymbol(profile, localCurrency);
                  const materialsText = plan.materials && plan.materials.length > 0
                    ? plan.materials.map((m, idx) => `  ${idx + 1}. ${m}`).join('\n')
                    : (language === 'ar' ? '  - لا توجد مواد مضافة.' : '  - No materials listed.');

                  const shareMessage = language === 'ar' ? `
📋 *خطة العلاج الطبيّة* 📋

👤 *المريض:* ${sharePreview.patientName}
🦷 *الحالة:* ${pc.title}

✨ *عنوان الخطة:* ${plan.title || pc.title}
📅 *عدد الجلسات المتوقعة:* ${plan.expectedSessions || 1} جلسات

🛠️ *المواد المستخدمة في العلاج:*
${materialsText}

📝 *تفاصيل وملاحظات إضافية:*
${plan.details || '-'}

---
💰 *الملخص المالي الخاص بالحالة:*
• التكلفة الإجمالية: ${pc.totalCost.toLocaleString()} ${currency}
• المبلغ المدفوع: ${totalPaid.toLocaleString()} ${currency}
• المبلغ المتبقي: ${remaining.toLocaleString()} ${currency}

**🩺 مع تمنياتنا لكم بالشفاء العاجل**
                  `.trim() : `
📋 *Medical Treatment Plan* 📋

👤 *Patient Name:* ${sharePreview.patientName}
🦷 *Case Title:* ${pc.title}

✨ *Plan Title:* ${plan.title || pc.title}
📅 *Expected Sessions:* ${plan.expectedSessions || 1} sessions

🛠️ *Used Materials:*
${materialsText}

📝 *Details & Notes:*
${plan.details || '-'}

---
💰 *Financial Summary:*
• Total Cost: ${pc.totalCost.toLocaleString()} ${currency}
• Paid Amount: ${totalPaid.toLocaleString()} ${currency}
• Remaining Balance: ${remaining.toLocaleString()} ${currency}

**🩺 Wishing you a speedy recovery!**
                  `.trim();

                  return (
                    <View style={{ flexShrink: 1 }}>
                      <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: WINDOW_HEIGHT * 0.45 }} contentContainerStyle={{ paddingBottom: 10 }}>
                        <Text style={{ fontSize: 13, fontWeight: 'bold', color: '#475569', marginBottom: 12, textAlign }}>
                          {language === 'ar' ? '🔍 يرجى مراجعة تفاصيل خطة العلاج لتجنب أي أخطاء قبل الإرسال:' : '🔍 Please review the treatment plan details to prevent any errors before sharing:'}
                        </Text>

                        {/* Info Card Block */}
                        <View style={{ backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 16, padding: 16, gap: 10, marginBottom: 16 }}>
                          <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', justifyContent: 'space-between' }}>
                            <Text style={{ fontSize: 13, fontWeight: 'bold', color: '#64748B' }}>{language === 'ar' ? 'اسم المريض:' : 'Patient Name:'}</Text>
                            <Text style={{ fontSize: 13, fontWeight: 'bold', color: '#1E293B' }}>{sharePreview.patientName}</Text>
                          </View>
                          <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', justifyContent: 'space-between' }}>
                            <Text style={{ fontSize: 13, fontWeight: 'bold', color: '#64748B' }}>{language === 'ar' ? 'الحالة العلاجية:' : 'Treatment Case:'}</Text>
                            <Text style={{ fontSize: 13, fontWeight: 'bold', color: '#1E293B' }}>{pc.title}</Text>
                          </View>
                          <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', justifyContent: 'space-between' }}>
                            <Text style={{ fontSize: 13, fontWeight: 'bold', color: '#64748B' }}>{language === 'ar' ? 'مسمى الخطة:' : 'Plan Title:'}</Text>
                            <Text style={{ fontSize: 13, fontWeight: 'bold', color: '#4F46E5' }}>{plan.title || pc.title}</Text>
                          </View>
                          <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', justifyContent: 'space-between' }}>
                            <Text style={{ fontSize: 13, fontWeight: 'bold', color: '#64748B' }}>{language === 'ar' ? 'حالة الخطة:' : 'Plan Status:'}</Text>
                            <Text style={{ fontSize: 13, fontWeight: 'bold', color: '#10B981' }}>{language === 'ar' ? 'نشطة ومستمرة' : 'Active'}</Text>
                          </View>

                          {/* Financial summary */}
                          <View style={{ marginTop: 6, paddingTop: 10, borderTopWidth: 1, borderTopColor: '#E2E8F0', gap: 6 }}>
                            <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', justifyContent: 'space-between' }}>
                              <Text style={{ fontSize: 12, fontWeight: 'bold', color: '#64748B' }}>{language === 'ar' ? 'إجمالي التكلفة:' : 'Total Cost:'}</Text>
                              <Text style={{ fontSize: 12, fontWeight: 'bold', color: '#1E293B' }}>{pc.totalCost.toLocaleString()} {currency}</Text>
                            </View>
                            <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', justifyContent: 'space-between' }}>
                              <Text style={{ fontSize: 12, fontWeight: 'bold', color: '#10B981' }}>{language === 'ar' ? 'المدفوع حتى الآن:' : 'Total Paid:'}</Text>
                              <Text style={{ fontSize: 12, fontWeight: 'bold', color: '#10B981' }}>{totalPaid.toLocaleString()} {currency}</Text>
                            </View>
                            <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', justifyContent: 'space-between' }}>
                              <Text style={{ fontSize: 12, fontWeight: 'bold', color: '#EF4444' }}>{language === 'ar' ? 'المتبقي للمريض:' : 'Remaining:'}</Text>
                              <Text style={{ fontSize: 12, fontWeight: 'bold', color: '#EF4444' }}>{remaining.toLocaleString()} {currency}</Text>
                            </View>
                          </View>
                        </View>

                        {/* Text Message Preview */}
                        <View style={{ marginBottom: 16 }}>
                          <Text style={{ fontSize: 13, fontWeight: 'bold', color: '#475569', marginBottom: 6, textAlign }}>
                            {language === 'ar' ? '💬 معاينة الرسالة النصية التي سيتم إرسالها:' : '💬 Text message preview:'}
                          </Text>
                          <View style={{ backgroundColor: '#F0FDFA', borderWidth: 1, borderColor: '#CCFBF1', borderRadius: 12, padding: 12 }}>
                            <ScrollView style={{ maxHeight: 180 }}>
                              <Text style={{ fontSize: 12, color: '#0F766E', fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace', lineHeight: 18 }}>
                                {shareMessage}
                              </Text>
                            </ScrollView>
                          </View>
                        </View>
                      </ScrollView>

                      {/* Footer Actions */}
                      <View style={{ gap: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: '#F1F5F9', marginTop: 10 }}>
                        <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', gap: 10 }}>
                          <TouchableOpacity
                            onPress={async () => {
                              const name = sharePreview.patientName;
                              setSharePreview(null);
                              setTimeout(() => {
                                handleShareTreatmentPlan(name, pc);
                              }, 300);
                            }}
                            style={{
                              flex: 1,
                              flexDirection: isRTL ? 'row-reverse' : 'row',
                              alignItems: 'center',
                              justifyContent: 'center',
                              gap: 6,
                              backgroundColor: '#10B981',
                              paddingVertical: 12,
                              borderRadius: 12,
                              minHeight: 46
                            }}
                          >
                            <Share2 size={16} color="#FFFFFF" />
                            <Text style={{ fontSize: 13, fontWeight: 'bold', color: '#FFFFFF' }}>
                              {language === 'ar' ? 'مشاركة بنص 💬' : 'Share as Text 💬'}
                            </Text>
                          </TouchableOpacity>

                          <TouchableOpacity
                            onPress={async () => {
                              const name = sharePreview.patientName;
                              setSharePreview(null);
                              setTimeout(() => {
                                handleShareTreatmentPlanAsImage(name, pc);
                              }, 300);
                            }}
                            style={{
                              flex: 1,
                              flexDirection: isRTL ? 'row-reverse' : 'row',
                              alignItems: 'center',
                              justifyContent: 'center',
                              gap: 6,
                              backgroundColor: '#4F46E5',
                              paddingVertical: 12,
                              borderRadius: 12,
                              minHeight: 46
                            }}
                          >
                            <ImageIcon size={16} color="#FFFFFF" />
                            <Text style={{ fontSize: 13, fontWeight: 'bold', color: '#FFFFFF' }}>
                              {language === 'ar' ? 'مشاركة كصورة 🖼️' : 'Share as Image 🖼️'}
                            </Text>
                          </TouchableOpacity>
                        </View>

                        <TouchableOpacity
                          onPress={() => setSharePreview(null)}
                          style={{
                            alignItems: 'center',
                            justifyContent: 'center',
                            backgroundColor: '#F1F5F9',
                            paddingVertical: 10,
                            borderRadius: 12,
                            minHeight: 40
                          }}
                        >
                          <Text style={{ fontSize: 13, fontWeight: 'bold', color: '#64748B' }}>
                            {language === 'ar' ? 'إلغاء وتعديل ❌' : 'Cancel & Edit ❌'}
                          </Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  );
                })()}
              </Card>
            </View>
          </KeyboardAvoidingView>
        </Modal>
        {renderCaptureArea()}
      </View>
    );
  }

  // Main List View
  return (
    <View style={styles.container}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} backgroundColor={colors.background} />
      <SafeAreaView style={styles.appBar}>
        {selectedIds.length > 0 ? (
          <View style={[styles.header, { backgroundColor: colors.primaryLight, flexDirection: isRTL ? 'row' : 'row-reverse' }]}>
            <TouchableOpacity onPress={() => setSelectedIds([])} style={[styles.backButton, { marginLeft: isRTL ? 0 : 16, marginRight: isRTL ? 16 : 0, backgroundColor: colors.inputBackground, borderColor: colors.border }]}>
              <X size={20} color={colors.primary} />
            </TouchableOpacity>
            <View style={styles.flex1} />
            <TouchableOpacity onPress={bulkDelete} style={[styles.deleteAccountButton, { marginLeft: isRTL ? 0 : 16, marginRight: isRTL ? 16 : 0, backgroundColor: isDark ? '#450a0a' : '#FFF1F2' }]}>
              <Trash2 size={20} color={colors.error} />
            </TouchableOpacity>
            <View style={[styles.headerTitleContainer, { alignItems: isRTL ? 'flex-end' : 'flex-start' }]}>
              <Text style={[styles.headerTitle, { textAlign }]}>{selectedIds.length} {t('مختار' as any)}</Text>
            </View>
          </View>
        ) : (
          <View style={[styles.header, { flexDirection: isRTL ? 'row' : 'row-reverse' }]}>
            <TouchableOpacity 
              style={[styles.backButton, { marginLeft: isRTL ? 0 : 16, marginRight: isRTL ? 16 : 0 }]} 
              onPress={() => router.back()}
            >
              {isRTL ? <ChevronRight size={20} color={colors.primary} /> : <ArrowLeft size={20} color={colors.primary} />}
            </TouchableOpacity>
            <TouchableOpacity 
              onPress={handleImportPatientManual} 
              style={[styles.headerIconBtn, { backgroundColor: isDark ? '#064e3b' : '#F0FDF4' }]}
              disabled={isImporting}
            >
              {isImporting ? <ActivityIndicator size="small" color={colors.success} /> : <UploadCloud size={20} color={colors.success} />}
            </TouchableOpacity>
            <View style={[styles.headerTitleContainer, { alignItems: isRTL ? 'flex-end' : 'flex-start' }]}>
              <Text style={[styles.headerTitle, { textAlign }]}>{t('patientRecordsTitle')}</Text>
              <Text style={[styles.headerSubtitle, { textAlign }]}>{t('patientRecordsArchive')}</Text>
            </View>
          </View>
        )}
      </SafeAreaView>

      <FlatList
        key={isWide ? 'grid-view' : 'list-view'}
        numColumns={isWide ? 2 : 1}
        columnWrapperStyle={isWide ? { flexDirection: isRTL ? 'row-reverse' : 'row', paddingHorizontal: 14 } : undefined}
        data={visibleAccounts}
        renderItem={({ item: acc }) => (
          <View style={{ flex: isWide ? 0.5 : 1, paddingHorizontal: isWide ? 10 : 24, marginVertical: 6 }}>
            <PatientCardItem
              key={acc.id}
              acc={acc}
              isSelected={selectedIds.includes(acc.id)}
              selectedIdsLength={selectedIds.length}
              onLongPress={toggleSelection}
              onPress={setSelectedAccount}
              getCurrencySymbol={getCurrencySymbol}
              profile={profile}
              localCurrency={localCurrency}
              language={language}
              assistants={assistants}
              t={t}
              flexRow={flexRow}
              flexStart={flexStart}
              flexEnd={flexEnd}
              textAlign={textAlign}
              textAlignRev={textAlignRev}
              isRTL={isRTL}
              styles={styles}
            />
          </View>
        )}
        keyExtractor={item => item.id}
        contentContainerStyle={styles.scrollContent}
        ItemSeparatorComponent={() => isWide ? null : <View style={{ height: 12 }} />}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <>
            <View style={[styles.summaryWrapper, { marginBottom: 12 }]}>
              <Card style={styles.summaryCard}>
                <View style={styles.summaryRow}>
                   <View style={styles.summaryItem}>
                      <Text style={styles.summaryLabel}>{t('إجمالي المستحقات')}</Text>
                      <Text style={styles.summaryValue}>{stats.totalOwed.toLocaleString()} {getCurrencySymbol(profile, localCurrency)}</Text>
                   </View>
                   <View style={styles.summaryDivider} />
                   <View style={styles.summaryItem}>
                      <Text style={styles.summaryLabel}>{t('المرضى')}</Text>
                      <Text style={styles.summaryValue}>{stats.patientCount}</Text>
                   </View>
                </View>
              </Card>
            </View>

            <View style={[styles.searchHeader, { marginBottom: 16 }]}>
               <Input placeholder={t("بحث عن مريض...")} icon={Search} value={searchVal} onChangeText={setSearchVal} />
               
               <View style={{ marginTop: 8 }}>
                 <Text style={{ fontSize: 11, fontWeight: 'bold', color: '#64748B', textAlign, marginBottom: 4 }}>
                   {language === 'ar' ? 'فلترة حسب الطبيب المعالج:' : 'Filter by Treating Doctor:'}
                 </Text>
                 <ScrollView 
                   horizontal 
                   showsHorizontalScrollIndicator={false} 
                   contentContainerStyle={{ 
                     flexDirection: isRTL ? 'row-reverse' : 'row', 
                     gap: 8, 
                     paddingVertical: 4 
                   }}
                 >
                   <TouchableOpacity
                     onPress={() => setSelectedDoctorFilter('all')}
                     style={{
                       paddingHorizontal: 12,
                       paddingVertical: 6,
                       borderRadius: 16,
                       backgroundColor: selectedDoctorFilter === 'all' ? '#4F46E5' : '#F1F5F9',
                       borderWidth: 1,
                       borderColor: selectedDoctorFilter === 'all' ? '#4F46E5' : '#E2E8F0',
                     }}
                   >
                     <Text style={{ 
                       fontSize: 12, 
                       fontWeight: 'bold', 
                       color: selectedDoctorFilter === 'all' ? '#FFFFFF' : '#475569' 
                     }}>
                       {language === 'ar' ? 'الكل 👥' : 'All 👥'}
                     </Text>
                   </TouchableOpacity>

                   <TouchableOpacity
                     onPress={() => setSelectedDoctorFilter('main')}
                     style={{
                       paddingHorizontal: 12,
                       paddingVertical: 6,
                       borderRadius: 16,
                       backgroundColor: selectedDoctorFilter === 'main' ? '#4F46E5' : '#F1F5F9',
                       borderWidth: 1,
                       borderColor: selectedDoctorFilter === 'main' ? '#4F46E5' : '#E2E8F0',
                     }}
                   >
                     <Text style={{ 
                       fontSize: 12, 
                       fontWeight: 'bold', 
                       color: selectedDoctorFilter === 'main' ? '#FFFFFF' : '#475569' 
                     }}>
                       {language === 'ar' ? 'الأساسي 🩺' : 'Main 🩺'}
                     </Text>
                   </TouchableOpacity>

                   {assistants.map((assistant) => {
                     const isSelected = selectedDoctorFilter === assistant.id;
                     return (
                       <TouchableOpacity
                         key={assistant.id}
                         onPress={() => setSelectedDoctorFilter(assistant.id)}
                         style={{
                           paddingHorizontal: 12,
                           paddingVertical: 6,
                           borderRadius: 16,
                           backgroundColor: isSelected ? '#4F46E5' : '#F1F5F9',
                           borderWidth: 1,
                           borderColor: isSelected ? '#4F46E5' : '#E2E8F0',
                         }}
                       >
                         <Text style={{ 
                           fontSize: 12, 
                           fontWeight: 'bold', 
                           color: isSelected ? '#FFFFFF' : '#475569' 
                         }}>
                           {assistant.name} 👨‍⚕️
                         </Text>
                       </TouchableOpacity>
                     );
                   })}
                 </ScrollView>
               </View>
            </View>
            <View style={{ height: 8 }} />
          </>
        }
        ListEmptyComponent={
          !isQueryLoading ? (
            <View style={[styles.emptyState, { paddingHorizontal: 24 }]}>
               <Calculator size={48} color="#E2E8F0" />
               <Text style={styles.emptyText}>{t('لا توجد حسابات مسجلة')}</Text>
               <Button title={t("إضافة حساب جديد")} onPress={() => setShowAddCase(true)} style={{marginTop: 20}} />
            </View>
          ) : null
        }
        ListFooterComponent={
          <View style={{ paddingHorizontal: 24, paddingBottom: 40 }}>
            {isQueryLoading && (
              <View style={{ paddingVertical: 16, alignItems: 'center' }}>
                <ActivityIndicator size="small" color="#4F46E5" />
              </View>
            )}

            {!isQueryLoading && paginatedPatients.length < totalPatientsCount && (
              <TouchableOpacity 
                activeOpacity={0.8}
                style={{ 
                  paddingVertical: 14, 
                  paddingHorizontal: 20,
                  alignItems: 'center', 
                  justifyContent: 'center', 
                  backgroundColor: '#EEF2FF', 
                  borderRadius: 12, 
                  borderWidth: 1, 
                  borderColor: '#C7D2FE', 
                  marginTop: 12, 
                  flexDirection: isRTL ? 'row-reverse' : 'row',
                  gap: 8
                }}
                onPress={handleLoadMore}
              >
                <ActivityIndicator size="small" color="#4F46E5" />
                <Text style={{ fontSize: 13, fontWeight: 'bold', color: '#4F46E5' }}>
                  {language === 'ar' 
                    ? `تحميل المزيد (متبقي ${totalPatientsCount - paginatedPatients.length} مريض)` 
                    : `Load More (${totalPatientsCount - paginatedPatients.length} patients remaining)`}
                </Text>
              </TouchableOpacity>
            )}
          </View>
        }
        onEndReached={handleLoadMore}
        onEndReachedThreshold={0.4}
      />

      {/* FAB for new patient/account */}
      <TouchableOpacity style={[styles.fab, { right: 24, left: undefined }]} onPress={openAddCaseModal}>
        <Plus size={32} color="white" />
      </TouchableOpacity>

      {/* Modal for New Account/Case in Main View */}
      <Modal 
        visible={showAddCase && !selectedAccount} 
        animationType="slide" 
        transparent
        onRequestClose={() => setShowAddCase(false)}
      >
        <TouchableOpacity 
          style={styles.modalOverlay} 
          activeOpacity={1} 
          onPress={() => setShowAddCase(false)}
        >
          <View style={styles.modalContentGlue}>
            <TouchableOpacity activeOpacity={1}>
              <Card style={styles.bottomSheetCard}>
                <View style={styles.modalHeader}>
                  <Text style={styles.modalTitle}>{t('فتح ملف حساب جديد')}</Text>
                  <TouchableOpacity onPress={() => setShowAddCase(false)}>
                    <X size={20} color="#64748B" />
                  </TouchableOpacity>
                </View>

                {/* Group 1: Personal Data / البيانات الشخصية */}
                <View style={{ backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 16, padding: 14, marginBottom: 14 }}>
                  <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', alignItems: 'center', gap: 6, marginBottom: 12 }}>
                    <User size={18} color="#4F46E5" />
                    <Text style={{ fontSize: 13, fontWeight: 'bold', color: '#1E293B' }}>
                      {language === 'ar' ? 'البيانات الشخصية للمريض' : 'Patient Personal Info'}
                    </Text>
                  </View>
                  <Input label={t('اسم المريض')} placeholder={t('الاسم الكامل')} value={caseForm.patientName} onChangeText={t => setCaseForm({...caseForm, patientName: t})} />
                  
                  {/* Patient Phone Field with Country Code Picker */}
                  <View style={{ marginTop: 10 }}>
                    <Text style={{ fontSize: 11, fontWeight: 'bold', color: colors.textSecondary, marginBottom: 6, textAlign: isRTL ? 'right' : 'left' }}>
                      {language === 'ar' ? 'رقم الهاتف (الواتساب)' : 'Phone Number (WhatsApp)'}
                    </Text>
                    <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center', position: 'relative', zIndex: 100 }}>
                      
                      {/* Country code container with inline text input & absolute suggestions dropdown */}
                      <View style={{ position: 'relative', width: 110, zIndex: 110 }}>
                        <View style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          gap: 6,
                          borderWidth: 1,
                          borderColor: colors.border,
                          borderRadius: 12,
                          paddingHorizontal: 8,
                          height: 48,
                          backgroundColor: colors.inputBackground,
                        }}>
                          {/* Flag Emoji */}
                          <Text style={{ fontSize: 18 }}>{selectedCountry.flag}</Text>
                          
                          {/* Editable Code Input */}
                          <TextInput
                            style={{
                              flex: 1,
                              fontSize: 14,
                              fontWeight: 'bold',
                              color: colors.text,
                              padding: 0,
                              textAlign: 'left'
                            }}
                            value={countryCodeInput}
                            onChangeText={(text) => {
                              // Force text to start with + if not empty
                              let val = text;
                              if (val && !val.startsWith('+')) {
                                val = '+' + val;
                              }
                              // Strip any characters that aren't + or digits
                              val = val.replace(/[^\+0-9]/g, '');
                              setCountryCodeInput(val);
                              setShowSuggestions(true);

                              // Auto-detect country based on exact code match
                              const typedDigits = val.replace(/[^0-9]/g, '');
                              const exactMatch = COUNTRIES.find(c => c.code.replace('+', '') === typedDigits);
                              if (exactMatch) {
                                setSelectedCountry(exactMatch);
                              }
                            }}
                            onFocus={() => setShowSuggestions(true)}
                            keyboardType="phone-pad"
                          />
                        </View>

                        {/* Invisible overlay to dismiss suggestions list when tapping outside */}
                        {showSuggestions && (
                          <TouchableOpacity
                            style={{
                              position: 'absolute',
                              top: -1000,
                              bottom: -1000,
                              left: -1000,
                              right: -1000,
                              zIndex: 998,
                            }}
                            activeOpacity={1}
                            onPress={() => setShowSuggestions(false)}
                          />
                        )}

                        {/* Suggestions Dropdown */}
                        {showSuggestions && (
                          <View style={{
                            position: 'absolute',
                            top: 52, // right under the 48px height input
                            left: 0,
                            width: 250, // a bit wider so country names are readable
                            backgroundColor: colors.surface,
                            borderRadius: 12,
                            borderWidth: 1,
                            borderColor: colors.border,
                            shadowColor: '#000',
                            shadowOffset: { width: 0, height: 4 },
                            shadowOpacity: 0.1,
                            shadowRadius: 12,
                            elevation: 5,
                            maxHeight: 200,
                            zIndex: 999,
                            overflow: 'hidden'
                          }}>
                            <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={true}>
                              {(() => {
                                const typedDigits = countryCodeInput.replace(/[^0-9]/g, '');
                                const filtered = typedDigits 
                                  ? COUNTRIES.filter(c => c.code.replace('+', '').startsWith(typedDigits))
                                  : COUNTRIES;
                                
                                if (filtered.length === 0) {
                                  return (
                                    <View style={{ padding: 12, alignItems: 'center' }}>
                                      <Text style={{ fontSize: 12, color: colors.textSecondary }}>
                                        {language === 'ar' ? 'لا توجد دول مطابقة' : 'No matching countries'}
                                      </Text>
                                    </View>
                                  );
                                }

                                return filtered.map(c => (
                                  <TouchableOpacity
                                    key={`${c.code}-${c.nameEn}`}
                                    onPress={() => {
                                      setSelectedCountry(c);
                                      setCountryCodeInput(c.code);
                                      setShowSuggestions(false);
                                    }}
                                    style={{
                                      flexDirection: isRTL ? 'row-reverse' : 'row',
                                      alignItems: 'center',
                                      justifyContent: 'space-between',
                                      paddingVertical: 10,
                                      paddingHorizontal: 12,
                                      borderBottomWidth: 1,
                                      borderBottomColor: colors.border
                                    }}
                                  >
                                    <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', alignItems: 'center', gap: 8 }}>
                                      <Text style={{ fontSize: 18 }}>{c.flag}</Text>
                                      <Text style={{ fontSize: 12, color: colors.text, fontWeight: '500' }}>
                                        {language === 'ar' ? c.nameAr : c.nameEn}
                                      </Text>
                                    </View>
                                    <Text style={{ fontSize: 12, fontWeight: 'bold', color: colors.primary }}>{c.code}</Text>
                                  </TouchableOpacity>
                                ));
                              })()}
                            </ScrollView>
                          </View>
                        )}
                      </View>

                      {/* Phone Text Input */}
                      <TextInput
                        style={{
                          flex: 1,
                          borderWidth: 1,
                          borderColor: colors.border,
                          borderRadius: 12,
                          paddingHorizontal: 12,
                          height: 48,
                          backgroundColor: colors.inputBackground,
                          fontSize: 14,
                          color: colors.text,
                          fontWeight: 'bold',
                          textAlign: 'left'
                        }}
                        placeholder="999123456"
                        placeholderTextColor={colors.textSecondary}
                        keyboardType="phone-pad"
                        value={caseForm.patientPhone}
                        onChangeText={t => {
                          const cleaned = t.replace(/[^0-9]/g, '');
                          setCaseForm({...caseForm, patientPhone: cleaned});
                        }}
                      />
                    </View>
                  </View>
                </View>

                {/* Group 2: Treatment & Financials / تفاصيل الحالة والمعالجة */}
                <View style={{ backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 16, padding: 14, marginBottom: 14 }}>
                  <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', alignItems: 'center', gap: 6, marginBottom: 12 }}>
                    <Activity size={18} color="#0F766E" />
                    <Text style={{ fontSize: 13, fontWeight: 'bold', color: '#1E293B' }}>
                      {language === 'ar' ? 'تفاصيل الحالة الطبية والمالية' : 'Case & Financial Details'}
                    </Text>
                  </View>
                  <Input label={t('عنوان الحالة')} placeholder="..." value={caseForm.title} onChangeText={t => setCaseForm({...caseForm, title: t})} />

                  {templates.length > 0 && (
                    <View style={[styles.templateSection, { marginTop: 10, marginBottom: 10 }]}>
                      <Text style={[styles.inputLabelSimple, { textAlign, fontSize: 11, color: '#64748B', fontWeight: 'bold', marginBottom: 6 }]}>{t('اختر من القوالب:')}</Text>
                      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={[styles.templatePicker, { flexDirection: flexRow }]} showsVerticalScrollIndicator={false}>
                          {templates.map(tmp => (
                            <TouchableOpacity 
                              key={tmp.id} 
                              style={[styles.templateBtn, selectedTemplateId === tmp.id && styles.activeTemplateBtn, { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 10 }]}
                              onPress={() => {
                                setSelectedTemplateId(tmp.id);
                                setCaseForm({ 
                                  ...caseForm, 
                                  title: tmp.name,
                                  cost: tmp.basePrice ? tmp.basePrice.toString() : caseForm.cost,
                                  expectedSessions: tmp.expectedSessions ? tmp.expectedSessions.toString() : '1'
                                });
                              }}
                            >
                                <Text style={[styles.templateBtnText, selectedTemplateId === tmp.id && styles.activeTemplateBtnText, { fontSize: 11 }]}>{tmp.name}</Text>
                            </TouchableOpacity>
                          ))}
                      </ScrollView>
                    </View>
                  )}

                  <Input label={t('التكلفة الإجمالية')} keyboardType="numeric" value={caseForm.cost} onChangeText={t => setCaseForm({...caseForm, cost: t})} />
                </View>

                <Button title={t('تأكيد وفتح الملف')} onPress={handleCreateCase} style={{marginTop: 8}} />
              </Card>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>





      {/* Capture Area for Native */}
      {renderCaptureArea()}

      {/* Quick Date Picker Modal for Quick Status Progression */}
      {showQuickDatePicker && (
        <Modal visible={showQuickDatePicker} animationType="fade" transparent statusBarTranslucent>
          <TouchableOpacity 
            style={{
              flex: 1,
              backgroundColor: 'rgba(15, 23, 42, 0.6)',
              justifyContent: 'center',
              alignItems: 'center',
              padding: 20
            }}
            activeOpacity={1} 
            onPress={() => setShowQuickDatePicker(false)}
          >
            <TouchableOpacity activeOpacity={1} style={{ width: '90%', maxWidth: 400 }}>
              <Card style={{ borderRadius: 24, padding: 24, backgroundColor: colors.surface }}>
                <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15 }}>
                  <Text style={{ fontSize: 16, fontWeight: 'bold', color: colors.text }}>
                    {language === 'ar' ? 'تاريخ الاستلام المتوقع 📅' : 'Expected Delivery Date 📅'}
                  </Text>
                  <TouchableOpacity onPress={() => setShowQuickDatePicker(false)}>
                    <X size={20} color={colors.textSecondary} />
                  </TouchableOpacity>
                </View>
                
                <View style={{ height: 200, justifyContent: 'center', marginBottom: 20 }}>
                  <DateTimePicker 
                    value={quickProgressDate} 
                    mode="date" 
                    display="spinner" 
                    onChange={(e: any, d?: Date) => {
                      if (d) setQuickProgressDate(d);
                    }} 
                    textColor={colors.text}
                  />
                </View>

                <Button 
                  title={language === 'ar' ? 'تأكيد وترفيع الحالة 📞' : 'Confirm & Advance Status 📞'} 
                  onPress={() => {
                    setShowQuickDatePicker(false);
                    if (quickProgressingLabCase) {
                      const dateStr = quickProgressDate.toISOString().split('T')[0];
                      handleQuickProgressLabStatus(
                        quickProgressingLabCase.accountId,
                        quickProgressingLabCase.caseId,
                        quickProgressingLabCase.labCase,
                        dateStr
                      );
                    }
                  }} 
                />
              </Card>
            </TouchableOpacity>
          </TouchableOpacity>
        </Modal>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  flex1: { flex: 1 },
  flex2: { flex: 2 },
  flexRowCenter: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  flexRowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  modalFooter: { flexDirection: 'row', gap: 12, marginTop: 12 },
  loadingContainer: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  loadingText: { marginTop: 16, color: '#94A3B8', fontWeight: '700' },
  appBar: { 
    backgroundColor: '#FFFFFF', 
    borderBottomWidth: 1.5, 
    borderBottomColor: '#F1F5F9',
    elevation: 2,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.02,
    shadowRadius: 8,
  },
  header: { 
    paddingHorizontal: 16, 
    paddingTop: Platform.OS === 'ios' ? 8 : 14, 
    paddingBottom: 10, 
    alignItems: 'center', 
    justifyContent: 'space-between',
    height: 60,
  },
  headerTitleContainer: {
    justifyContent: 'center',
  },
  headerTitle: { 
    fontSize: 18, 
    fontWeight: '800', 
    color: '#0F172A',
    letterSpacing: -0.3,
  },
  headerSubtitleRow: { alignItems: 'center', gap: 4 },
  headerSubtitle: { 
    fontSize: 10, 
    fontWeight: '600', 
    color: '#64748B', 
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginTop: 2,
  },
  backButton: { 
    width: 40, 
    height: 40, 
    alignItems: 'center', 
    justifyContent: 'center', 
    backgroundColor: '#F1F5F9', 
    borderRadius: 12, 
    marginLeft: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  scrollContent: { paddingBottom: 120 },
  summaryWrapper: { paddingHorizontal: 24, paddingVertical: 12 },
  summaryCard: { backgroundColor: '#4F46E5', paddingVertical: 20, borderRadius: 24 },
  summaryRow: { flexDirection: 'row', alignItems: 'center' },
  summaryItem: { flex: 1, alignItems: 'center' },
  summaryDivider: { width: 1, height: 32, backgroundColor: 'rgba(255,255,255,0.2)' },
  summaryLabel: { color: 'rgba(255,255,255,0.7)', fontSize: 9, fontWeight: '700', textTransform: 'uppercase', marginBottom: 4 },
  summaryValue: { color: 'white', fontSize: 16, fontWeight: '900' },
  searchHeader: { backgroundColor: '#F8FAFC', paddingHorizontal: 24, paddingVertical: 8 },
  listContainer: { paddingHorizontal: 24, paddingTop: 8, gap: 12 },
  patientCard: { padding: 16 },
  selectedPatientCard: { borderColor: '#4F46E5', borderWidth: 2, backgroundColor: '#F5F7FF' },
  patientRow: { alignItems: 'center' },
  patientIcon: { width: 48, height: 48, backgroundColor: '#EEF2FF', borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  patientMainInfo: { flex: 1, paddingHorizontal: 16 },
  patientName: { fontSize: 16, fontWeight: '900', color: '#0F172A' },
  caseBadge: { fontSize: 10, color: '#4F46E5', backgroundColor: '#EEF2FF', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6, marginTop: 4, fontWeight: '700' },
  debtInfo: {},
  debtLabel: { fontSize: 8, color: '#94A3B8', textTransform: 'uppercase', fontWeight: '700' },
  debtValue: { fontSize: 14, fontWeight: '900' },
  emptyState: { alignItems: 'center', justifyContent: 'center', paddingVertical: 60, paddingHorizontal: 40 },
  emptyText: { marginTop: 16, color: '#94A3B8', fontWeight: '700', textAlign: 'center' },
  fab: { position: 'absolute', bottom: 24, right: 24, width: 60, height: 60, borderRadius: 20, backgroundColor: '#4F46E5', alignItems: 'center', justifyContent: 'center', shadowColor: '#4F46E5', shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.3, shadowRadius: 12, elevation: 10, borderWidth: 3, borderColor: 'white' },
  fabSmall: { position: 'absolute', bottom: 24, right: 24, width: 56, height: 56, borderRadius: 18, backgroundColor: '#4F46E5', alignItems: 'center', justifyContent: 'center', elevation: 5, borderWidth: 3, borderColor: 'white' },
  detailsContent: { padding: 24, gap: 20, paddingBottom: 100 },
  caseCard: { padding: 20 },
  caseHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 20 },
  statusIndicator: { width: 6, height: 32, borderRadius: 3 },
  caseTitleRow: { flex: 1, paddingHorizontal: 16, alignItems: 'flex-start' },
  caseTitle: { fontSize: 18, fontWeight: '900', color: '#0F172A' },
  caseDate: { fontSize: 10, color: '#94A3B8', marginTop: 2 },
  totalValueContainer: { alignItems: 'flex-end' },
  totalLabel: { fontSize: 8, color: '#94A3B8', fontWeight: '700', textTransform: 'uppercase' },
  totalValue: { fontSize: 16, fontWeight: '900', color: '#1E293B' },
  caseStats: { flexDirection: 'row', backgroundColor: '#F8FAFC', borderRadius: 16, padding: 16, marginBottom: 20 },
  caseStatItem: { flex: 1, alignItems: 'center' },
  statDivider: { width: 1, height: 24, backgroundColor: '#E2E8F0' },
  statLabel: { fontSize: 9, color: '#94A3B8', fontWeight: '700', marginBottom: 4 },
  statValue: { fontSize: 13, fontWeight: '900' },
  paymentsList: { borderTopWidth: 1, borderTopColor: '#F1F5F9', paddingTop: 16, gap: 12 },
  paymentsTitle: { fontSize: 12, fontWeight: '900', color: '#64748B', marginBottom: 4 },
  noPayments: { fontSize: 10, color: '#CBD5E1', fontStyle: 'italic' },
  paymentItem: { backgroundColor: 'white', padding: 10, borderRadius: 10, borderLeftWidth: 3, borderLeftColor: '#10B981', gap: 4 },
  paymentInfo: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  paymentAmount: { fontSize: 12, fontWeight: '900', color: '#1E293B' },
  paymentDate: { fontSize: 9, color: '#94A3B8' },
  paymentNote: { fontSize: 10, color: '#64748B' },
  caseActions: { flexDirection: 'row', marginTop: 20, gap: 16 },
  addPaymentBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: '#EEF2FF', paddingVertical: 10, borderRadius: 12 },
  addPaymentText: { fontSize: 11, fontWeight: '900', color: '#4338CA' },
  closeCaseBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: '#ECFDF5', paddingVertical: 10, borderRadius: 12 },
  closeCaseText: { fontSize: 11, fontWeight: '900', color: '#059669' },
  headerIconBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 12, marginLeft: 8 },
  deleteAccountButton: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFF1F2', borderRadius: 12, marginRight: 'auto' },
  paymentAmountCol: { alignItems: 'flex-start' },
  editPaymentIcon: { padding: 4, backgroundColor: '#F8FAFC', borderRadius: 6 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.4)', justifyContent: 'flex-end' },
  modalContentGlue: { flex: 1, justifyContent: 'flex-end' },
  modalCard: { padding: 24 },
  bottomSheetCard: { width: '100%', padding: 24, borderTopLeftRadius: 32, borderTopRightRadius: 32, paddingBottom: Platform.OS === 'ios' ? 40 : 24, shadowColor: '#000', shadowOffset: { width: 0, height: -4 }, shadowOpacity: 0.1, shadowRadius: 12, elevation: 10 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  modalTitle: { fontSize: 18, fontWeight: '900', color: '#0F172A' },
  offlineBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4, backgroundColor: '#F1F5F9', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  offlineDot: { width: 4, height: 4, borderRadius: 2, backgroundColor: '#64748B' },
  offlineText: { fontSize: 8, fontWeight: '700', color: '#64748B' },
  tabBorderContainer: { borderTopWidth: 1, borderTopColor: '#F1F5F9' },
  tabContainer: { flexDirection: 'row', paddingHorizontal: 24, paddingTop: 16, paddingBottom: 16, gap: 12 },
  tabItem: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 10, paddingHorizontal: 16, borderRadius: 12, backgroundColor: '#F8FAFC' },
  activeTabItem: { backgroundColor: '#EEF2FF', borderWidth: 1, borderColor: '#C7D2FE' },
  tabLabel: { fontSize: 11, fontWeight: '700', color: '#64748B' },
  activeTabLabel: { color: '#4F46E5', fontWeight: '900' },
  historyCard: { padding: 20 },
  cardHeaderSmall: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 },
  cardTitleSmall: { fontSize: 14, fontWeight: '900', color: '#1E293B' },
  medicalInput: { height: 450, textAlignVertical: 'top', padding: 16, backgroundColor: '#F8FAFC' },
  medicalActions: { flexDirection: 'row', gap: 12, marginTop: 16 },
  cancelMedicalBtn: { flex: 0.5 },
  editHistoryButton: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 6, backgroundColor: '#EEF2FF', borderRadius: 8 },
  editHistoryText: { fontSize: 12, fontWeight: '900', color: '#4F46E5' },
  medicalViewContainer: { padding: 24, backgroundColor: 'white', borderRadius: 16, borderWidth: 1, borderColor: '#F1F5F9', minHeight: 350 },
  medicalViewText: { fontSize: 16, color: '#1E293B', lineHeight: 26 },
  radiologyContainer: { gap: 20 },
  uploadCard: { padding: 32, backgroundColor: 'white', borderRadius: 24, borderStyle: 'dashed', borderWidth: 2, borderColor: '#CBD5E1', alignItems: 'center', justifyContent: 'center' },
  uploadIconContainer: { width: 64, height: 64, borderRadius: 32, backgroundColor: '#EEF2FF', alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  uploadTitle: { fontSize: 16, fontWeight: '900', color: '#1E293B' },
  uploadSubtitle: { fontSize: 12, color: '#94A3B8', marginTop: 4 },
  imageGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  imageCard: { width: '48%', backgroundColor: 'white', borderRadius: 16, overflow: 'hidden', borderWidth: 1, borderColor: '#F1F5F9' },
  imagePreview: { width: '100%', height: 150 },
  imageFooter: { padding: 10, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#F8FAFC' },
  imageInfo: { flex: 1 },
  imageDate: { fontSize: 10, color: '#64748B', fontWeight: '700' },
  imageNotePreview: { fontSize: 9, color: '#94A3B8', marginTop: 2 },
  deleteImageIcon: { padding: 6, backgroundColor: '#FFF1F2', borderRadius: 8 },
  emptyGridState: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 60, minHeight: 200 },
  emptyGridText: { color: '#94A3B8', fontSize: 13, fontWeight: '700', marginTop: 12 },
  pendingImagePreview: { width: '100%', height: 200, borderRadius: 16, marginBottom: 20 },
  fullscreenOverlay: { flex: 1, backgroundColor: 'black' },
  fullscreenHeader: { position: 'absolute', top: 0, left: 0, right: 0, zIndex: 10, padding: 24, paddingTop: Platform.OS === 'ios' ? 50 : 30, backgroundColor: 'rgba(0,0,0,0.5)' },
  saveBtnCircle: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  fullscreenDate: { color: '#94A3B8', fontSize: 12, fontWeight: '700' },
  fullscreenNote: { color: 'white', fontSize: 13, fontWeight: '900', marginTop: 4 },
  fullscreenClose: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 12 },
  fullscreenContent: { flexGrow: 1, justifyContent: 'center', alignItems: 'center' },
  templateSection: { marginVertical: 12 },
  inputLabelSimple: { fontSize: 13, fontWeight: '800', color: '#64748B', marginBottom: 8 },
  templatePicker: { gap: 10, marginBottom: 8 },
  templateBtn: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 12, backgroundColor: '#F1F5F9', borderWidth: 1, borderColor: '#E2E8F0', marginLeft: 8 },
  activeTemplateBtn: { backgroundColor: '#EEF2FF', borderColor: '#4F46E5' },
  templateBtnText: { fontSize: 12, fontWeight: '700', color: '#64748B' },
  activeTemplateBtnText: { color: '#4F46E5', fontWeight: '900' },
});
