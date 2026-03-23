/**
 * WooCommerce API Utilities
 * Reads credentials from localStorage (stored by Settings.tsx)
 */

const WOO_CREDENTIALS_KEY = 'woo-credentials';

export interface WooConfig {
  url: string;
  key: string;
  secret: string;
  base64: string;
  configured: boolean;
}

export const getWooConfig = (): WooConfig => {
  let url = '', key = '', secret = '';
  try {
    const raw = localStorage.getItem(WOO_CREDENTIALS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      url = parsed.wooUrl || '';
      key = parsed.wooKey || '';
      secret = parsed.wooSecret || '';
    }
  } catch { /* no-op */ }
  const configured = !!(url && key && secret);
  const base64 = configured ? btoa(`${key}:${secret}`) : '';
  return { url, key, secret, base64, configured };
};

export const wooFetch = async (path: string, options: RequestInit = {}): Promise<any> => {
  const { url, base64, configured } = getWooConfig();
  if (!configured) throw new Error('WooCommerce credentials not configured. Go to Settings first.');
  const baseUrl = url.replace(/\/$/, '');
  const res = await fetch(`${baseUrl}/wp-json/wc/v3${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Basic ${base64}`,
      ...(options.headers || {}),
    },
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => res.statusText);
    throw new Error(`WooCommerce ${res.status}: ${errText.slice(0, 300)}`);
  }
  return res.json();
};

/**
 * Push a product to WooCommerce.
 * If wooProductId is stored, it will UPDATE the existing WC product.
 * Otherwise it checks by SKU (to avoid duplicates) then creates.
 * Returns the WooCommerce product ID.
 */
export const pushProductToWoo = async (product: {
  name: string;
  sku: string;
  price: number;
  stockQuantity: number;
  image?: string | null;
  wooProductId?: number | null;
}): Promise<number> => {
  const payload = {
    name: product.name,
    sku: product.sku,
    regular_price: String(product.price ?? 0),
    manage_stock: true,
    stock_quantity: Number(product.stockQuantity ?? 0),
    status: 'publish',
    ...(product.image ? { images: [{ src: product.image }] } : {}),
  };

  // Update existing WC product by stored ID
  if (product.wooProductId) {
    const updated = await wooFetch(`/products/${product.wooProductId}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    return updated.id;
  }

  // Check if product already exists by SKU (avoid duplicate creation)
  try {
    const existing = await wooFetch(`/products?sku=${encodeURIComponent(product.sku)}&per_page=1`);
    if (Array.isArray(existing) && existing.length > 0) {
      const updated = await wooFetch(`/products/${existing[0].id}`, {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
      return updated.id;
    }
  } catch {
    // Ignore lookup errors — fall through to create
  }

  // Create new product in WooCommerce
  const created = await wooFetch('/products', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return created.id;
};

/**
 * Fetch orders from WooCommerce (newest first, all common statuses).
 */
export const fetchWooOrders = async (page = 1): Promise<any[]> => {
  return wooFetch(
    `/orders?per_page=50&page=${page}&orderby=date&order=desc&status=processing,completed,on-hold,pending`
  );
};

/**
 * Map WooCommerce order status → Supabase Order status enum.
 */
export const mapWooStatus = (s: string): string => {
  const statusMap: Record<string, string> = {
    pending: 'PENDING',
    processing: 'PROCESSING',
    'on-hold': 'PENDING',
    completed: 'DELIVERED',
    cancelled: 'CANCELLED',
    refunded: 'CANCELLED',
    failed: 'CANCELLED',
  };
  return statusMap[s] ?? 'PENDING';
};
