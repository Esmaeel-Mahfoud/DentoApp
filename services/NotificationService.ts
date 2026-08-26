import * as Device from 'expo-device';
import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { doc, getDoc, updateDoc, arrayUnion, addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db } from './firebase';

let Notifications: any = null;
try {
  if (Platform.OS !== 'web') {
    Notifications = require('expo-notifications');
  }
} catch (e) {
  console.log('[NotificationService] Failed to load expo-notifications dynamically.', e);
}

// Setup notification handler for foreground notifications securely
if (Notifications) {
  try {
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowAlert: true,
        shouldPlaySound: true,
        shouldSetBadge: true,
      } as any),
    });
  } catch (error) {
    console.warn('[NotificationService] Android local notification handler setup failed.', error);
  }
} else {
  console.log('[NotificationService] Bypassed setNotificationHandler on unsupported platform.');
}

/**
 * Register the device for push notifications and return the Expo Push Token.
 */
export async function registerForPushNotificationsAsync(): Promise<string | null> {
  if (Platform.OS === 'web') {
    return null;
  }

  if (!Notifications) {
    console.log('[NotificationService] Bypassed registerForPushNotificationsAsync: Notifications module is not available in current environment.');
    return null;
  }

  if (!Device.isDevice) {
    console.log('[NotificationService] Must use physical device for Push Notifications');
    return null;
  }

  try {
    const perm = await Notifications.getPermissionsAsync() as any;
    const existingStatus = perm?.status ?? perm;
    let finalStatus = existingStatus;

    if (existingStatus !== 'granted') {
      const reqPerm = await Notifications.requestPermissionsAsync() as any;
      finalStatus = reqPerm?.status ?? reqPerm;
    }

    if (finalStatus !== 'granted') {
      console.log('[NotificationService] Permission not granted for push notifications!');
      return null;
    }

    // EAS Project ID context check
    const projectId =
      Constants?.expoConfig?.extra?.eas?.projectId ??
      Constants?.easConfig?.projectId;

    if (!projectId && Constants?.appOwnership === 'expo') {
      console.log('[NotificationService] EAS Project ID is blank in Expo Go, bypassing token fetch to prevent native error.');
      return null;
    }

    const token = (await Notifications.getExpoPushTokenAsync({
      projectId,
    })).data;

    console.log('[NotificationService] Registered Push Token:', token);

    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'default',
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#4F46E5',
      });
    }

    return token;
  } catch (error) {
    console.error('[NotificationService] Error registering for push notifications:', error);
    return null;
  }
}

/**
 * Save the expo push token under the user document in Firestore.
 */
export async function saveTokenToUser(userId: string, token: string): Promise<void> {
  if (!userId || !token) return;
  try {
    const userRef = doc(db, 'users', userId);
    await updateDoc(userRef, {
      pushTokens: arrayUnion(token)
    });
    console.log('[NotificationService] Token successfully appended for user:', userId);
  } catch (error) {
    console.error('[NotificationService] Failed to save token to Firestore:', error);
  }
}

interface SendNotificationParams {
  recipientId: string;
  title: string;
  body: string;
  type: string;
  orderId: string;
  titleEn?: string;
  bodyEn?: string;
  titleTr?: string;
  bodyTr?: string;
  whName?: string;
  docName?: string;
  reason?: string;
  warehouseId?: string;
}

/**
 * Dynamically adapt notification text to the preferred/active language.
 * Uses stored metadata or extracts from fallback fields.
 */
