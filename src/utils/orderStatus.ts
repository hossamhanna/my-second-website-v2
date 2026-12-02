import type { OrderStatus } from '../types/store.ts';

export const ORDER_STATUS_SEQUENCE: OrderStatus[] = [
  'NEW',
  'CONFIRMED',
  'PROCESSING',
  'SHIPPED',
  'DELIVERED',
];

export const ORDER_STATUS_LABELS: Record<OrderStatus, { ar: string; en: string }> = {
  NEW: { ar: 'طلب جديد', en: 'New Order' },
  CONFIRMED: { ar: 'تم تأكيد الطلب', en: 'Order Confirmed' },
  PROCESSING: { ar: 'قيد التجهيز', en: 'Processing' },
  SHIPPED: { ar: 'خرج للتوصيل', en: 'Out for Delivery' },
  DELIVERED: { ar: 'تم التسليم', en: 'Delivered' },
  CANCELLED: { ar: 'تم الإلغاء', en: 'Cancelled' },
};

export function getOrderStatusLabel(status: OrderStatus, lang: 'ar' | 'en'): string {
  return ORDER_STATUS_LABELS[status]?.[lang] || status;
}

export function getAllowedOrderStatuses(current: OrderStatus): OrderStatus[] {
  switch (current) {
    case 'NEW':
      return ['NEW', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED'];
    case 'CONFIRMED':
      return ['CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED'];
    case 'PROCESSING':
      return ['PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED'];
    case 'SHIPPED':
      return ['SHIPPED', 'DELIVERED', 'CANCELLED'];
    case 'DELIVERED':
      return ['DELIVERED'];
    case 'CANCELLED':
      return ['CANCELLED'];
    default:
      return [current];
  }
}

export function getStatusBadgeClass(status: OrderStatus): string {
  switch (status) {
    case 'NEW':
      return 'bg-[#C5A15B]/20 text-[#51392A]';
    case 'CONFIRMED':
      return 'bg-[#183B32]/15 text-[#183B32]';
    case 'PROCESSING':
      return 'bg-[#51392A]/15 text-[#51392A]';
    case 'SHIPPED':
      return 'bg-[#DFC58C]/35 text-[#10100F]';
    case 'DELIVERED':
      return 'bg-[#183B32] text-white';
    case 'CANCELLED':
      return 'bg-red-100 text-red-700';
    default:
      return 'bg-[#F7F3EA] text-[#10100F]';
  }
}
