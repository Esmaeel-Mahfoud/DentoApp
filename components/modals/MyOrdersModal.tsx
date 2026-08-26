import React from 'react';
import {
  Modal,
  SafeAreaView,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  RefreshControl,
  StyleSheet,
} from 'react-native';
import { X, Package } from 'lucide-react-native';
import { Card, Button } from '../UI';

interface MyOrdersModalProps {
  visible: boolean;
  onClose: () => void;
  myOrders: any[];
  refreshing: boolean;
  onRefresh: () => void;
  onMarkReceived: (orderId: string) => void;
  orderActionLoading: string | null;
  language: 'ar' | 'en' | 'tr';
  t: (key: string) => string;
  isRTL: boolean;
}

export const MyOrdersModal: React.FC<MyOrdersModalProps> = ({
  visible,
  onClose,
  myOrders,
  refreshing,
  onRefresh,
  onMarkReceived,
  orderActionLoading,
  t,
  isRTL,
}) => {
  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={styles.modalBg}>
        <View style={styles.modalHeader}>
          <TouchableOpacity onPress={onClose}>
            <X size={20} color="#64748B" />
          </TouchableOpacity>
          <Text style={styles.modalTitle}>{t('myOrdersPurchases')}</Text>
        </View>

        <ScrollView
          style={styles.flex1}
          contentContainerStyle={styles.modalPadding}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={['#4F46E5']}
            />
          }
        >
          {myOrders.length === 0 ? (
            <View style={styles.emptyState}>
              <Package size={48} color="#CBD5E1" />
              <Text style={styles.emptyText}>{t('noPreviousOrders')}</Text>
            </View>
          ) : (
            myOrders.map((order) => (
              <Card key={order.id} style={styles.orderCard}>
                <View
                  style={[
                    styles.orderHeaderRow,
                    { flexDirection: isRTL ? 'row-reverse' : 'row' },
                  ]}
                >
                  <View
                    style={[
                      styles.statusBadge,
                      {
                        backgroundColor:
                          order.status === 'delivered' ? '#10B981' : '#4F46E5',
                      },
                    ]}
                  >
                    <Text style={styles.statusBadgeText}>
                      {order.status === 'delivered'
                        ? t('receivedStatus')
                        : t('inProgressStatus')}
                    </Text>
                  </View>
                  <Text style={styles.orderNumber}>
                    {t('orderNumberPrefix')}
                    {order.id.substring(0, 6)}
                  </Text>
                </View>

                <View
                  style={[
                    styles.orderWarehouseInfo,
                    { alignItems: isRTL ? 'flex-end' : 'flex-start' },
                  ]}
                >
                  <Text style={styles.warehouseName}>
                    {t('warehouseNamePrefix')}
                    {order.warehouseName}
                  </Text>
                  <Text style={styles.warehousePhone}>
                    {t('contactNumberPrefix')}
                    {order.warehousePhone}
                  </Text>
                </View>

                <View style={styles.orderItems}>
                  {order.items?.map((it: any, i: number) => (
                    <Text
                      key={i}
                      style={[
                        styles.orderItemText,
                        { textAlign: isRTL ? 'right' : 'left' },
                      ]}
                    >
                      • {it.name} ({it.quantity} {it.unit || t('unitPiece')})
                    </Text>
                  ))}
                </View>

                <View
                  style={[
                    styles.orderFooter,
                    { flexDirection: isRTL ? 'row-reverse' : 'row' },
                  ]}
                >
                  <Text style={styles.orderTotal}>
                    {t('totalPrefix')}
                    {order.totals
                      ? Object.entries(order.totals)
                          .map(([cur, val]) => {
                            const codes: { [key: string]: string } = {
                              SYP: t('currencySyp'),
                              USD: '$',
                              TRY: 'TL',
                            };
                            return `${(val as number).toLocaleString()} ${codes[cur] || t('currencySyp')}`;
                          })
                          .join(' + ')
                      : `${order.total?.toLocaleString()} ${t('currencySyp')}`}
                  </Text>
                  {['sent', 'on_the_way', 'confirmed'].includes(order.status) && (
                    <Button
                      title={t('receivedStatus')}
                      onPress={() => onMarkReceived(order.id)}
                      style={styles.receivedBtn}
                      loading={orderActionLoading === order.id}
                    />
                  )}
                </View>
              </Card>
            ))
          )}
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalBg: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    backgroundColor: '#FFFFFF',
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#0F172A',
  },
  flex1: {
    flex: 1,
  },
  modalPadding: {
    padding: 20,
    paddingBottom: 40,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    fontSize: 14,
    color: '#94A3B8',
    marginTop: 12,
    fontWeight: 'bold',
  },
  orderCard: {
    padding: 16,
    marginBottom: 14,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
  },
  orderHeaderRow: {
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  statusBadgeText: {
    fontSize: 10,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  orderNumber: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#64748B',
  },
  orderWarehouseInfo: {
    marginBottom: 10,
  },
  warehouseName: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#1E293B',
  },
  warehousePhone: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
  },
  orderItems: {
    paddingVertical: 8,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#F1F5F9',
    marginBottom: 10,
    gap: 4,
  },
  orderItemText: {
    fontSize: 12,
    color: '#334155',
  },
  orderFooter: {
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  orderTotal: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#4F46E5',
  },
  receivedBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
});
