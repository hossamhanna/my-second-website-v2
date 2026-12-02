export type Language = 'ar' | 'en';

export type OrderStatus =
  | 'NEW'
  | 'CONFIRMED'
  | 'PROCESSING'
  | 'SHIPPED'
  | 'DELIVERED'
  | 'CANCELLED';

export type PaymentMethod = 'cod' | 'bank_transfer';
export type PaymentStatus = 'PENDING' | 'PAID' | 'FAILED' | 'REFUNDED';

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  role: 'admin' | 'customer';
  created_at: string;
}

export interface Category {
  id: string;
  name_ar: string;
  name_en: string;
  slug: string;
  description_ar: string;
  description_en: string;
  image_url: string;
  sort_order: number;
  active: boolean;
  subcategories?: string[];
  created_at: string;
}

export interface ProductImage {
  id: string;
  product_id: string;
  url: string;
  alt_ar: string;
  alt_en: string;
  sort_order: number;
}

export interface ProductVariant {
  id: string;
  product_id: string;
  label_ar: string;
  label_en: string;
  size_ml: string;
  price: number;
  sale_price: number | null;
  stock_quantity: number;
  sku: string;
}

export interface Product {
  id: string;
  name_ar: string;
  name_en: string;
  slug: string;
  description_ar: string;
  description_en: string;
  category_id: string;
  subcategory: string;
  base_price: number;
  sale_price: number | null;
  sku: string;
  stock_quantity: number;
  featured: boolean;
  best_seller: boolean;
  active: boolean;
  is_sample_catalog?: boolean;
  created_at: string;
  images: ProductImage[];
  variants: ProductVariant[];
}

export interface Customer {
  id: string;
  full_name: string;
  phone: string;
  country: string;
  city: string;
  area: string;
  address: string;
  total_orders: number;
  total_spent: number;
  created_at: string;
  updated_at: string;
}

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string;
  product_name: string;
  product_name_en?: string;
  product_image?: string;
  selected_variant: string;
  variant_id?: string | null;
  quantity: number;
  unit_price: number;
  total_price: number;
}

export interface OrderStatusHistoryEntry {
  id: string;
  order_id: string;
  old_status: OrderStatus | null;
  new_status: OrderStatus;
  changed_by: string;
  created_at: string;
}

export interface InventoryLog {
  id: string;
  product_id: string;
  product_name: string;
  variant_id?: string | null;
  change_amount: number;
  reason: 'ORDER_CREATED' | 'ORDER_CANCELLED' | 'ADMIN_ADJUSTMENT';
  reference_id: string;
  created_at: string;
}

export interface Order {
  id: string;
  order_number: string;
  idempotency_key?: string;
  customer_id: string;
  customer_name: string;
  phone: string;
  country: string;
  city: string;
  area: string;
  address: string;
  subtotal: number;
  discount: number;
  coupon_code?: string | null;
  delivery_fee: number;
  tax_amount: number;
  total: number;
  payment_method: PaymentMethod;
  payment_status: PaymentStatus;
  order_status: OrderStatus;
  stock_deducted?: boolean;
  customer_notes: string;
  admin_notes: string;
  items: OrderItem[];
  status_history: OrderStatusHistoryEntry[];
  created_at: string;
  updated_at: string;
}

export interface Review {
  id: string;
  product_id: string;
  product_name?: string;
  customer_name: string;
  rating: number;
  comment: string;
  status: 'pending' | 'approved' | 'rejected';
  created_at: string;
}

export interface Coupon {
  id: string;
  code: string;
  discount_type: 'percentage' | 'fixed';
  discount_value: number;
  min_order_amount: number;
  expires_at: string | null;
  active: boolean;
  usage_count: number;
  created_at: string;
}

export interface CouponUsage {
  id: string;
  coupon_id: string;
  order_id: string;
  customer_phone: string;
  discount_applied: number;
  created_at: string;
}

export interface CustomPerfumeRequest {
  id: string;
  customer_name: string;
  phone: string;
  fragrance_type: string;
  bottle_size: string;
  description: string;
  notes: string;
  status: 'NEW' | 'REVIEWED' | 'IN_PROGRESS' | 'COMPLETED';
  admin_notes: string;
  created_at: string;
}

export interface Banner {
  id: string;
  title_ar: string;
  title_en: string;
  image_url: string;
  link_url: string;
  placement: 'gallery' | 'promo';
  sort_order: number;
  active: boolean;
  created_at: string;
}

export interface StoreSettings {
  id: string;
  business_name_ar: string;
  business_name_en: string;
  logo_url: string;
  phone: string;
  whatsapp_number: string;
  email: string;
  address_ar: string;
  address_en: string;
  google_maps_url: string;
  google_maps_embed_url: string;
  working_hours_ar: string;
  working_hours_en: string;
  currency: string;
  tax_rate: number;
  delivery_fee_amman: number;
  delivery_fee_governorates: number;
  free_delivery_threshold: number;
  min_order_amount: number;
  bank_transfer_enabled: boolean;
  bank_transfer_instructions_ar: string;
  bank_transfer_instructions_en: string;
  order_notifications_enabled: boolean;
  hero_image_url: string;
  hero_headline_ar: string;
  hero_headline_en: string;
  hero_subtitle_ar: string;
  hero_subtitle_en: string;
  about_title_ar: string;
  about_title_en: string;
  about_body_ar: string;
  about_body_en: string;
  about_image_url: string;
  footer_note_ar: string;
  footer_note_en: string;
  instagram_url: string;
  instagram_enabled: boolean;
  facebook_url: string;
  facebook_enabled: boolean;
  tiktok_url: string;
  updated_at: string;
}

export interface AdminActivityLog {
  id: string;
  action: string;
  entity_type: string;
  entity_id: string;
  details: string;
  created_at: string;
}

export interface CartItem {
  productId: string;
  variantId: string | null;
  slug: string;
  name_ar: string;
  name_en: string;
  variant_label_ar: string;
  variant_label_en: string;
  image_url: string;
  unit_price: number;
  quantity: number;
  max_stock: number;
}

export interface WishlistItem {
  id?: string;
  product_id: string;
  created_at: string;
}

export interface PublicBootstrapData {
  settings: StoreSettings;
  categories: Category[];
  products: Product[];
  banners: Banner[];
  approvedReviews: Review[];
}

export interface AdminDashboardStats {
  totalSales: number;
  totalOrders: number;
  newOrders: number;
  confirmedOrders: number;
  processingOrders: number;
  shippedOrders: number;
  deliveredOrders: number;
  cancelledOrders: number;
  totalProducts: number;
  lowStockProducts: number;
  salesSeries: { date: string; total: number; count: number }[];
  topProducts: { product_id: string; name: string; quantity: number; revenue: number }[];
  recentOrders: Order[];
  recentActivity: AdminActivityLog[];
  inventoryLogs: InventoryLog[];
}
