import React, { useState } from 'react';
import { AlertTriangle, Clock, MessageCircle, Printer, X } from 'lucide-react';
import type { Order, OrderStatus, StoreSettings } from '../../types/store.ts';
import { buildWhatsAppUrl } from '../../components/WhatsAppFloatingButton.tsx';
import {
  getAllowedOrderStatuses,
  getOrderStatusLabel,
  getStatusBadgeClass,
} from '../../utils/orderStatus.ts';

interface AdminOrderModalProps {
  order: Order;
  settings: StoreSettings;
  adminToken: string;
  lang: 'ar' | 'en';
  onClose: () => void;
  onUpdated: () => void;
  t: (ar: string, en: string) => string;
  showToast: (text: string, type?: 'success' | 'error' | 'info') => void;
}

export const AdminOrderModal: React.FC<AdminOrderModalProps> = ({
  order,
  settings,
  adminToken,
  lang,
  onClose,
  onUpdated,
  t,
  showToast,
}) => {
  const [status, setStatus] = useState<OrderStatus>(order.order_status);
  const [paymentStatus, setPaymentStatus] = useState<Order['payment_status']>(
    order.payment_status
  );
  const [adminNotes, setAdminNotes] = useState(order.admin_notes || '');
  const [saving, setSaving] = useState(false);
  const [confirmCancelOpen, setConfirmCancelOpen] = useState(false);

  const allowedStatuses = getAllowedOrderStatuses(order.order_status);
  const isTerminal =
    order.order_status === 'DELIVERED' || order.order_status === 'CANCELLED';

  const commitSave = async () => {
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/orders/${order.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          order_status: status,
          payment_status: paymentStatus,
          admin_notes: adminNotes,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Update failed');
      showToast(t('تم تحديث الطلب بنجاح', 'Order updated'), 'success');
      onUpdated();
      onClose();
    } catch (err: any) {
      showToast(err?.message || t('تعذر تحديث الطلب', 'Failed to update order'), 'error');
    } finally {
      setSaving(false);
      setConfirmCancelOpen(false);
    }
  };

  const handleSaveClick = () => {
    if (status === 'CANCELLED' && order.order_status !== 'CANCELLED') {
      setConfirmCancelOpen(true);
      return;
    }
    commitSave();
  };

  const whatsAppUpdateMessage = t(
    `مرحباً ${order.customer_name}، تحية من ${settings.business_name_ar}. بخصوص طلبك رقم ${order.order_number}: حالته الآن "${getOrderStatusLabel(
      status,
      'ar'
    )}". الإجمالي: ${order.total.toFixed(2)} ${settings.currency}.`,
    `Hello ${order.customer_name}, update from ${settings.business_name_en} regarding Order ${order.order_number}: status is "${getOrderStatusLabel(
      status,
      'en'
    )}". Total: ${order.total.toFixed(2)} ${settings.currency}.`
  );

  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white text-[#10100F] rounded-2xl w-full max-w-2xl max-h-[92vh] overflow-y-auto shadow-2xl border border-[#10100F]/10">
        <div className="bg-[#10100F] text-white px-6 py-4 flex items-center justify-between no-print">
          <h3 className="font-display text-lg font-bold text-[#DFC58C]">
            {t('تفاصيل الطلب والفاتورة', 'Order Details & Invoice')} · {order.order_number}
          </h3>
          <div className="flex items-center gap-2">
            <a
              href={buildWhatsAppUrl(order.phone, whatsAppUpdateMessage)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#183B32] text-white text-xs font-semibold hover:bg-[#183B32]/90"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>{t('إشعار واتساب', 'WhatsApp Notify')}</span>
            </a>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#C5A15B] text-[#10100F] text-xs font-bold"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>{t('طباعة الفاتورة', 'Print Invoice')}</span>
            </button>
            <button type="button" onClick={onClose} className="p-1.5 hover:bg-white/10 rounded-lg">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-6 space-y-6">
          {/* Printable Invoice Header */}
          <div className="flex justify-between items-start border-b border-[#10100F]/10 pb-4">
            <div>
              <h2 className="font-display text-xl font-bold text-[#10100F]">
                {t(settings.business_name_ar, settings.business_name_en)}
              </h2>
              <p className="text-xs text-[#51392A] mt-0.5">
                {t(settings.address_ar, settings.address_en)}
              </p>
              <p className="text-xs text-[#51392A] tabular-nums" dir="ltr">
                {settings.phone}
              </p>
            </div>
            <div className="text-end text-xs space-y-1">
              <p className="font-bold text-sm tabular-nums" dir="ltr">
                #{order.order_number}
              </p>
              <span
                className={`inline-block px-2.5 py-0.5 rounded font-bold ${getStatusBadgeClass(
                  order.order_status
                )}`}
              >
                {getOrderStatusLabel(order.order_status, lang)}
              </span>
              <p className="text-[#51392A] tabular-nums">
                {new Date(order.created_at).toLocaleString(lang === 'ar' ? 'ar-JO' : 'en-US')}
              </p>
            </div>
          </div>

          {/* Customer Info */}
          <div className="grid sm:grid-cols-2 gap-4 bg-[#F7F3EA] rounded-xl p-4 text-xs">
            <div className="space-y-1">
              <p className="font-bold text-[#10100F]">{t('بيانات العميل', 'Customer')}</p>
              <p>{order.customer_name}</p>
              <p dir="ltr" className="tabular-nums">
                {order.phone}
              </p>
              <p className="text-[#51392A]">
                {t('طريقة الدفع:', 'Payment:')}{' '}
                {order.payment_method === 'bank_transfer'
                  ? t('تحويل بنكي / CliQ', 'Bank Transfer')
                  : t('الدفع عند الاستلام', 'Cash on Delivery')}
              </p>
            </div>
            <div className="space-y-1">
              <p className="font-bold text-[#10100F]">{t('عنوان التوصيل', 'Delivery Address')}</p>
              <p>
                {order.country} — {order.city} — {order.area}
              </p>
              <p>{order.address}</p>
            </div>
            {order.customer_notes && (
              <div className="sm:col-span-2 pt-2 border-t border-[#10100F]/10">
                <span className="font-bold">{t('ملاحظات العميل:', 'Customer Notes:')} </span>
                <span>{order.customer_notes}</span>
              </div>
            )}
          </div>

          {/* Items Table with Product Images */}
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="border-b border-[#10100F]/15 text-[#51392A]">
                <th className="py-2 text-start">{t('المنتج', 'Product')}</th>
                <th className="py-2 text-center">{t('الكمية', 'Qty')}</th>
                <th className="py-2 text-end">{t('السعر', 'Price')}</th>
                <th className="py-2 text-end">{t('الإجمالي', 'Total')}</th>
              </tr>
            </thead>
            <tbody>
              {order.items.map((item) => (
                <tr key={item.id} className="border-b border-[#10100F]/10">
                  <td className="py-2.5">
                    <div className="flex items-center gap-2.5">
                      {item.product_image && (
                        <img
                          src={item.product_image}
                          alt={item.product_name}
                          className="w-9 h-9 rounded object-cover border border-[#10100F]/10 shrink-0"
                        />
                      )}
                      <div>
                        <p className="font-semibold">{item.product_name}</p>
                        {item.selected_variant && (
                          <p className="text-[#51392A]">{item.selected_variant}</p>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="py-2.5 text-center tabular-nums">{item.quantity}</td>
                  <td className="py-2.5 text-end tabular-nums">
                    {item.unit_price.toFixed(2)} JOD
                  </td>
                  <td className="py-2.5 text-end font-semibold tabular-nums">
                    {item.total_price.toFixed(2)} JOD
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Totals */}
          <div className="space-y-1.5 text-xs border-t border-[#10100F]/10 pt-3 max-w-xs ms-auto">
            <div className="flex justify-between">
              <span>{t('المجموع الفرعي', 'Subtotal')}</span>
              <span className="tabular-nums">{order.subtotal.toFixed(2)} JOD</span>
            </div>
            {order.discount > 0 && (
              <div className="flex justify-between text-[#183B32]">
                <span>{t('الخصم', 'Discount')}</span>
                <span className="tabular-nums">-{order.discount.toFixed(2)} JOD</span>
              </div>
            )}
            <div className="flex justify-between">
              <span>{t('التوصيل', 'Delivery')}</span>
              <span className="tabular-nums">{order.delivery_fee.toFixed(2)} JOD</span>
            </div>
            <div className="flex justify-between text-sm font-bold border-t border-[#10100F]/10 pt-2">
              <span>{t('الإجمالي النهائي', 'Final Total')}</span>
              <span className="text-[#C5A15B] tabular-nums">{order.total.toFixed(2)} JOD</span>
            </div>
          </div>

          {/* Status History Timeline */}
          {Array.isArray(order.status_history) && order.status_history.length > 0 && (
            <div className="bg-[#F7F3EA] rounded-xl p-4 space-y-2.5 no-print">
              <h4 className="text-xs font-bold text-[#10100F] flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-[#C5A15B]" />
                <span>{t('سجل تغييرات الحالة', 'Status Change History')}</span>
              </h4>
              <div className="space-y-1.5 text-[11px]">
                {order.status_history.map((h) => (
                  <div key={h.id} className="flex flex-wrap justify-between gap-2 text-[#51392A]">
                    <span className="font-semibold text-[#10100F]">
                      {h.old_status
                        ? `${getOrderStatusLabel(h.old_status, lang)} ← ${getOrderStatusLabel(
                            h.new_status,
                            lang
                          )}`
                        : getOrderStatusLabel(h.new_status, lang)}{' '}
                      <span className="font-normal text-[#51392A]">({h.changed_by})</span>
                    </span>
                    <span className="tabular-nums">
                      {new Date(h.created_at).toLocaleString(lang === 'ar' ? 'ar-JO' : 'en-US')}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Admin Controls (hidden on print) */}
          <div className="border-t border-[#10100F]/10 pt-5 space-y-4 no-print">
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-bold">{t('حالة الطلب', 'Order Status')}</label>
                <select
                  value={status}
                  disabled={isTerminal}
                  onChange={(e) => setStatus(e.target.value as OrderStatus)}
                  className="w-full px-3 py-2 rounded-lg bg-[#F7F3EA] border border-[#10100F]/15 text-xs font-semibold disabled:opacity-60"
                >
                  {allowedStatuses.map((st) => (
                    <option key={st} value={st}>
                      {getOrderStatusLabel(st, lang)} ({st})
                    </option>
                  ))}
                </select>
                {isTerminal && (
                  <p className="text-[11px] text-[#51392A]">
                    {t('حالة نهائية لا يمكن تغييرها لاحقاً.', 'Final status cannot be changed.')}
                  </p>
                )}
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold">{t('حالة الدفع', 'Payment Status')}</label>
                <select
                  value={paymentStatus}
                  onChange={(e) =>
                    setPaymentStatus(e.target.value as Order['payment_status'])
                  }
                  className="w-full px-3 py-2 rounded-lg bg-[#F7F3EA] border border-[#10100F]/15 text-xs font-semibold"
                >
                  <option value="PENDING">{t('بانتظار الدفع (PENDING)', 'PENDING')}</option>
                  <option value="PAID">{t('مدفوع (PAID)', 'PAID')}</option>
                  <option value="FAILED">{t('فشل الدفع (FAILED)', 'FAILED')}</option>
                  <option value="REFUNDED">{t('مسترد (REFUNDED)', 'REFUNDED')}</option>
                </select>
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold">
                {t('ملاحظات الإدارة الداخلية', 'Internal Admin Notes')}
              </label>
              <textarea
                rows={2}
                value={adminNotes}
                onChange={(e) => setAdminNotes(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#F7F3EA] border border-[#10100F]/15 text-xs"
              />
            </div>

            {confirmCancelOpen && (
              <div className="p-4 rounded-xl bg-red-50 border border-red-200 space-y-3">
                <div className="flex items-start gap-2.5 text-xs text-red-900">
                  <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold">
                      {t('تأكيد إلغاء الطلب', 'Confirm Order Cancellation')}
                    </p>
                    <p className="mt-0.5">
                      {t(
                        'سيتم إلغاء الطلب رقم ' +
                          order.order_number +
                          ' وإرجاع كميات المنتجات إلى المخزون تلقائياً. لا يمكن التراجع عن الإلغاء.',
                        'Order ' +
                          order.order_number +
                          ' will be cancelled and product stock will be restored automatically.'
                      )}
                    </p>
                  </div>
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmCancelOpen(false)}
                    className="px-3 py-1.5 rounded-lg bg-white border border-red-200 text-xs font-semibold text-[#10100F]"
                  >
                    {t('تراجع', 'Cancel')}
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={commitSave}
                    className="px-4 py-1.5 rounded-lg bg-red-600 text-white text-xs font-bold hover:bg-red-700"
                  >
                    {saving ? t('جاري الإلغاء...', 'Cancelling...') : t('تأكيد الإلغاء', 'Confirm Cancel')}
                  </button>
                </div>
              </div>
            )}

            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-lg border border-[#10100F]/20 text-xs font-semibold"
              >
                {t('إغلاق', 'Close')}
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={handleSaveClick}
                className="px-6 py-2 rounded-lg bg-[#183B32] text-white text-xs font-bold hover:bg-[#10100F]"
              >
                {saving ? t('جاري التحديث...', 'Saving...') : t('حفظ التحديثات', 'Save Changes')}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
