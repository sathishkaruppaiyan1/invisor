import { create } from 'zustand';
import { supabase } from '../lib/supabase';
import { useAuthStore } from './auth.store';
import { getWooConfig, pushProductToWoo, fetchWooOrders, mapWooStatus } from '../lib/woocommerce';

export interface Product {
  id: string;
  name: string;
  sku: string;
  barcode: string;
  price: number;
  stockQuantity: number;
  image?: string;
  rack?: { name: string };
  variant?: string;
  wooProductId?: number | null;
  createdByName?: string;
  updatedByName?: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  customerName: string;
  totalAmount: number;
  status: 'PENDING' | 'PROCESSING' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED';
  source: 'WOOCOMMERCE' | 'WHATSAPP' | 'INSTAGRAM' | 'OFFLINE';
  createdAt: string;
  customerPhone?: string;
  customerAddress?: string;
  items?: any[];
  wooOrderId?: string | null;
  createdByName?: string;
  updatedByName?: string;
}

export interface StockHistory {
  id: string;
  productId: string;
  productName: string;
  action: string;
  quantity: number;
  time: string;
}

export interface Rack {
  id: string;
  name: string;
  capacity: number;
  itemCount: number;
}

interface InventoryState {
  products: Product[];
  orders: Order[];
  history: StockHistory[];
  racks: Rack[];
  isLoading: boolean;
  initialized: boolean;
  initialize: () => Promise<void>;
  refreshProducts: () => Promise<void>;
  refreshOrders: () => Promise<void>;
  refreshRacks: () => Promise<void>;
  refreshHistory: () => Promise<void>;
  addProduct: (product: Omit<Product, 'id'>) => Promise<void>;
  addProducts: (rows: any[]) => Promise<void>;
  updateStock: (productId: string, amount: number, action: string) => Promise<void>;
  createOrder: (order: Omit<Order, 'id' | 'orderNumber' | 'createdAt'>) => Promise<{ orderNumber: string } | null>;
  deleteProduct: (id: string) => Promise<void>;
  addRack: (name: string, capacity: number) => Promise<void>;
  deleteRack: (id: string) => Promise<void>;
  syncWooCommerceOrders: () => Promise<{ synced: number; errors: number }>;
  uploadProductImage: (file: File) => Promise<string>;
}

const parseRackCapacity = (locationDescription?: string | null): number => {
  if (!locationDescription) return 500;
  const match = locationDescription.match(/CAP:(\d+)/i);
  if (!match) return 500;
  const value = Number(match[1]);
  return Number.isFinite(value) && value > 0 ? value : 500;
};

const mapProduct = (product: any): Product => ({
  id: product.id,
  name: product.name,
  sku: product.sku,
  barcode: product.barcode,
  price: Number(product.price ?? 0),
  stockQuantity: Number(product.stockQuantity ?? 0),
  image: product.image || '',
  rack: product.rackLocation ? { name: product.rackLocation } : undefined,
  variant: product.variant,
  wooProductId: product.wooProductId ?? null,
  createdByName: product.createdByName || undefined,
  updatedByName: product.updatedByName || undefined,
});

const mapOrder = (order: any): Order => ({
  id: order.id,
  orderNumber: order.wooOrderId ? `WC-${order.wooOrderId}` : `ORD-${String(order.id).slice(-6).toUpperCase()}`,
  customerName: order.customerName || 'Unknown',
  totalAmount: Number(order.total ?? 0),
  status: order.status,
  source: order.platform,
  createdAt: order.createdAt,
  customerPhone: order.phone || undefined,
  customerAddress: order.address || undefined,
  items: order.items || [],
  wooOrderId: order.wooOrderId || null,
  createdByName: order.createdByName || undefined,
  updatedByName: order.updatedByName || undefined,
});

const mapRack = (rack: any): Rack => ({
  id: rack.id,
  name: rack.name,
  capacity: parseRackCapacity(rack.locationDescription),
  itemCount: Array.isArray(rack.rackInventory)
    ? rack.rackInventory.reduce((sum: number, row: any) => sum + Number(row.quantity ?? 0), 0)
    : 0,
});