export function getLocalizedNotification(
  notif: any,
  lang: 'ar' | 'en' | 'tr' = 'ar'
): { title: string; body: string } {
  const type = notif.type;
  
  // Extract details from notification or fallback to existing fields
  const whName = notif.whName || notif.warehouseName || '';
  const docName = notif.docName || notif.doctorName || '';
  const reason = notif.reason || notif.rejectReason || '';

  // If we don't have the type or the notification is old/custom, return saved defaults
  if (!type) {
    return { title: notif.title || '', body: notif.body || '' };
  }

  // If the parsed names are empty, try to extract them from the body of the saved notification
  let finalWhName = whName;
  if (!finalWhName) {
    const matchQuote = notif.body?.match(/"([^"]+)"/);
    if (matchQuote && matchQuote[1]) {
      finalWhName = matchQuote[1];
    } else {
      finalWhName = lang === 'ar' ? 'المستودع' : (lang === 'tr' ? 'Depo' : 'Warehouse');
    }
  }

  let finalDocName = docName;
  if (!finalDocName) {
    const matchQuote = notif.body?.match(/"([^"]+)"/);
    if (matchQuote && matchQuote[1]) {
      finalDocName = matchQuote[1];
    } else {
      finalDocName = lang === 'ar' ? 'الطبيب' : (lang === 'tr' ? 'Doktor' : 'Doctor');
    }
  }

  let finalReason = reason;
  if (!finalReason && type === 'order_rejected') {
    const matchQuote = notif.body?.match(/: "([^"]+)"/);
    if (matchQuote && matchQuote[1]) {
      finalReason = matchQuote[1];
    }
  }

  switch (type) {
    case 'order_created':
      if (lang === 'en') {
        return {
          title: `🆕 New Order from Dr. ${finalDocName}`,
          body: `You have received a new medical supplies supply order from the doctor.`
        };
      } else if (lang === 'tr') {
        return {
          title: `🆕 Dr. ${finalDocName} Tarafından Yeni Sipariş`,
          body: `Doktor tarafından yeni bir tıbbi malzeme tedarik siparişi aldınız.`
        };
      } else {
        return {
          title: `🆕 طلبية جديدة من د. ${finalDocName}`,
          body: `وصلتك طلبية جديدة لتوريد مواد طبية من قبل الطبيب.`
        };
      }

    case 'order_accepted':
      if (lang === 'en') {
        return {
          title: `✅ Order Accepted by Warehouse`,
          body: `Your order from "${finalWhName}" warehouse has been confirmed and is now being prepared!`
        };
      } else if (lang === 'tr') {
        return {
          title: `✅ Sipariş Depo Tarafından Onaylandı`,
          body: `"${finalWhName}" deposundan verdiğiniz sipariş onaylandı ve şu an hazırlanıyor!`
        };
      } else {
        return {
          title: `✅ تم قبول الطلب من قبل المستودع`,
          body: `تم تأكيد وقبول طلبك من مستودع "${finalWhName}". الطلب الآن قيد التحضير!`
        };
      }

    case 'order_shipped':
      if (lang === 'en') {
        return {
          title: `🚚 Order is on the way!`,
          body: `Your order from "${finalWhName}" warehouse has been shipped and is on its way.`
        };
      } else if (lang === 'tr') {
        return {
          title: `🚚 Sipariş yolda!`,
          body: `"${finalWhName}" deposundaki siparişiniz sevkedildi ve şu an yolda.`
        };
      } else {
        return {
          title: `🚚 الطلب في الطريق إليك!`,
          body: `تم إرسال طلبك من مستودع "${finalWhName}". وهو في الطريق إليك الآن.`
        };
      }

    case 'order_delivered':
      if (lang === 'en') {
        return {
          title: `🎯 Order Received Successfully`,
          body: `Dr. "${finalDocName}" confirmed successful receipt of the order.`
        };
      } else if (lang === 'tr') {
        return {
          title: `🎯 Sipariş Başarıyla Alındı`,
          body: `Dr. "${finalDocName}" siparişi başarıyla aldığını onayladı.`
        };
      } else {
        return {
          title: `🎯 تم استلام الطلب بنجاح`,
          body: `أكد الطبيب "${finalDocName}" استلام الطلبية بالكامل.`
        };
      }

    case 'order_rejected':
      if (lang === 'en') {
        return {
          title: `❌ Order Rejected by Warehouse`,
          body: `Your order from "${finalWhName}" warehouse was rejected ${finalReason ? `due to: "${finalReason}"` : ''}`
        };
      } else if (lang === 'tr') {
        return {
          title: `❌ Sipariş Depo Tarafından Reddedildi`,
          body: `"${finalWhName}" deposundan verdiğiniz sipariş reddedildi ${finalReason ? `nedeniyle: "${finalReason}"` : ''}`
        };
      } else {
        return {
          title: `❌ تم رفض الطلب من قبل المستودع`,
          body: `تم رفض طلبك من مستودع "${finalWhName}" ${finalReason ? `بسبب: "${finalReason}"` : ''}`
        };
      }

    case 'new_special_offer':
      if (lang === 'en') {
        return {
          title: `🔥 New Special Offer from ${finalWhName}!`,
          body: `Check out the new offer: "${reason || ''}"`
        };
      } else if (lang === 'tr') {
        return {
          title: `🔥 ${finalWhName} Deposundan Yeni Fırsat!`,
          body: `Yeni fırsatı inceleyin: "${reason || ''}"`
        };
      } else {
        return {
          title: `🔥 عرض خاص جديد من مستودع ${finalWhName}!`,
          body: `تصفح العرض الجديد: "${reason || ''}"`
        };
      }

    default:
      return { title: notif.title || '', body: notif.body || '' };
  }
}

