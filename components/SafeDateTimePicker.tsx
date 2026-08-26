import React, { useState, useRef, useEffect } from 'react';
import { View, Text, TouchableOpacity, Modal, StyleSheet, ScrollView, Platform } from 'react-native';
import { ChevronLeft, ChevronRight, X, Clock, Calendar } from 'lucide-react-native';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

// Simple, beautiful, custom translations for months and days of week
const LOCALIZATION = {
  ar: {
    months: [
      'كانون الثاني', 'شباط', 'آذار', 'نيسان', 'أيار', 'حزيران',
      'تموز', 'آب', 'أيلول', 'تشرين الأول', 'تشرين الثاني', 'كانون الأول'
    ],
    weekDays: ['أح', 'ثن', 'ثل', 'أر', 'خم', 'جم', 'سب'],
    confirm: 'تأكيد',
    cancel: 'إلغاء',
    hour: 'ساعة',
    minute: 'دقيقة',
    day: 'اليوم',
    month: 'الشهر',
    year: 'السنة',
    selectDate: 'اختر التاريخ',
    selectTime: 'اختر الوقت',
  },
  tr: {
    months: [
      'Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran',
      'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'
    ],
    weekDays: ['Pz', 'Pt', 'Sa', 'Ça', 'Pe', 'Cu', 'Ct'],
    confirm: 'Onayla',
    cancel: 'İptal',
    hour: 'Saat',
    minute: 'Dakika',
    day: 'Gün',
    month: 'Ay',
    year: 'Yıl',
    selectDate: 'Tarih Seç',
    selectTime: 'Saat Seç',
  },
  en: {
    months: [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'
    ],
    weekDays: ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'],
    confirm: 'Confirm',
    cancel: 'Cancel',
    hour: 'Hour',
    minute: 'Minute',
    day: 'Day',
    month: 'Month',
    year: 'Year',
    selectDate: 'Select Date',
    selectTime: 'Select Time',
  }
};

interface SafeDateTimePickerProps {
  value: Date;
  mode: 'date' | 'time';
  onChange: (event: any, date?: Date) => void;
  textColor?: string;
  display?: string;
  title?: string;
}