export const useInventoryStore = create<InventoryState>((set, get) => ({
  products: [],
  orders: [],
  history: [],
  racks: [],
  isLoading: false,
  initialized: false,

  initialize: async () => {
    if (get().initialized) return;
    set({ isLoading: true });
    await Promise.all([
      get().refreshProducts(),
      get().refreshOrders(),
      get().refreshRacks(),
      get().refreshHistory(),
    ]);
    set({ initialized: true, isLoading: false });
  },

  refreshProducts: async () => {
    try {
      const { data, error } = await supabase
        .from('Product')
        .select('*')
        .order('createdAt', { ascending: false })
        .limit(500);
      if (error) throw error;
      const rows = data ?? [];
      set({ products: rows.map(mapProduct) });
    } catch {
      set({ products: [] });
    }
  },

  refreshOrders: async () => {
    try {
      const { data, error } = await supabase
        .from('Order')
        .select('*, items:OrderItem(*)')
        .order('createdAt', { ascending: false })
        .limit(200);
      if (error) throw error;
      const rows = data ?? [];
      set({ orders: rows.map(mapOrder) });
    } catch {
      set({ orders: [] });
    }
  },

  refreshRacks: async () => {
    try {
      const { data, error } = await supabase
        .from('Rack')
        .select('*, rackInventory:RackInventory(*)')
        .order('name', { ascending: true });
      if (error) throw error;
      const rows = Array.isArray(data) ? data : [];
      set({ racks: rows.map(mapRack) });
    } catch {
      set({ racks: [] });
    }
  },

  refreshHistory: async () => {
    try {
      const { data, error } = await supabase
        .from('StockHistory')
        .select('*, product:Product(name)')
        .order('createdAt', { ascending: false })
        .limit(300);
      if (error) throw error;
      const rows = Array.isArray(data) ? data : [];
      const history = rows.map((item: any) => ({
        id: item.id,
        productId: item.productId,
        productName: item.product?.name || 'Unknown',
        action: item.actionType,
        quantity: Number(item.quantityChange ?? 0),
        time: new Date(item.createdAt).toLocaleTimeString(),
      }));
      set({ history });
    } catch {
      set({ history: [] });
    }
  },

  addRack: async (name, capacity) => {
    const { error } = await supabase.from('Rack').insert({
      name,
      locationDescription: `CAP:${capacity}`,
    });
    if (error) throw error;
    await get().refreshRacks();
  },

  deleteRack: async (id) => {
    const { data: inventory, error: invErr } = await supabase
      .from('RackInventory')
      .select('id')
      .eq('rackId', id)
      .limit(1);
    if (invErr) throw invErr;
    if (inventory && inventory.length > 0) {
      throw new Error('Cannot delete rack with inventory');
    }
    const { error } = await supabase.from('Rack').delete().eq('id', id);
    if (error) throw error;
    await get().refreshRacks();
  },

  addProduct: async (data) => {
    const staffName = useAuthStore.getState().user?.name || 'Unknown Staff';
    const payload: any = {
      name: data.name,
      sku: data.sku,
      barcode: data.barcode,
      price: Number(data.price ?? 0),
      costPrice: Number((data as any).costPrice ?? 0),
      stockQuantity: Number(data.stockQuantity ?? 0),
      rackLocation: data.rack?.name ?? null,
      image: data.image ?? null,
      createdByName: staffName,
      updatedByName: staffName,
    };

    // Insert into Supabase and get the inserted row back
    const { data: inserted, error } = await supabase
      .from('Product')
      .insert(payload)
      .select()
      .single();
    if (error) throw error;

    // Push to WooCommerce in the background (non-blocking)
    if (inserted) {
      const { configured } = getWooConfig();
      if (configured) {
        pushProductToWoo({
          name: payload.name,
          sku: payload.sku,
          price: payload.price,
          stockQuantity: payload.stockQuantity,
          image: payload.image,
          wooProductId: null,
        })
          .then(async (wooId) => {
            await supabase.from('Product').update({ wooProductId: wooId }).eq('id', inserted.id);
          })
          .catch((e) => console.warn('[WooCommerce] Push failed (product saved to Supabase):', e));
      }
    }

    await get().refreshProducts();
  },

  addProducts: async (rows: any[]) => {
    const staffName = useAuthStore.getState().user?.name || 'Unknown Staff';
    const payloads = rows.map((data) => ({
      name: data.name,
      sku: data.sku,
      barcode: data.barcode,
      price: Number(data.price ?? 0),
      costPrice: Number(data.costPrice ?? 0),
      stockQuantity: Number(data.stockQuantity ?? 0),
      rackLocation: data.rackLocation ?? null,
      image: data.image ?? null,
      createdByName: staffName,
      updatedByName: staffName,
    }));

    const { data: inserted, error } = await supabase
      .from('Product')
      .insert(payloads)
      .select();
    if (error) throw error;

    // Push each variation to WooCommerce in the background
    const { configured } = getWooConfig();
    if (configured && inserted) {
      for (const row of inserted) {
        pushProductToWoo({
          name: row.name,
          sku: row.sku,
          price: Number(row.price ?? 0),
          stockQuantity: Number(row.stockQuantity ?? 0),
          image: row.image ?? null,
          wooProductId: null,
        })
          .then(async (wooId) => {
            await supabase.from('Product').update({ wooProductId: wooId }).eq('id', row.id);
          })
          .catch((e) => console.warn('[WooCommerce] Push failed for', row.sku, e));
      }
    }

    await get().refreshProducts();
  },

  updateStock: async (productId, amount) => {
    const staffName = useAuthStore.getState().user?.name || 'Unknown Staff';

    const { error } = await supabase.rpc('update_stock', {
      p_product_id: productId,
      p_amount: amount,
      p_action: amount >= 0 ? 'STOCK_ADDED' : 'STOCK_REDUCED',
      p_staff_name: staffName,
      p_source: 'OFFLINE',
    });

    if (error) throw new Error(error.message);

    await Promise.all([get().refreshProducts(), get().refreshHistory()]);
  },

  createOrder: async (data) => {
    const staffName = useAuthStore.getState().user?.name || 'Unknown Staff';
    const items = ((data as any).items || []).map((item: any) => ({
      productId: item.id,
      quantity: Number(item.quantity ?? 1),
      price: Number(item.price ?? 0),
    }));

    const total = items.reduce((sum: number, item: any) => sum + item.quantity * item.price, 0);

    const { data: rpcData, error } = await supabase.rpc('create_order', {
      p_customer_name: data.customerName,
      p_phone: (data as any).customerPhone || null,
      p_address: (data as any).customerAddress || null,
      p_platform: (data as any).source || 'OFFLINE',
      p_status: 'PENDING',
      p_total: total,
      p_staff_name: staffName,
      p_items: items,
    });

    if (error) throw new Error(error.message);

    await Promise.all([get().refreshOrders(), get().refreshProducts()]);

    const orderId = rpcData ? String(rpcData) : '';
    const orderNumber = orderId ? `ORD-${orderId.slice(-6).toUpperCase()}` : `ORD-${Date.now().toString().slice(-6).toUpperCase()}`;
    return { orderNumber };
  },

  deleteProduct: async (id) => {
    const { error } = await supabase.from('Product').delete().eq('id', id);
    if (error) throw error;
    await get().refreshProducts();
  },

  /**
   * Sync orders from WooCommerce → Supabase.
   * - Fetches latest 50 WC orders
   * - Skips orders already in Supabase (by wooOrderId)
   * - Creates Order + OrderItems in Supabase
   * - Reduces stock via update_stock RPC for each line item
   * - All stock changes are logged to StockHistory automatically by the RPC
   *
   * NOTE: Requires the `wooOrderId` column on the Order table.
   * Run this SQL in Supabase dashboard first:
   *   ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "wooOrderId" TEXT;
   *   CREATE UNIQUE INDEX IF NOT EXISTS idx_order_woo_id ON "Order"("wooOrderId") WHERE "wooOrderId" IS NOT NULL;
   */
  syncWooCommerceOrders: async () => {
    const { configured } = getWooConfig();
    if (!configured) throw new Error('WooCommerce credentials not configured. Go to Settings first.');

    // Get existing wooOrderIds + their item counts so we can re-process orders with 0 items
    const { data: existingRows } = await supabase
      .from('Order')
      .select('id, wooOrderId, items:OrderItem(id)')
      .not('wooOrderId', 'is', null);

    // Map: wooOrderId → { orderId, itemCount }
    const existingMap = new Map<string, { orderId: string; itemCount: number }>();
    for (const row of (existingRows || [])) {
      existingMap.set(String(row.wooOrderId), {
        orderId: row.id,
        itemCount: Array.isArray((row as any).items) ? (row as any).items.length : 0,
      });
    }

    const wooOrders = await fetchWooOrders(1);
    let synced = 0;
    let errors = 0;

    // Helper: insert OrderItem rows for a given orderId
    const insertItems = async (orderId: string, lineItems: any[], reduceStock: boolean) => {
      for (const li of lineItems) {
        // Find product in Supabase by SKU
        const { data: prods } = await supabase
          .from('Product')
          .select('id')
          .eq('sku', li.sku || '')
          .limit(1);
        const productId = prods?.[0]?.id || null;

        // Build insert payload — try with sku/name first; columns added by migration
        const itemPayload: Record<string, any> = {
          orderId,
          productId,
          quantity: Number(li.quantity ?? 1),
          price: parseFloat(li.price ?? '0'),
        };
        // Include sku/name if available (requires migration: ALTER TABLE "OrderItem" ADD COLUMN IF NOT EXISTS ...)
        if (li.sku) itemPayload.sku = li.sku;
        if (li.name) itemPayload.name = li.name;

        const { error: itemErr } = await supabase.from('OrderItem').insert(itemPayload);
        if (itemErr) {
          // Fallback: retry without sku/name in case columns don't exist yet
          if (itemErr.message?.includes('column') || itemErr.code === '42703') {
            await supabase.from('OrderItem').insert({
              orderId,
              productId,
              quantity: Number(li.quantity ?? 1),
              price: parseFloat(li.price ?? '0'),
            });
          } else {
            console.warn('[WooSync] OrderItem insert error:', itemErr.message, 'sku:', li.sku);
          }
        }

        // Reduce stock only for genuinely new orders
        if (reduceStock && productId) {
          const { error: stockErr } = await supabase.rpc('update_stock', {
            p_product_id: productId,
            p_amount: -Number(li.quantity ?? 1),
            p_action: 'ORDER_FULFILLED',
            p_staff_name: 'WooCommerce Sync',
            p_source: 'WOOCOMMERCE',
          });
          if (stockErr) console.warn('[WooSync] Stock update failed for', li.sku, stockErr.message);
        }
      }
    };

    for (const wo of wooOrders) {
      const wooOrderId = String(wo.id);
      const existing = existingMap.get(wooOrderId);

      try {
        if (existing && existing.itemCount > 0) {
          // Order already synced with items — skip completely
          continue;
        }

        if (existing && existing.itemCount === 0) {
          // Order exists but has no items (e.g. previous sync failed) — just add items, don't reduce stock again
          await insertItems(existing.orderId, wo.line_items || [], false);
          synced++;
          continue;
        }

        // Truly new order — full insert
        const firstName = wo.billing?.first_name || '';
        const lastName = wo.billing?.last_name || '';
        const customerName = [firstName, lastName].filter(Boolean).join(' ') || 'WooCommerce Customer';

        const addressParts = [
          wo.billing?.address_1,
          wo.billing?.city,
          wo.billing?.state,
          wo.billing?.country,
        ].filter(Boolean);

        const { data: newOrder, error: orderErr } = await supabase
          .from('Order')
          .insert({
            customerName,
            wooOrderId,
            phone: wo.billing?.phone || null,
            address: addressParts.join(', ') || null,
            platform: 'WOOCOMMERCE',
            status: mapWooStatus(wo.status),
            total: parseFloat(wo.total ?? '0'),
            createdByName: 'WooCommerce Sync',
            updatedByName: 'WooCommerce Sync',
            createdAt: wo.date_created || new Date().toISOString(),
          })
          .select()
          .single();

        if (orderErr || !newOrder) {
          console.error('[WooSync] Order insert error:', orderErr?.message, 'wooOrderId:', wooOrderId);
          errors++;
          continue;
        }

        await insertItems(newOrder.id, wo.line_items || [], true);
        synced++;
      } catch (e: any) {
        console.error('[WooSync] Error processing order', wo.id, e?.message);
        errors++;
      }
    }

    // Refresh all state after sync
    await Promise.all([
      get().refreshOrders(),
      get().refreshProducts(),
      get().refreshHistory(),
    ]);

    return { synced, errors };
  },

  /**
   * Upload a product image file to Supabase Storage.
   * Returns the public URL.
   *
   * NOTE: Requires a public bucket named `product-images` in Supabase Storage.
   * Create it in: Supabase Dashboard → Storage → New Bucket → Name: product-images → Public: ON
   */
  uploadProductImage: async (file: File) => {
    const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
    const path = `${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;

    const { error } = await supabase.storage
      .from('product-images')
      .upload(path, file, { cacheControl: '3600', upsert: false });

    if (error) throw new Error(`Image upload failed: ${error.message}`);

    const { data } = supabase.storage.from('product-images').getPublicUrl(path);
    return data.publicUrl;
  },
}));