/**
 * Create a persistent notification in Firestore, and optionally send a Push notification
 * if push tokens exist for the recipient.
 */
export async function sendNotification({
  recipientId,
  title,
  body,
  type,
  orderId,
  titleEn,
  bodyEn,
  titleTr,
  bodyTr,
  whName,
  docName,
  reason,
  warehouseId,
}: SendNotificationParams): Promise<void> {
  if (!recipientId) return;

  try {
    // Determine language by querying recipient's profile
    const recipientRef = doc(db, 'users', recipientId);
    const recipientSnap = await getDoc(recipientRef);
    
    let activeTitle = title;
    let activeBody = body;

    if (recipientSnap.exists()) {
      const recData = recipientSnap.data();
      const lang = recData.language || 'ar';
      
      if (lang === 'en') {
        activeTitle = titleEn || title;
        activeBody = bodyEn || body;
      } else if (lang === 'tr') {
        activeTitle = titleTr || title;
        activeBody = bodyTr || body;
      }
    }

    // 1. Create offline/online persistent backup in Firestore database
    const notifRef = collection(db, 'notifications');
    await addDoc(notifRef, {
      userId: recipientId,
      title: activeTitle,
      body: activeBody,
      type,
      orderId,
      isRead: false,
      createdAt: Date.now(),
      whName: whName || '',
      docName: docName || '',
      reason: reason || '',
      warehouseId: warehouseId || '',
    });

    console.log(`[NotificationService] Notification saved in DB for recipient ${recipientId}`);

    if (recipientSnap.exists()) {
      const recipientData = recipientSnap.data();
      const tokens: string[] = recipientData.pushTokens || [];

      if (tokens.length > 0) {
        console.log(`[NotificationService] Sending push trigger to ${tokens.length} devices for ${recipientId}`);
        
        const payload = tokens.map(token => ({
          to: token,
          sound: 'default',
          title: activeTitle,
          body: activeBody,
          data: { type, orderId },
        }));

        const response = await fetch('https://exp.host/--/api/v2/push/send', {
          method: 'POST',
          headers: {
            'Accept': 'application/json',
            'Accept-Encoding': 'gzip, deflate',
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(payload),
        });

        if (!response.ok) {
          console.error('[NotificationService] Expo Push API status error:', response.status);
        } else {
          console.log('[NotificationService] Expo Push delivery initiated successfully.');
        }
      }
    }
  } catch (error) {
    console.error('[NotificationService] Error building and delivering notification:', error);
  }
}

/**
 * Trigger order status transit notification based on current order data and its new status.
 */
export async function triggerOrderStatusNotification(orderId: string, newStatus: string, reason?: string): Promise<void> {
  if (!orderId) return;
  try {
    const orderRef = doc(db, 'orders', orderId);
    const orderSnap = await getDoc(orderRef);

    if (!orderSnap.exists()) {
      console.warn('[NotificationService] triggerOrderStatusNotification: order does not exist:', orderId);
      return;
    }

    const orderData = orderSnap.data();
    console.log(`[NotificationService] Status change on order ${orderId} is transitioning to ${newStatus}`);

    const whName = orderData.warehouseName || 'المستودع';
    const docName = orderData.doctorName || 'الطبيب';

    if (newStatus === 'confirmed') {
      // Warehouse accepted/confirmed order -> notify Doctor
      await sendNotification({
        recipientId: orderData.doctorId,
        title: `✅ تم قبول الطلب من قبل المستودع`,
        body: `تم تأكيد وقبول طلبك من مستودع "${whName}". الطلب الآن قيد التحضير!`,
        titleEn: `✅ Order Accepted by Warehouse`,
        bodyEn: `Your order from "${whName}" warehouse has been confirmed and is now being prepared!`,
        titleTr: `✅ Sipariş Depo Tarafından Onaylandı`,
        bodyTr: `"${whName}" deposundan verdiğiniz sipariş onaylandı og şu an hazırlanıyor!`,
        type: 'order_accepted',
        orderId,
        whName,
        docName,
      });
    } else if (newStatus === 'on_the_way') {
      // Warehouse shipped/on_the_way order -> notify Doctor
      await sendNotification({
        recipientId: orderData.doctorId,
        title: `🚚 الطلب في الطريق إليك!`,
        body: `تم إرسال طلبك من مستودع "${whName}". وهو في الطريق إليك الآن.`,
        titleEn: `🚚 Order is on the way!`,
        bodyEn: `Your order from "${whName}" warehouse has been shipped and is on its way.`,
        titleTr: `🚚 Sipariş yolda!`,
        bodyTr: `"${whName}" deposundaki siparişiniz sevkedildi ve şu an yolda.`,
        type: 'order_shipped',
        orderId,
        whName,
        docName,
      });
    } else if (newStatus === 'delivered') {
      // Doctor confirmed delivery/marked received -> notify Warehouse
      await sendNotification({
        recipientId: orderData.warehouseId,
        title: `🎯 تم استلام الطلب بنجاح`,
        body: `أكد الطبيب "${docName}" استلام الطلبية بالكامل.`,
        titleEn: `🎯 Order Received Successfully`,
        bodyEn: `Dr. "${docName}" confirmed successful receipt of the order.`,
        titleTr: `🎯 Sipariş Başarıyla Alındı`,
        bodyTr: `Dr. "${docName}" siparişi başarıyla aldığını onayladı.`,
        type: 'order_delivered',
        orderId,
        whName,
        docName,
      });
    } else if (newStatus === 'rejected') {
      // Warehouse rejected order -> notify Doctor
      const rejectMsgAr = reason ? `بسبب: "${reason}"` : '';
      const rejectMsgEn = reason ? `due to: "${reason}"` : '';
      const rejectMsgTr = reason ? `nedeniyle: "${reason}"` : '';
      await sendNotification({
        recipientId: orderData.doctorId,
        title: `❌ تم رفض الطلب من قبل المستودع`,
        body: `تم رفض طلبك من مستودع "${whName}" ${rejectMsgAr}`,
        titleEn: `❌ Order Rejected by Warehouse`,
        bodyEn: `Your order from "${whName}" warehouse was rejected ${rejectMsgEn}`,
        titleTr: `❌ Sipariş Depo Tarafından Reddedildi`,
        bodyTr: `"${whName}" deposundan verdiğiniz sipariş reddedildi ${rejectMsgTr}`,
        type: 'order_rejected',
        orderId,
        whName,
        docName,
        reason,
      });
    }
  } catch (err) {
    console.error('[NotificationService] Error in triggerOrderStatusNotification:', err);
  }
}