export default function SafeDateTimePicker({
  value,
  mode,
  onChange,
  title,
}: SafeDateTimePickerProps) {
  const { language } = useAuth();
  const { colors, isDark } = useTheme();

  // Dynamically apply theme colors to styles
  if ((styles as any).modalContainer) (styles as any).modalContainer = { ...(styles as any).modalContainer, backgroundColor: colors.surface };
  if ((styles as any).modalHeader) (styles as any).modalHeader = { ...(styles as any).modalHeader, borderBottomColor: colors.border };
  if ((styles as any).modalTitle) (styles as any).modalTitle = { ...(styles as any).modalTitle, color: colors.text };
  if ((styles as any).cancelButton) (styles as any).cancelButton = { ...(styles as any).cancelButton, borderColor: colors.border };
  if ((styles as any).cancelButtonText) (styles as any).cancelButtonText = { ...(styles as any).cancelButtonText, color: colors.textSecondary };
  if ((styles as any).confirmButton) (styles as any).confirmButton = { ...(styles as any).confirmButton, backgroundColor: colors.primary };
  if ((styles as any).pickerLabel) (styles as any).pickerLabel = { ...(styles as any).pickerLabel, color: colors.textSecondary };
  if ((styles as any).scrollerBorder) (styles as any).scrollerBorder = { ...(styles as any).scrollerBorder, borderColor: colors.border, backgroundColor: colors.inputBackground };
  if ((styles as any).scrollerIndicator) (styles as any).scrollerIndicator = { ...(styles as any).scrollerIndicator, backgroundColor: isDark ? 'rgba(99, 102, 241, 0.15)' : 'rgba(79, 70, 229, 0.08)', borderColor: colors.primary };
  if ((styles as any).scrollerText) (styles as any).scrollerText = { ...(styles as any).scrollerText, color: colors.textSecondary };
  if ((styles as any).scrollerTextSelected) (styles as any).scrollerTextSelected = { ...(styles as any).scrollerTextSelected, color: colors.primary };
  if ((styles as any).separator) (styles as any).separator = { ...(styles as any).separator, color: colors.textSecondary };

  const lang = (language === 'ar' || language === 'tr' || language === 'en') ? language : 'en';
  const t = LOCALIZATION[lang];
  const isRTL = lang === 'ar';

  const [currentDate] = useState(new Date(value || Date.now()));
  
  // Date Picker States
  const [selectedYear, setSelectedYear] = useState(currentDate.getFullYear());
  const [selectedMonth, setSelectedMonth] = useState(currentDate.getMonth()); // 0-based
  const [selectedDay, setSelectedDay] = useState(currentDate.getDate());

  // Time Picker States (AM/PM & 12-hour format)
  const initialHour24 = currentDate.getHours();
  const initialHour12 = initialHour24 % 12 === 0 ? 12 : initialHour24 % 12;
  const initialAmPm = initialHour24 >= 12 ? 'PM' : 'AM';
  const initialMinute = currentDate.getMinutes();

  const [selectedHour, setSelectedHour] = useState(initialHour12);
  const [selectedMinute, setSelectedMinute] = useState(initialMinute);
  const [selectedAmPm, setSelectedAmPm] = useState<'AM' | 'PM'>(initialAmPm);

  // Refs for ScrollViews
  const dayScrollRef = useRef<ScrollView>(null);
  const monthScrollRef = useRef<ScrollView>(null);
  const yearScrollRef = useRef<ScrollView>(null);
  const hourScrollRef = useRef<ScrollView>(null);
  const minuteScrollRef = useRef<ScrollView>(null);
  const amPmScrollRef = useRef<ScrollView>(null);

  // Generate lists
  const years = Array.from({ length: 16 }, (_, i) => 2020 + i); // 2020 to 2035
  const months = Array.from({ length: 12 }, (_, i) => i);
  const hoursList = Array.from({ length: 12 }, (_, i) => i + 1); // 1 to 12
  const minutesList = Array.from({ length: 60 }, (_, i) => i); // 0 to 59

  // Calculate days in the currently chosen Month/Year
  const daysInMonth = new Date(selectedYear, selectedMonth + 1, 0).getDate();
  const daysInMonthList = Array.from({ length: daysInMonth }, (_, i) => i + 1);

  // Safely clamp day if month/year changes and day exceeds max days
  const handleMonthChange = (newMonth: number) => {
    setSelectedMonth(newMonth);
    const maxDays = new Date(selectedYear, newMonth + 1, 0).getDate();
    if (selectedDay > maxDays) {
      setSelectedDay(maxDays);
    }
  };

  const handleYearChange = (newYear: number) => {
    setSelectedYear(newYear);
    const maxDays = new Date(newYear, selectedMonth + 1, 0).getDate();
    if (selectedDay > maxDays) {
      setSelectedDay(maxDays);
    }
  };

  const handleConfirmDate = () => {
    const newDate = new Date(value || Date.now());
    newDate.setFullYear(selectedYear);
    newDate.setMonth(selectedMonth);
    newDate.setDate(selectedDay);
    onChange({ type: 'set' }, newDate);
  };

  const handleConfirmTime = () => {
    const newDate = new Date(value || Date.now());
    let h24 = selectedHour;
    if (selectedAmPm === 'PM' && h24 < 12) {
      h24 += 12;
    } else if (selectedAmPm === 'AM' && h24 === 12) {
      h24 = 0;
    }
    newDate.setHours(h24);
    newDate.setMinutes(selectedMinute);
    onChange({ type: 'set' }, newDate);
  };

  const handleCancel = () => {
    onChange({ type: 'dismissed' }, value);
  };

  // Helper for date scroll events
  const handleScroll = (event: any, itemsList: any[], setter: (val: any) => void) => {
    const y = event.nativeEvent.contentOffset.y;
    const index = Math.round(y / 40);
    if (index >= 0 && index < itemsList.length) {
      setter(itemsList[index]);
    }
  };

  // Safe ScrollTo wrapper for dates
  const scrollToItem = (ref: React.RefObject<ScrollView>, index: number) => {
    setTimeout(() => {
      ref.current?.scrollTo({ y: index * 40, animated: true });
    }, 50);
  };

  // Animate scroll to target index for simplified, smooth time pickers
  const scrollToItemHour = (hVal: number) => {
    const targetIdx = hVal - 1;
    setTimeout(() => {
      hourScrollRef.current?.scrollTo({ y: targetIdx * 40, animated: true });
    }, 50);
  };

  const scrollToItemMinute = (mVal: number) => {
    const targetIdx = mVal;
    setTimeout(() => {
      minuteScrollRef.current?.scrollTo({ y: targetIdx * 40, animated: true });
    }, 50);
  };

  if (mode === 'date') {
    return (
      <Modal transparent={true} visible={true} animationType="fade" onRequestClose={handleCancel}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            {/* Header */}
            <View style={[styles.modalHeader, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
              <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', alignItems: 'center', gap: 8 }}>
                <Calendar size={18} color={colors.primary} />
                <Text style={styles.modalTitle}>{title || t.selectDate}</Text>
              </View>
              <TouchableOpacity onPress={handleCancel} style={styles.closeButton}>
                <X size={20} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            {/* Spinner Selectors */}
            <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', gap: 12, paddingVertical: 16, justifyContent: 'center' }}>
              
              {/* Day Picker */}
              <View style={{ alignItems: 'center' }}>
                <Text style={styles.pickerLabel}>{t.day}</Text>
                <View style={styles.scrollerBorder}>
                  {/* Selected Indicator Lines */}
                  <View style={styles.scrollerIndicator} pointerEvents="none" />
                  <ScrollView 
                    ref={dayScrollRef}
                    showsVerticalScrollIndicator={false} 
                    style={styles.scroller}
                    contentContainerStyle={{ paddingVertical: 40 }}
                    contentOffset={{ x: 0, y: Math.max(0, selectedDay - 1) * 40 }}
                    snapToInterval={40}
                    decelerationRate="fast"
                    onMomentumScrollEnd={(e) => handleScroll(e, daysInMonthList, setSelectedDay)}
                    onScrollEndDrag={(e) => handleScroll(e, daysInMonthList, setSelectedDay)}
                  >
                    {daysInMonthList.map(d => {
                      const isCurrentDay = d === selectedDay;
                      return (
                        <TouchableOpacity 
                          key={`d-${d}`} 
                          onPress={() => {
                            setSelectedDay(d);
                            scrollToItem(dayScrollRef, d - 1);
                          }}
                          style={[styles.scrollerItem, isCurrentDay && styles.scrollerItemSelected]}
                        >
                          <Text style={[styles.scrollerText, isCurrentDay && styles.scrollerTextSelected]}>
                            {String(d).padStart(2, '0')}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>
                </View>
              </View>

              {/* Separator */}
              <Text style={styles.separator}>/</Text>

              {/* Month Picker */}
              <View style={{ alignItems: 'center' }}>
                <Text style={styles.pickerLabel}>{t.month}</Text>
                <View style={[styles.scrollerBorder, { width: 110 }]}>
                  {/* Selected Indicator Lines */}
                  <View style={styles.scrollerIndicator} pointerEvents="none" />
                  <ScrollView 
                    ref={monthScrollRef}
                    showsVerticalScrollIndicator={false} 
                    style={styles.scroller}
                    contentContainerStyle={{ paddingVertical: 40 }}
                    contentOffset={{ x: 0, y: selectedMonth * 40 }}
                    snapToInterval={40}
                    decelerationRate="fast"
                    onMomentumScrollEnd={(e) => handleScroll(e, months, handleMonthChange)}
                    onScrollEndDrag={(e) => handleScroll(e, months, handleMonthChange)}
                  >
                    {months.map(m => {
                      const isCurrentMonth = m === selectedMonth;
                      return (
                        <TouchableOpacity 
                          key={`m-${m}`} 
                          onPress={() => {
                            handleMonthChange(m);
                            scrollToItem(monthScrollRef, m);
                          }}
                          style={[styles.scrollerItem, isCurrentMonth && styles.scrollerItemSelected]}
                        >
                          <Text style={[styles.scrollerText, isCurrentMonth && styles.scrollerTextSelected, { fontSize: 13 }]} numberOfLines={1}>
                            {t.months[m]}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>
                </View>
              </View>

              {/* Separator */}
              <Text style={styles.separator}>/</Text>

              {/* Year Picker */}
              <View style={{ alignItems: 'center' }}>
                <Text style={styles.pickerLabel}>{t.year}</Text>
                <View style={styles.scrollerBorder}>
                  {/* Selected Indicator Lines */}
                  <View style={styles.scrollerIndicator} pointerEvents="none" />
                  <ScrollView 
                    ref={yearScrollRef}
                    showsVerticalScrollIndicator={false} 
                    style={styles.scroller}
                    contentContainerStyle={{ paddingVertical: 40 }}
                    contentOffset={{ x: 0, y: Math.max(0, years.indexOf(selectedYear)) * 40 }}
                    snapToInterval={40}
                    decelerationRate="fast"
                    onMomentumScrollEnd={(e) => handleScroll(e, years, handleYearChange)}
                    onScrollEndDrag={(e) => handleScroll(e, years, handleYearChange)}
                  >
                    {years.map((yVal, idx) => {
                      const isCurrentYear = yVal === selectedYear;
                      return (
                        <TouchableOpacity 
                          key={`y-${yVal}`} 
                          onPress={() => {
                            handleYearChange(yVal);
                            scrollToItem(yearScrollRef, idx);
                          }}
                          style={[styles.scrollerItem, isCurrentYear && styles.scrollerItemSelected]}
                        >
                          <Text style={[styles.scrollerText, isCurrentYear && styles.scrollerTextSelected]}>
                            {yVal}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>
                </View>
              </View>

            </View>

            {/* Confirm Actions */}
            <View style={[styles.actionButtons, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
              <TouchableOpacity onPress={handleCancel} style={styles.cancelButton}>
                <Text style={styles.cancelButtonText}>{t.cancel}</Text>
              </TouchableOpacity>

              <TouchableOpacity onPress={handleConfirmDate} style={styles.confirmButton}>
                <Text style={styles.confirmButtonText}>{t.confirm}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    );
  }

  return (
    <Modal transparent={true} visible={true} animationType="fade" onRequestClose={handleCancel}>
      <View style={styles.modalOverlay}>
        <View style={styles.modalContainer}>
          {/* Header */}
          <View style={[styles.modalHeader, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
            <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', alignItems: 'center', gap: 8 }}>
              <Clock size={18} color={colors.primary} />
              <Text style={styles.modalTitle}>{title || t.selectTime}</Text>
            </View>
            <TouchableOpacity onPress={handleCancel} style={styles.closeButton}>
              <X size={20} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>

          {/* Time Picker Spinner */}
          <View style={{ flexDirection: 'row', gap: 14, paddingVertical: 16, justifyContent: 'center', alignItems: 'center' }}>
            
            {/* Hours Picker */}
            <View style={{ alignItems: 'center' }}>
              <Text style={styles.pickerLabel}>{t.hour}</Text>
              <View style={styles.scrollerBorder}>
                <View style={styles.scrollerIndicator} pointerEvents="none" />
                <ScrollView 
                  ref={hourScrollRef}
                  showsVerticalScrollIndicator={false} 
                  style={styles.scroller}
                  contentContainerStyle={{ paddingVertical: 40 }}
                  contentOffset={{ x: 0, y: Math.max(0, selectedHour - 1) * 40 }}
                  snapToInterval={40}
                  decelerationRate="fast"
                  onMomentumScrollEnd={(e) => handleScroll(e, hoursList, setSelectedHour)}
                  onScrollEndDrag={(e) => handleScroll(e, hoursList, setSelectedHour)}
                >
                  {hoursList.map((h, idx) => {
                    const isCurrentHour = h === selectedHour;
                    const padH = String(h).padStart(2, '0');
                    return (
                      <TouchableOpacity 
                        key={`h-list-${idx}`} 
                        onPress={() => {
                          setSelectedHour(h);
                          scrollToItemHour(h);
                        }}
                        style={[styles.scrollerItem, isCurrentHour && styles.scrollerItemSelected]}
                      >
                        <Text style={[styles.scrollerText, isCurrentHour && styles.scrollerTextSelected]}>
                          {padH}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              </View>
            </View>

            {/* Separator Colon */}
            <Text style={{ fontSize: 24, fontWeight: 'bold', color: colors.text, alignSelf: 'center', marginTop: 16 }}>:</Text>

            {/* Minutes Picker */}
            <View style={{ alignItems: 'center' }}>
              <Text style={styles.pickerLabel}>{t.minute}</Text>
              <View style={styles.scrollerBorder}>
                <View style={styles.scrollerIndicator} pointerEvents="none" />
                <ScrollView 
                  ref={minuteScrollRef}
                  showsVerticalScrollIndicator={false} 
                  style={styles.scroller}
                  contentContainerStyle={{ paddingVertical: 40 }}
                  contentOffset={{ x: 0, y: selectedMinute * 40 }}
                  snapToInterval={40}
                  decelerationRate="fast"
                  onMomentumScrollEnd={(e) => handleScroll(e, minutesList, setSelectedMinute)}
                  onScrollEndDrag={(e) => handleScroll(e, minutesList, setSelectedMinute)}
                >
                  {minutesList.map((m, idx) => {
                    const isCurrentMinute = m === selectedMinute;
                    const padM = String(m).padStart(2, '0');
                    return (
                      <TouchableOpacity 
                        key={`m-list-${idx}`} 
                        onPress={() => {
                          setSelectedMinute(m);
                          scrollToItemMinute(m);
                        }}
                        style={[styles.scrollerItem, isCurrentMinute && styles.scrollerItemSelected]}
                      >
                        <Text style={[styles.scrollerText, isCurrentMinute && styles.scrollerTextSelected]}>
                          {padM}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              </View>
            </View>

            {/* AM/PM Picker */}
            <View style={{ alignItems: 'center' }}>
              <Text style={styles.pickerLabel}>{language === 'ar' ? 'الفترة' : 'Period'}</Text>
              <View style={[styles.scrollerBorder, { width: 65 }]}>
                <View style={styles.scrollerIndicator} pointerEvents="none" />
                <ScrollView 
                  ref={amPmScrollRef}
                  showsVerticalScrollIndicator={false} 
                  style={styles.scroller}
                  contentContainerStyle={{ paddingVertical: 40 }}
                  contentOffset={{ x: 0, y: (selectedAmPm === 'PM' ? 1 : 0) * 40 }}
                  snapToInterval={40}
                  decelerationRate="fast"
                  onMomentumScrollEnd={(e) => {
                    const y = e.nativeEvent.contentOffset.y;
                    const index = Math.round(y / 40);
                    setSelectedAmPm(index === 1 ? 'PM' : 'AM');
                  }}
                  onScrollEndDrag={(e) => {
                    const y = e.nativeEvent.contentOffset.y;
                    const index = Math.round(y / 40);
                    setSelectedAmPm(index === 1 ? 'PM' : 'AM');
                  }}
                >
                  <TouchableOpacity 
                    onPress={() => {
                      setSelectedAmPm('AM');
                      amPmScrollRef.current?.scrollTo({ y: 0, animated: true });
                    }}
                    style={[styles.scrollerItem, selectedAmPm === 'AM' && styles.scrollerItemSelected]}
                  >
                    <Text style={[styles.scrollerText, selectedAmPm === 'AM' && styles.scrollerTextSelected]}>
                      {language === 'ar' ? 'ص' : 'AM'}
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity 
                    onPress={() => {
                      setSelectedAmPm('PM');
                      amPmScrollRef.current?.scrollTo({ y: 40, animated: true });
                    }}
                    style={[styles.scrollerItem, selectedAmPm === 'PM' && styles.scrollerItemSelected]}
                  >
                    <Text style={[styles.scrollerText, selectedAmPm === 'PM' && styles.scrollerTextSelected]}>
                      {language === 'ar' ? 'م' : 'PM'}
                    </Text>
                  </TouchableOpacity>
                </ScrollView>
              </View>
            </View>

          </View>

          {/* Confirm Actions */}
          <View style={[styles.actionButtons, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
            <TouchableOpacity onPress={handleCancel} style={styles.cancelButton}>
              <Text style={styles.cancelButtonText}>{t.cancel}</Text>
            </TouchableOpacity>

            <TouchableOpacity onPress={handleConfirmTime} style={styles.confirmButton}>
              <Text style={styles.confirmButtonText}>{t.confirm}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.4)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 9999,
  },
  modalContainer: {
    backgroundColor: 'white',
    borderRadius: 24,
    width: '90%',
    maxWidth: 360,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 10,
  },
  modalHeader: {
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    paddingBottom: 12,
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
  },
  closeButton: {
    padding: 4,
  },
  actionButtons: {
    gap: 12,
    marginTop: 8,
  },
  cancelButton: {
    flex: 1,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 14,
    alignItems: 'center',
  },
  cancelButtonText: {
    color: '#64748B',
    fontWeight: '800',
    fontSize: 14,
  },
  confirmButton: {
    flex: 1,
    paddingVertical: 12,
    backgroundColor: '#4F46E5',
    borderRadius: 14,
    alignItems: 'center',
  },
  confirmButtonText: {
    color: 'white',
    fontWeight: '800',
    fontSize: 14,
  },
  pickerLabel: {
    fontSize: 12,
    fontWeight: '800',
    color: '#64748B',
    marginBottom: 8,
  },
  scrollerBorder: {
    height: 120,
    width: 80,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#F8FAFC',
    position: 'relative',
  },
  scrollerIndicator: {
    position: 'absolute',
    top: 40,
    height: 40,
    left: 4,
    right: 4,
    borderRadius: 10,
    backgroundColor: 'rgba(79, 70, 229, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(79, 70, 229, 0.15)',
  },
  scroller: {
    flex: 1,
  },
  scrollerItem: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    height: 40,
  },
  scrollerItemSelected: {
    backgroundColor: 'transparent',
  },
  scrollerText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#64748B',
  },
  scrollerTextSelected: {
    color: '#4F46E5',
    fontWeight: 'bold',
    fontSize: 16,
  },
  separator: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#94A3B8',
    alignSelf: 'center',
    marginTop: 18,
  }
});
