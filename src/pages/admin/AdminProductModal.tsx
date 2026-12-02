import React, { useState } from 'react';
import { Plus, Trash2, Upload, X } from 'lucide-react';
import type { Category, Product, ProductImage, ProductVariant } from '../../types/store.ts';

interface AdminProductModalProps {
  product: Product | null;
  categories: Category[];
  adminToken: string;
  onClose: () => void;
  onSaved: () => void;
  t: (ar: string, en: string) => string;
  showToast: (text: string, type?: 'success' | 'error' | 'info') => void;
}

export const AdminProductModal: React.FC<AdminProductModalProps> = ({
  product,
  categories,
  adminToken,
  onClose,
  onSaved,
  t,
  showToast,
}) => {
  const [nameAr, setNameAr] = useState(product?.name_ar || '');
  const [nameEn, setNameEn] = useState(product?.name_en || '');
  const [descAr, setDescAr] = useState(product?.description_ar || '');
  const [descEn, setDescEn] = useState(product?.description_en || '');
  const [categoryId, setCategoryId] = useState(product?.category_id || categories[0]?.id || '');
  const [subcategory, setSubcategory] = useState(product?.subcategory || '');
  const [basePrice, setBasePrice] = useState(String(product?.base_price ?? 10));
  const [salePrice, setSalePrice] = useState(
    product?.sale_price !== null && product?.sale_price !== undefined
      ? String(product.sale_price)
      : ''
  );
  const [sku, setSku] = useState(product?.sku || `HAL-${Date.now().toString().slice(-4)}`);
  const [stockQuantity, setStockQuantity] = useState(String(product?.stock_quantity ?? 10));
  const [featured, setFeatured] = useState(product?.featured ?? false);
  const [bestSeller, setBestSeller] = useState(product?.best_seller ?? false);
  const [active, setActive] = useState(product?.active ?? true);

  const [images, setImages] = useState<Partial<ProductImage>[]>(
    product?.images?.length ? product.images : [{ url: '' }]
  );
  const [variants, setVariants] = useState<Partial<ProductVariant>[]>(
    product?.variants || []
  );
  const [saving, setSaving] = useState(false);
  const [uploadingIdx, setUploadingIdx] = useState<number | null>(null);

  const handleFileUpload = async (idx: number, file: File) => {
    setUploadingIdx(idx);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
      const res = await fetch('/api/admin/upload', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ dataUrl }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Upload failed');
      setImages((prev) => prev.map((img, i) => (i === idx ? { ...img, url: json.url } : img)));
      showToast(t('تم رفع الصورة بنجاح', 'Image uploaded'), 'success');
    } catch (err: any) {
      showToast(err?.message || t('فشل رفع الصورة', 'Upload failed'), 'error');
    } finally {
      setUploadingIdx(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/admin/products', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          id: product?.id,
          name_ar: nameAr,
          name_en: nameEn,
          description_ar: descAr,
          description_en: descEn,
          category_id: categoryId,
          subcategory,
          base_price: Number(basePrice),
          sale_price: salePrice.trim() ? Number(salePrice) : null,
          sku,
          stock_quantity: Number(stockQuantity),
          featured,
          best_seller: bestSeller,
          active,
          images: images.filter((i) => i.url?.trim()),
          variants,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Save failed');
      showToast(t('تم حفظ المنتج بنجاح', 'Product saved'), 'success');
      onSaved();
      onClose();
    } catch (err: any) {
      showToast(err?.message || t('تعذر حفظ المنتج', 'Failed to save product'), 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white text-[#10100F] rounded-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto shadow-2xl border border-[#10100F]/10">
        <div className="sticky top-0 bg-[#10100F] text-white px-6 py-4 flex items-center justify-between z-10">
          <h3 className="font-display text-lg font-bold text-[#DFC58C]">
            {product ? t('تعديل المنتج', 'Edit Product') : t('إضافة منتج جديد', 'Add New Product')}
          </h3>
          <button type="button" onClick={onClose} className="p-1.5 hover:bg-white/10 rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-bold">{t('اسم المنتج (عربي) *', 'Arabic Name *')}</label>
              <input
                type="text"
                required
                value={nameAr}
                onChange={(e) => setNameAr(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#F7F3EA] border border-[#10100F]/15 text-sm"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold">{t('اسم المنتج (إنجليزي)', 'English Name')}</label>
              <input
                type="text"
                dir="ltr"
                value={nameEn}
                onChange={(e) => setNameEn(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#F7F3EA] border border-[#10100F]/15 text-sm"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold">{t('القسم *', 'Category *')}</label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#F7F3EA] border border-[#10100F]/15 text-sm"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {t(c.name_ar, c.name_en)}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold">{t('التصنيف الفرعي', 'Subcategory')}</label>
              <input
                type="text"
                value={subcategory}
                onChange={(e) => setSubcategory(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#F7F3EA] border border-[#10100F]/15 text-sm"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold">{t('السعر الأساسي (JOD) *', 'Base Price *')}</label>
              <input
                type="number"
                step="0.01"
                min="0"
                required
                dir="ltr"
                value={basePrice}
                onChange={(e) => setBasePrice(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#F7F3EA] border border-[#10100F]/15 text-sm tabular-nums"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold">{t('سعر الخصم (اختياري)', 'Sale Price (Optional)')}</label>
              <input
                type="number"
                step="0.01"
                min="0"
                dir="ltr"
                value={salePrice}
                onChange={(e) => setSalePrice(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#F7F3EA] border border-[#10100F]/15 text-sm tabular-nums"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold">{t('رمز المنتج (SKU) *', 'SKU *')}</label>
              <input
                type="text"
                required
                dir="ltr"
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#F7F3EA] border border-[#10100F]/15 text-sm"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold">{t('الكمية في المخزون', 'Stock Quantity')}</label>
              <input
                type="number"
                min="0"
                dir="ltr"
                value={stockQuantity}
                onChange={(e) => setStockQuantity(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#F7F3EA] border border-[#10100F]/15 text-sm tabular-nums"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-bold">{t('الوصف (عربي)', 'Arabic Description')}</label>
              <textarea
                rows={3}
                value={descAr}
                onChange={(e) => setDescAr(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#F7F3EA] border border-[#10100F]/15 text-sm"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold">{t('الوصف (إنجليزي)', 'English Description')}</label>
              <textarea
                rows={3}
                dir="ltr"
                value={descEn}
                onChange={(e) => setDescEn(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#F7F3EA] border border-[#10100F]/15 text-sm"
              />
            </div>
          </div>

          {/* Toggles */}
          <div className="flex flex-wrap gap-6 py-2">
            <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
              <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} className="accent-[#183B32]" />
              <span>{t('منشور في المتجر', 'Published (Active)')}</span>
            </label>
            <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
              <input type="checkbox" checked={bestSeller} onChange={(e) => setBestSeller(e.target.checked)} className="accent-[#183B32]" />
              <span>{t('الأكثر طلباً', 'Best Seller')}</span>
            </label>
            <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
              <input type="checkbox" checked={featured} onChange={(e) => setFeatured(e.target.checked)} className="accent-[#183B32]" />
              <span>{t('منتج مميز', 'Featured')}</span>
            </label>
          </div>

          {/* Images Manager */}
          <div className="space-y-2.5 border-t border-[#10100F]/10 pt-4">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold">{t('صور المنتج', 'Product Images')}</h4>
              <button
                type="button"
                onClick={() => setImages((prev) => [...prev, { url: '' }])}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#183B32] hover:underline"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{t('إضافة صورة', 'Add Image')}</span>
              </button>
            </div>
            {images.map((img, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <input
                  type="text"
                  dir="ltr"
                  placeholder="https://... or /src/assets/..."
                  value={img.url || ''}
                  onChange={(e) =>
                    setImages((prev) =>
                      prev.map((item, i) => (i === idx ? { ...item, url: e.target.value } : item))
                    )
                  }
                  className="flex-1 px-3 py-2 rounded-lg bg-[#F7F3EA] border border-[#10100F]/15 text-xs"
                />
                <label className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-[#10100F] text-white text-xs font-semibold cursor-pointer hover:bg-[#183B32]">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{uploadingIdx === idx ? '...' : t('رفع', 'Upload')}</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleFileUpload(idx, f);
                    }}
                  />
                </label>
                {images.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
                    className="p-2 text-red-600 hover:bg-red-50 rounded-lg"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
          </div>

          {/* Variants Manager */}
          <div className="space-y-2.5 border-t border-[#10100F]/10 pt-4">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold">
                {t('الأحجام والخيارات (Variants)', 'Size Variants')}
              </h4>
              <button
                type="button"
                onClick={() =>
                  setVariants((prev) => [
                    ...prev,
                    {
                      label_ar: '50 مل',
                      label_en: '50 ml',
                      size_ml: '50ml',
                      price: Number(basePrice) || 10,
                      sale_price: null,
                      stock_quantity: 10,
                      sku: `${sku}-${prev.length + 1}`,
                    },
                  ])
                }
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#183B32] hover:underline"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{t('إضافة حجم', 'Add Size')}</span>
              </button>
            </div>
            {variants.map((v, idx) => (
              <div
                key={idx}
                className="grid grid-cols-2 sm:grid-cols-6 gap-2 p-3 rounded-xl bg-[#F7F3EA] border border-[#10100F]/10 items-center"
              >
                <input
                  type="text"
                  placeholder="الاسم عربي"
                  value={v.label_ar || ''}
                  onChange={(e) =>
                    setVariants((prev) =>
                      prev.map((item, i) => (i === idx ? { ...item, label_ar: e.target.value } : item))
                    )
                  }
                  className="px-2 py-1.5 rounded bg-white text-xs border border-[#10100F]/10"
                />
                <input
                  type="text"
                  dir="ltr"
                  placeholder="English label"
                  value={v.label_en || ''}
                  onChange={(e) =>
                    setVariants((prev) =>
                      prev.map((item, i) => (i === idx ? { ...item, label_en: e.target.value } : item))
                    )
                  }
                  className="px-2 py-1.5 rounded bg-white text-xs border border-[#10100F]/10"
                />
                <input
                  type="number"
                  step="0.01"
                  dir="ltr"
                  placeholder="Price"
                  value={v.price ?? ''}
                  onChange={(e) =>
                    setVariants((prev) =>
                      prev.map((item, i) =>
                        i === idx ? { ...item, price: Number(e.target.value) } : item
                      )
                    )
                  }
                  className="px-2 py-1.5 rounded bg-white text-xs border border-[#10100F]/10 tabular-nums"
                />
                <input
                  type="number"
                  step="0.01"
                  dir="ltr"
                  placeholder="Sale"
                  value={v.sale_price ?? ''}
                  onChange={(e) =>
                    setVariants((prev) =>
                      prev.map((item, i) =>
                        i === idx
                          ? {
                              ...item,
                              sale_price: e.target.value ? Number(e.target.value) : null,
                            }
                          : item
                      )
                    )
                  }
                  className="px-2 py-1.5 rounded bg-white text-xs border border-[#10100F]/10 tabular-nums"
                />
                <input
                  type="number"
                  dir="ltr"
                  placeholder="Stock"
                  value={v.stock_quantity ?? 0}
                  onChange={(e) =>
                    setVariants((prev) =>
                      prev.map((item, i) =>
                        i === idx ? { ...item, stock_quantity: Number(e.target.value) } : item
                      )
                    )
                  }
                  className="px-2 py-1.5 rounded bg-white text-xs border border-[#10100F]/10 tabular-nums"
                />
                <button
                  type="button"
                  onClick={() => setVariants((prev) => prev.filter((_, i) => i !== idx))}
                  className="justify-self-end p-1.5 text-red-600 hover:bg-red-100 rounded"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-[#10100F]/10">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-lg border border-[#10100F]/20 text-xs font-semibold"
            >
              {t('إلغاء', 'Cancel')}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 rounded-lg bg-[#C5A15B] text-[#10100F] text-xs font-bold hover:bg-[#DFC58C]"
            >
              {saving ? t('جاري الحفظ...', 'Saving...') : t('حفظ المنتج', 'Save Product')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
