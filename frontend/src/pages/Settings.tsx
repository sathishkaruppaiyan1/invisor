import React from 'react';
import { useNavigate } from 'react-router-dom';
import { RefreshCw, CheckCircle, XCircle, ShoppingCart, Package } from 'lucide-react';
import Layout from '../components/Layout';
import { useAuthStore } from '../store/auth.store';
import { useInventoryStore } from '../store/useInventoryStore';
import { supabase } from '../lib/supabase';

const WOO_CREDENTIALS_KEY = 'woo-credentials';

const Settings: React.FC = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();
  const { refreshProducts, refreshOrders, syncWooCommerceOrders } = useInventoryStore();

  // WooCommerce credential fields
  const [wooUrl, setWooUrl] = React.useState('');
  const [wooKey, setWooKey] = React.useState('');
  const [wooSecret, setWooSecret] = React.useState('');
  const [wooWebhookSecret, setWooWebhookSecret] = React.useState('');
  const [saved, setSaved] = React.useState(false);

  // Product sync state
  const [syncing, setSyncing] = React.useState(false);
  const [syncResult, setSyncResult] = React.useState<{ ok: boolean; message: string } | null>(null);

  // Order sync state
  const [orderSyncing, setOrderSyncing] = React.useState(false);
  const [orderSyncResult, setOrderSyncResult] = React.useState<{ synced: number; errors: number } | null>(null);
  const [orderSyncError, setOrderSyncError] = React.useState('');
  const [lastOrderSync, setLastOrderSync] = React.useState<string>('');

  // Load credentials from localStorage on mount
  React.useEffect(() => {
    try {
      const raw = localStorage.getItem(WOO_CREDENTIALS_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      setWooUrl(parsed.wooUrl || '');
      setWooKey(parsed.wooKey || '');
      setWooSecret(parsed.wooSecret || '');
      setWooWebhookSecret(parsed.wooWebhookSecret || '');
    } catch { /* no-op */ }
  }, []);

  // Auto-sync WooCommerce orders on mount + every 5 minutes
  React.useEffect(() => {
    const run = async () => {
      try {
        const raw = localStorage.getItem(WOO_CREDENTIALS_KEY);
        if (!raw) return;
        const { wooUrl: u, wooKey: k, wooSecret: s } = JSON.parse(raw);
        if (!u || !k || !s) return;

        const result = await syncWooCommerceOrders();
        setOrderSyncResult(result);
        setLastOrderSync(new Date().toLocaleTimeString());
        setOrderSyncError('');
      } catch (e: any) {
        // Silently ignore on auto-sync (don't disrupt user)
        console.warn('[Auto Order Sync]', e?.message);
      }
    };

    run();
    const interval = setInterval(run, 5 * 60 * 1000); // every 5 min
    return () => clearInterval(interval);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleLogout = () => { logout(); navigate('/login'); };

  const handleSaveWooCredentials = (e: React.FormEvent) => {
    e.preventDefault();
    localStorage.setItem(WOO_CREDENTIALS_KEY, JSON.stringify({ wooUrl, wooKey, wooSecret, wooWebhookSecret }));
    setSaved(true);
    window.setTimeout(() => setSaved(false), 2000);
  };

  // Manual: Sync products from WooCommerce → Supabase
  const handleSyncWooCommerce = async () => {
    if (!wooUrl || !wooKey || !wooSecret) {
      setSyncResult({ ok: false, message: 'Fill in Store URL, Consumer Key and Consumer Secret first.' });
      return;
    }

    setSyncing(true);
    setSyncResult(null);

    try {
      const base64 = btoa(`${wooKey}:${wooSecret}`);
      const baseUrl = wooUrl.replace(/\/$/, '');
      let page = 1;
      let totalSynced = 0;

      while (true) {
        const res = await fetch(
          `${baseUrl}/wp-json/wc/v3/products?per_page=100&page=${page}&status=publish`,
          { headers: { Authorization: `Basic ${base64}`, 'Content-Type': 'application/json' } }
        );

        if (!res.ok) {
          const err = await res.text();
          throw new Error(`WooCommerce API error (${res.status}): ${err.slice(0, 200)}`);
        }

        const products: any[] = await res.json();
        if (!products.length) break;

        const rows = products.map((wp) => {
          const sku = wp.sku || `WP-${wp.id}`;
          return {
            name: wp.name,
            sku,
            barcode: sku,
            price: parseFloat(wp.price) || 0,
            costPrice: 0,
            stockQuantity: wp.stock_quantity ?? 0,
            image: wp.images?.[0]?.src ?? null,
            wooProductId: wp.id,
          };
        });

        const { error } = await supabase.from('Product').upsert(rows, { onConflict: 'sku' });
        if (error) throw new Error(`Supabase error: ${error.message}`);

        totalSynced += products.length;
        if (products.length < 100) break;
        page++;
      }

      await Promise.all([refreshProducts(), refreshOrders()]);
      setSyncResult({ ok: true, message: `Synced ${totalSynced} products from WooCommerce.` });
    } catch (err: any) {
      const msg: string = err.message || 'Unknown error';
      if (msg.includes('Failed to fetch') || msg.includes('NetworkError') || msg.includes('CORS')) {
        setSyncResult({
          ok: false,
          message: 'CORS blocked: your WooCommerce store needs to allow requests from this origin. Install the "WP CORS" plugin or add: Header set Access-Control-Allow-Origin "*" to .htaccess',
        });
      } else {
        setSyncResult({ ok: false, message: msg });
      }
    } finally {
      setSyncing(false);
    }
  };

  // Manual: Sync orders from WooCommerce → Supabase + reduce stock
  const handleSyncOrders = async () => {
    if (!wooUrl || !wooKey || !wooSecret) {
      setOrderSyncError('Fill in WooCommerce credentials and save first.');
      return;
    }
    setOrderSyncing(true);
    setOrderSyncError('');
    setOrderSyncResult(null);
    try {
      const result = await syncWooCommerceOrders();
      setOrderSyncResult(result);
      setLastOrderSync(new Date().toLocaleTimeString());
    } catch (e: any) {
      const msg = e?.message || 'Unknown error';
      if (msg.includes('wooOrderId') || msg.includes('column') || msg.includes('does not exist')) {
        setOrderSyncError('SQL migration not run yet. Please run the SQL shown below in your Supabase SQL Editor.');
      } else {
        setOrderSyncError(msg);
      }
    } finally {
      setOrderSyncing(false);
    }
  };

  return (
    <Layout>
      <div className="flex flex-col gap-6 max-w-3xl">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
          <p className="text-muted-foreground mt-1">Manage profile, session and environment details.</p>
        </div>

        {/* Current User */}
        <div className="bg-card border border-border rounded-2xl p-6 space-y-4">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Current User</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {[['Name', user?.name], ['Email', user?.email], ['Role', user?.role]].map(([label, val]) => (
              <div key={label} className="bg-secondary/40 rounded-xl p-4">
                <p className="text-xs text-muted-foreground">{label}</p>
                <p className="text-sm font-medium">{val || '-'}</p>
              </div>
            ))}
          </div>
        </div>

        {/* WooCommerce Credentials + Product Sync */}
        <form onSubmit={handleSaveWooCredentials} className="bg-card border border-border rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Package size={16} className="text-muted-foreground" />
              <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">WooCommerce — Product Sync</h2>
            </div>
            {saved && <span className="text-xs text-emerald-600 font-semibold">Saved ✓</span>}
          </div>

          <div className="grid grid-cols-1 gap-3">
            <input type="url" placeholder="Store URL (https://yourstore.com)" value={wooUrl}
              onChange={(e) => setWooUrl(e.target.value)}
              className="bg-secondary/40 rounded-xl px-4 py-3 text-sm outline-none border border-border focus:ring-2 focus:ring-primary/20" />
            <input type="text" placeholder="Consumer Key (ck_...)" value={wooKey}
              onChange={(e) => setWooKey(e.target.value)}
              className="bg-secondary/40 rounded-xl px-4 py-3 text-sm outline-none border border-border focus:ring-2 focus:ring-primary/20" />
            <input type="password" placeholder="Consumer Secret (cs_...)" value={wooSecret}
              onChange={(e) => setWooSecret(e.target.value)}
              className="bg-secondary/40 rounded-xl px-4 py-3 text-sm outline-none border border-border focus:ring-2 focus:ring-primary/20" />
            <input type="password" placeholder="Webhook Secret (optional)" value={wooWebhookSecret}
              onChange={(e) => setWooWebhookSecret(e.target.value)}
              className="bg-secondary/40 rounded-xl px-4 py-3 text-sm outline-none border border-border focus:ring-2 focus:ring-primary/20" />
          </div>

          <div className="flex gap-3 flex-wrap">
            <button type="submit"
              className="bg-primary text-primary-foreground px-4 py-2 rounded-xl text-sm font-semibold hover:opacity-90 transition-all">
              Save Credentials
            </button>
            <button type="button" onClick={handleSyncWooCommerce}
              disabled={syncing || !wooUrl || !wooKey || !wooSecret}
              className="flex items-center gap-2 bg-emerald-600 text-white px-4 py-2 rounded-xl text-sm font-semibold hover:opacity-90 disabled:opacity-50 transition-all">
              <RefreshCw size={14} className={syncing ? 'animate-spin' : ''} />
              {syncing ? 'Syncing Products…' : 'Sync Products from WooCommerce'}
            </button>
          </div>

          {syncResult && (
            <div className={`flex items-start gap-2 rounded-xl p-3 text-sm ${syncResult.ok ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
              {syncResult.ok ? <CheckCircle size={16} className="mt-0.5 shrink-0" /> : <XCircle size={16} className="mt-0.5 shrink-0" />}
              <span>{syncResult.message}</span>
            </div>
          )}
        </form>

        {/* WooCommerce Order Sync */}
        <div className="bg-card border border-border rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShoppingCart size={16} className="text-muted-foreground" />
              <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">WooCommerce — Order Auto-Sync</h2>
            </div>
            {lastOrderSync && (
              <span className="text-xs text-muted-foreground">Last sync: {lastOrderSync}</span>
            )}
          </div>

          <p className="text-xs text-muted-foreground">
            Automatically imports orders from WooCommerce into Supabase and reduces stock quantities.
            Runs every 5 minutes in the background. Each order is logged to Stock History.
          </p>

          {orderSyncResult && !orderSyncError && (
            <div className="flex items-center gap-2 rounded-xl p-3 text-sm bg-emerald-50 text-emerald-700">
              <CheckCircle size={16} className="shrink-0" />
              <span>
                {orderSyncResult.synced > 0
                  ? `${orderSyncResult.synced} new order${orderSyncResult.synced !== 1 ? 's' : ''} synced, stock reduced automatically.`
                  : 'All orders up to date — no new orders found.'}
                {orderSyncResult.errors > 0 && ` (${orderSyncResult.errors} errors)`}
              </span>
            </div>
          )}

          {orderSyncError && (
            <div className="rounded-xl p-3 text-sm bg-rose-50 text-rose-700 space-y-2">
              <div className="flex items-start gap-2">
                <XCircle size={16} className="mt-0.5 shrink-0" />
                <span>{orderSyncError}</span>
              </div>
              {(orderSyncError.includes('SQL migration') || orderSyncError.includes('wooOrderId') || orderSyncError.includes('column')) && (
                <div className="mt-2 bg-rose-100 rounded-lg p-3 font-mono text-xs text-rose-800 select-all">
                  {`ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "wooOrderId" TEXT;\nCREATE UNIQUE INDEX IF NOT EXISTS idx_order_woo_id ON "Order"("wooOrderId") WHERE "wooOrderId" IS NOT NULL;\nALTER TABLE "Product" ADD COLUMN IF NOT EXISTS "wooProductId" INTEGER;`}
                </div>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={handleSyncOrders}
            disabled={orderSyncing || !wooUrl || !wooKey || !wooSecret}
            className="flex items-center gap-2 bg-indigo-600 text-white px-4 py-2 rounded-xl text-sm font-semibold hover:opacity-90 disabled:opacity-50 transition-all"
          >
            <ShoppingCart size={14} />
            <RefreshCw size={14} className={orderSyncing ? 'animate-spin' : ''} />
            {orderSyncing ? 'Syncing Orders…' : 'Sync Orders Now'}
          </button>

          <p className="text-[11px] text-muted-foreground/70">
            💡 Also requires the SQL migration below to be run once in your Supabase SQL Editor.
          </p>
        </div>

        {/* SQL Migration Box */}
        <div className="bg-card border border-border rounded-2xl p-6 space-y-3">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Required SQL Migration</h2>
          <p className="text-xs text-muted-foreground">
            Run this once in <strong>Supabase Dashboard → SQL Editor</strong> to enable bidirectional WooCommerce sync:
          </p>
          <pre className="bg-secondary/60 rounded-xl p-4 text-xs font-mono text-foreground overflow-x-auto select-all whitespace-pre-wrap">
{`-- Add WooCommerce product ID to track bidirectional sync
ALTER TABLE "Product" ADD COLUMN IF NOT EXISTS "wooProductId" INTEGER;
CREATE INDEX IF NOT EXISTS idx_product_woo_id ON "Product"("wooProductId");

-- Add WooCommerce order ID to prevent duplicate imports
ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "wooOrderId" TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS idx_order_woo_id
  ON "Order"("wooOrderId") WHERE "wooOrderId" IS NOT NULL;

-- Add SKU and name to OrderItem so WooCommerce line items display correctly
ALTER TABLE "OrderItem" ADD COLUMN IF NOT EXISTS "sku" TEXT;
ALTER TABLE "OrderItem" ADD COLUMN IF NOT EXISTS "name" TEXT;`}
          </pre>
          <p className="text-[11px] text-muted-foreground/70">
            Also create a <strong>Storage bucket</strong> named <code className="bg-secondary px-1 rounded">product-images</code> (set to Public) in Supabase Dashboard → Storage.
          </p>
          <div className="flex items-start gap-2 bg-amber-50 text-amber-800 rounded-xl p-3 text-xs">
            <span className="font-bold shrink-0">⚠ After running the new SQL:</span>
            <span>Click <strong>Sync Orders Now</strong> above — existing WooCommerce orders with missing items will be automatically repaired.</span>
          </div>
        </div>

        {/* Session */}
        <div className="bg-card border border-border rounded-2xl p-6 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Session</h2>
            <p className="text-sm mt-1">Sign out from this device.</p>
          </div>
          <button onClick={handleLogout}
            className="bg-rose-500 text-white px-4 py-2 rounded-xl text-sm font-semibold hover:opacity-90 transition-all">
            Logout
          </button>
        </div>
      </div>
    </Layout>
  );
};

export default Settings;
