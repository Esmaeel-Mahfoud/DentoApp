import React, { useState, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Alert,
  StyleSheet,
  SafeAreaView,
} from 'react-native';
import { X, Plus, Edit2, Trash2, Layers } from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import { useData } from '../../context/DataContext';
import { Button, Input, Card } from '../UI';

interface TreatmentTemplateModalProps {
  visible: boolean;
  onClose: () => void;
  language: 'ar' | 'en' | 'tr';
  currencySymbol: string;
}

export const TreatmentTemplateModal: React.FC<TreatmentTemplateModalProps> = ({
  visible,
  onClose,
  language,
  currencySymbol,
}) => {
  const { colors } = useTheme();
  const { templates, addTemplate, updateTemplate, deleteTemplate } = useData();

  const isRTL = language === 'ar';

  const [editingTemplateId, setEditingTemplateId] = useState<string | null>(null);
  const [templateName, setTemplateName] = useState('');
  const [templatePriceText, setTemplatePriceText] = useState('');

  useEffect(() => {
    if (!visible) {
      setEditingTemplateId(null);
      setTemplateName('');
      setTemplatePriceText('');
    }
  }, [visible]);

  const handleEditClick = (tmpl: any) => {
    setEditingTemplateId(tmpl.id);
    setTemplateName(tmpl.name);
    setTemplatePriceText(String(tmpl.price || 0));
  };

  const handleSave = async () => {
    if (!templateName.trim()) {
      Alert.alert(
        language === 'ar' ? 'تنبيه' : 'Alert',
        language === 'ar' ? 'يرجى إدخال اسم القالب' : 'Please enter template name'
      );
      return;
    }
    const price = parseFloat(templatePriceText) || 0;
    try {
      if (editingTemplateId) {
        await updateTemplate(editingTemplateId, {
          id: editingTemplateId,
          name: templateName.trim(),
          basePrice: price,
        });
      } else {
        await addTemplate({
          name: templateName.trim(),
          basePrice: price,
          materials: [],
        });
      }
      setEditingTemplateId(null);
      setTemplateName('');
      setTemplatePriceText('');
    } catch (e) {
      console.error('Error saving template:', e);
    }
  };

  const handleDelete = (id: string, name: string) => {
    Alert.alert(
      language === 'ar' ? 'حذف القالب' : 'Delete Template',
      language === 'ar'
        ? `هل أنت تأكد من حذف القالب (${name})؟`
        : `Are you sure you want to delete template (${name})?`,
      [
        { text: language === 'ar' ? 'إلغاء' : 'Cancel', style: 'cancel' },
        {
          text: language === 'ar' ? 'حذف' : 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteTemplate(id);
            } catch (e) {
              console.error('Error deleting template:', e);
            }
          },
        },
      ]
    );
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        {/* Header */}
        <View style={[styles.header, { borderBottomColor: colors.border }]}>
          <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
            <X size={20} color={colors.text} />
          </TouchableOpacity>
          <View style={{ flex: 1, alignItems: isRTL ? 'flex-end' : 'flex-start', marginHorizontal: 12 }}>
            <Text style={[styles.headerTitle, { color: colors.text }]}>
              {language === 'ar' ? 'إدارة قوالب المعالجات والأسعار' : 'Treatment Templates'}
            </Text>
            <Text style={[styles.headerSub, { color: colors.textSecondary }]}>
              {language === 'ar'
                ? 'قوالب سريعة لتسريع إضافة المعالجات للمرضى'
                : 'Presets for faster case entry'}
            </Text>
          </View>
        </View>

        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          {/* Add / Edit Form Card */}
          <Card style={styles.formCard}>
            <Text style={[styles.cardTitle, { color: colors.text }]}>
              {editingTemplateId
                ? language === 'ar' ? 'تعديل بيانات القالب' : 'Edit Template'
                : language === 'ar' ? 'إضافة قالب جديد' : 'Add New Template'}
            </Text>

            <Input
              label={language === 'ar' ? 'اسم القالب / المعالجة' : 'Template Name'}
              value={templateName}
              onChangeText={setTemplateName}
              placeholder={language === 'ar' ? 'مثال: حشوة ضوئية' : 'Composite Filling'}
            />

            <Input
              label={language === 'ar' ? 'التكلفة / التقدير المالي' : 'Estimated Cost'}
              value={templatePriceText}
              onChangeText={setTemplatePriceText}
              keyboardType="numeric"
              placeholder="100"
            />

            <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', gap: 10, marginTop: 12 }}>
              <Button
                title={editingTemplateId
                  ? language === 'ar' ? 'حفظ التعديل' : 'Update Template'
                  : language === 'ar' ? 'إضافة القالب' : 'Add Template'}
                onPress={handleSave}
                icon={Plus}
                style={{ flex: 1 }}
              />
              {editingTemplateId && (
                <Button
                  title={language === 'ar' ? 'إلغاء' : 'Cancel'}
                  variant="outline"
                  onPress={() => {
                    setEditingTemplateId(null);
                    setTemplateName('');
                    setTemplatePriceText('');
                  }}
                />
              )}
            </View>
          </Card>

          {/* Existing Templates List */}
          <Text style={[styles.listTitle, { color: colors.text, marginTop: 20 }]}>
            {language === 'ar' ? 'القوالب المحفوظة' : 'Saved Templates'}
          </Text>

          {templates.length === 0 ? (
            <Card style={styles.emptyCard}>
              <Layers size={32} color={colors.textSecondary} />
              <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                {language === 'ar' ? 'لا توجد قوالب حالياً. أضف قالبك الأول أعلال.' : 'No templates created yet.'}
              </Text>
            </Card>
          ) : (
            <View style={styles.templatesList}>
              {templates.map((tmpl) => (
                <Card key={tmpl.id} style={styles.tmplCard}>
                  <View style={[styles.tmplHeader, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
                    <View style={{ flex: 1, alignItems: isRTL ? 'flex-end' : 'flex-start' }}>
                      <Text style={[styles.tmplName, { color: colors.text }]}>{tmpl.name}</Text>
                      <Text style={[styles.tmplPrice, { color: colors.primary }]}>
                        {tmpl.basePrice ?? 0} {currencySymbol}
                      </Text>
                    </View>

                    <View style={styles.actionsRow}>
                      <TouchableOpacity onPress={() => handleEditClick(tmpl)} style={styles.iconBtn}>
                        <Edit2 size={18} color={colors.primary} />
                      </TouchableOpacity>
                      <TouchableOpacity onPress={() => handleDelete(tmpl.id, tmpl.name)} style={styles.iconBtn}>
                        <Trash2 size={18} color="#EF4444" />
                      </TouchableOpacity>
                    </View>
                  </View>
                </Card>
              ))}
            </View>
          )}
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  closeBtn: {
    padding: 8,
    borderRadius: 20,
    backgroundColor: '#F1F5F9',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
  },
  headerSub: {
    fontSize: 12,
    marginTop: 2,
  },
  scrollContent: {
    padding: 16,
  },
  formCard: {
    padding: 16,
    borderRadius: 14,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 12,
  },
  listTitle: {
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 12,
  },
  templatesList: {
    gap: 10,
  },
  tmplCard: {
    padding: 14,
    borderRadius: 12,
  },
  tmplHeader: {
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  tmplName: {
    fontSize: 15,
    fontWeight: '700',
  },
  tmplPrice: {
    fontSize: 14,
    fontWeight: '800',
    marginTop: 2,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  iconBtn: {
    padding: 6,
  },
  emptyCard: {
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
  },
  emptyText: {
    marginTop: 8,
    fontSize: 13,
  },
});
