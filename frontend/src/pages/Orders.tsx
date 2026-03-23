import React, { useState, useMemo, useCallback } from 'react';
import Layout from '../components/Layout';
import {
  ShoppingBag, Search, ExternalLink, MessageCircle, Instagram,
  Plus, Store, RefreshCw, Package, Phone, MapPin, ChevronDown, ChevronUp,
  Camera, Printer
} from 'lucide-react';
import { cn } from '../utils/cn';
import { useInventoryStore } from '../store/useInventoryStore';
import OrderModal from '../components/OrderModal';
import BarcodeScanner from '../components/BarcodeScanner';
import ReceiptModal, { type ReceiptOrder } from '../components/ReceiptModal';

const PLATFORMS = [
  { id: 'ALL',         label: 'All Orders',   color: 'text-foreground' },
  { id: 'WOOCOMMERCE', label: 'WooCommerce',   color: 'text-indigo-500' },
  { id: 'WHATSAPP',    label: 'WhatsApp',      color: 'text-emerald-500' },
  { id: 'INSTAGRAM',   label: 'Instagram',     color: 'text-pink-500' },
  { id: 'OFFLINE',     label: 'Offline/Store', color: 'text-amber-500' },
];

const STATUSES = ['ALL', 'PENDING', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED'];

const Orders: React.FC = () => {
  const { orders, syncWooCommerceOrders } = useInventoryStore();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [platformFilter, setPlatformFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [syncMsg, setSyncMsg] = useState('');
  const [showScanner, setShowScanner] = useState(false);
  const [receiptOrder, setReceiptOrder] = useState<ReceiptOrder | null>(null);

  const handleBarcodeScanned = useCallback((code: string) => {
    setSearch(code);
    setShowScanner(false);
  }, []);

  const handlePrintReceipt = useCallback((order: any) => {
    const receipt: ReceiptOrder = {
      orderNumber: order.orderNumber,
      customerName: order.customerName,
      customerPhone: order.customerPhone,
      customerAddress: order.customerAddress,
      source: order.source,
      totalAmount: order.totalAmount,
      items: (order.items || []).map((i: any) => ({
        name: i.name || i.sku || 'Item',
        sku: i.sku,
        quantity: i.quantity,
        price: i.price || 0,
      })),
      createdAt: order.createdAt,
    };
    setReceiptOrder(receipt);
  }, []);

  // Platform counts
  const platformCounts = useMemo(() => {
    const counts: Record<string, number> = { ALL: orders.length };
    orders.forEach(o => {
      counts[o.source] = (counts[o.source] || 0) + 1;
    });
    return counts;
  }, [orders]);

  // Filtered orders
  const filteredOrders = useMemo(() => {
    return orders.filter(o => {
      const matchPlatform = platformFilter === 'ALL' || o.source === platformFilter;
      const matchStatus   = statusFilter === 'ALL' || o.status === statusFilter;
      const q = search.toLowerCase();
      const matchSearch   = !q
        || o.customerName.toLowerCase().includes(q)
        || o.orderNumber.toLowerCase().includes(q)
        || (o.customerPhone || '').includes(q);
      return matchPlatform && matchStatus && matchSearch;
    });
  }, [orders, platformFilter, statusFilter, search]);

  // Summary stats
  const totalRevenue = filteredOrders.reduce((s, o) => s + o.totalAmount, 0);

  const handleSyncOrders = async () => {
    setSyncing(true);
    setSyncMsg('');
    try {
      const result = await syncWooCommerceOrders();
      setSyncMsg(
        result.synced > 0
          ? `✓ ${result.synced} new order${result.synced !== 1 ? 's' : ''} synced`
          : '✓ All orders up to date'
      );
    } catch (e: any) {
      setSyncMsg('⚠ ' + (e?.message || 'Sync failed'));
    } finally {
      setSyncing(false);
      setTimeout(() => setSyncMsg(''), 4000);
    }
  };

  return (
    <Layout>
      {isModalOpen && <OrderModal onClose={() => setIsModalOpen(false)} />}
      {showScanner && (
        <BarcodeScanner
          onScan={handleBarcodeScanned}
          onClose={() => setShowScanner(false)}
        />
      )}
      {receiptOrder && (
        <ReceiptModal
          order={receiptOrder}
          onClose={() => setReceiptOrder(null)}
        />
      )}

      <div className="flex flex-col gap-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Orders</h1>
            <p className="text-muted-foreground mt-1">
              All orders — WooCommerce, WhatsApp, Instagram &amp; Offline
            </p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {syncMsg && (
              <span className="text-xs font-medium text-emerald-600 bg-emerald-50 px-3 py-1.5 rounded-xl">
                {syncMsg}
              </span>
            )}
            <button
              onClick={handleSyncOrders}
              disabled={syncing}
              className="flex items-center gap-2 bg-indigo-600 text-white px-4 py-2 rounded-xl text-sm font-semibold hover:opacity-90 disabled:opacity-50 transition-all"
            >
              <RefreshCw size={14} className={syncing ? 'animate-spin' : ''} />
              {syncing ? 'Syncing…' : 'Sync WooCommerce'}
            </button>
            <button
              onClick={() => setIsModalOpen(true)}
              className="bg-primary text-primary-foreground px-4 py-2 rounded-xl flex items-center gap-2 hover:bg-primary/90 transition-all shadow-lg shadow-primary/20 text-sm font-semibold"
            >
              <Plus size={18} />
              New Order
            </button>
          </div>
        </div>

        {/* Stats bar */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            { label: 'Total Orders', value: orders.length, color: 'text-foreground' },
            { label: 'Showing', value: filteredOrders.length, color: 'text-primary' },
            { label: 'Revenue', value: `₹${totalRevenue.toLocaleString('en-IN', { minimumFractionDigits: 0 })}`, color: 'text-emerald-600' },
            { label: 'WooCommerce', value: platformCounts['WOOCOMMERCE'] || 0, color: 'text-indigo-500' },
          ].map(stat => (
            <div key={stat.label} className="bg-card border border-border rounded-2xl p-4">
              <p className="text-xs text-muted-foreground">{stat.label}</p>
              <p className={cn('text-xl font-black mt-1', stat.color)}>{stat.value}</p>
            </div>
          ))}
        </div>

        {/* Platform tabs */}
        <div className="flex gap-2 flex-wrap">
          {PLATFORMS.map(p => {
            const count = platformCounts[p.id] ?? 0;
            const active = platformFilter === p.id;
            return (
              <button
                key={p.id}
                onClick={() => setPlatformFilter(p.id)}
                className={cn(
                  'flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold border transition-all',
                  active
                    ? 'bg-primary text-primary-foreground border-primary shadow-md'
                    : 'bg-card border-border text-muted-foreground hover:bg-secondary'
                )}
              >
                <PlatformIcon platform={p.id} size={14} />
                {p.label}
                <span className={cn(
                  'text-[10px] font-black px-1.5 py-0.5 rounded-full',
                  active ? 'bg-white/20 text-white' : 'bg-secondary text-muted-foreground'
                )}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Search + Status row */}
        <div className="flex gap-3 flex-wrap">
          <div className="flex items-center gap-2 flex-1 min-w-[220px]">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={16} />
              <input
                placeholder="Search by customer, order #, phone…"
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="w-full bg-card border border-border rounded-xl pl-10 pr-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-primary/20 transition-all"
              />
            </div>
            <button
              onClick={() => setShowScanner(true)}
              title="Scan Barcode / Order"
              className="p-2.5 bg-primary/10 text-primary border border-primary/20 rounded-xl hover:bg-primary/20 transition-colors shrink-0"
            >
              <Camera size={16} />
            </button>
          </div>
          <div className="flex gap-1.5 flex-wrap">
            {STATUSES.map(s => (
              <button
                key={s}
                onClick={() => setStatusFilter(s)}
                className={cn(
                  'px-3 py-2 rounded-xl text-xs font-bold border transition-all',
                  statusFilter === s
                    ? 'bg-primary text-primary-foreground border-primary'
                    : 'bg-card border-border text-muted-foreground hover:bg-secondary'
                )}
              >
                {s === 'ALL' ? 'All Status' : s}
              </button>
            ))}
          </div>
        </div>

        {/* Orders list */}
        <div className="space-y-3">
          {filteredOrders.length === 0 ? (
            <EmptyState
              hasOrders={orders.length > 0}
              onSync={handleSyncOrders}
              onNew={() => setIsModalOpen(true)}
              syncing={syncing}
            />
          ) : (
            filteredOrders.map(order => (
              <OrderCard
                key={order.id}
                order={order}
                expanded={expandedId === order.id}
                onToggle={() => setExpandedId(expandedId === order.id ? null : order.id)}
                onPrint={() => handlePrintReceipt(order)}
              />
            ))
          )}
        </div>
      </div>
    </Layout>
  );
};

/* ── Order Card ─────────────────────────────────────────────── */
const OrderCard: React.FC<{ order: any; expanded: boolean; onToggle: () => void; onPrint: () => void }> = ({
  order, expanded, onToggle, onPrint,
}) => {
  const hasItems = order.items && order.items.length > 0;

  return (
    <div className={cn(
      'bg-card border rounded-2xl transition-all overflow-hidden',
      expanded ? 'border-primary/40 shadow-md' : 'border-border hover:border-border/80 hover:shadow-sm'
    )}>
      {/* Main row */}
      <div
        className="flex items-center gap-4 p-4 cursor-pointer"
        onClick={onToggle}
      >
        {/* Platform icon */}
        <div className={cn(
          'w-11 h-11 rounded-xl flex items-center justify-center shrink-0',
          platformBg(order.source)
        )}>
          <PlatformIcon platform={order.source} size={20} />
        </div>

        {/* Order info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-sm font-black font-mono">#{order.orderNumber}</span>
            <PlatformBadge platform={order.source} />
            <StatusBadge status={order.status} />
          </div>
          <div className="flex items-center gap-3 mt-1 flex-wrap">
            <span className="text-sm font-semibold truncate max-w-[180px]">{order.customerName}</span>
            {order.customerPhone && (
              <span className="flex items-center gap-1 text-xs text-muted-foreground">
                <Phone size={10} /> {order.customerPhone}
              </span>
            )}
            {order.customerAddress && (
              <span className="flex items-center gap-1 text-xs text-muted-foreground truncate max-w-[200px]">
                <MapPin size={10} /> {order.customerAddress}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2 mt-1">
            <span className="text-[10px] text-muted-foreground">
              {new Date(order.createdAt).toLocaleDateString('en-IN', {
                day: 'numeric', month: 'short', year: 'numeric',
              })}
            </span>
            {order.createdByName && (
              <span className="text-[10px] text-muted-foreground">· by {order.createdByName}</span>
            )}
            {hasItems && (
              <span className="text-[10px] text-muted-foreground">
                · {order.items.length} item{order.items.length !== 1 ? 's' : ''}
              </span>
            )}
          </div>
        </div>

        {/* Amount + actions */}
        <div className="text-right shrink-0 flex items-center gap-2">
          <div>
            <p className="text-base font-black">
              ₹{order.totalAmount.toLocaleString('en-IN', { minimumFractionDigits: 0 })}
            </p>
          </div>
          <button
            onClick={(e) => { e.stopPropagation(); onPrint(); }}
            title="Print Receipt"
            className="p-2 text-muted-foreground hover:text-primary hover:bg-primary/10 rounded-lg transition-colors"
          >
            <Printer size={15} />
          </button>
          {hasItems && (
            <div className="text-muted-foreground">
              {expanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            </div>
          )}
        </div>
      </div>

      {/* Expanded: order items */}
      {expanded && hasItems && (
        <div className="border-t border-border bg-secondary/20 px-4 py-3 space-y-2 animate-in slide-in-from-top-2 duration-200">
          <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-3">
            Order Items
          </p>
          {order.items.map((item: any, i: number) => (
            <div key={i} className="flex items-center justify-between gap-3 py-2 border-b border-border/50 last:border-0">
              <div className="flex items-center gap-3">
                <div className="w-7 h-7 rounded-lg bg-secondary flex items-center justify-center">
                  <Package size={12} className="text-muted-foreground" />
                </div>
                <div>
                  <p className="text-xs font-semibold">{item.name || item.sku || 'Item'}</p>
                  {item.sku && <p className="text-[10px] text-muted-foreground font-mono">{item.sku}</p>}
                </div>
              </div>
              <div className="text-right shrink-0">
                <p className="text-xs font-bold">
                  {item.quantity} × ₹{parseFloat(item.price || 0).toLocaleString('en-IN')}
                </p>
                <p className="text-[10px] text-muted-foreground">
                  = ₹{(item.quantity * parseFloat(item.price || 0)).toLocaleString('en-IN')}
                </p>
              </div>
            </div>
          ))}
          <div className="flex justify-end pt-1">
            <p className="text-sm font-black text-primary">
              Total: ₹{order.totalAmount.toLocaleString('en-IN', { minimumFractionDigits: 0 })}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

/* ── Empty State ─────────────────────────────────────────────── */
const EmptyState: React.FC<{
  hasOrders: boolean; onSync: () => void; onNew: () => void; syncing: boolean;
}> = ({ hasOrders, onSync, onNew, syncing }) => (
  <div className="bg-card border border-dashed border-border rounded-2xl py-16 flex flex-col items-center gap-4 text-center px-6">
    <div className="w-16 h-16 rounded-2xl bg-secondary flex items-center justify-center">
      <ShoppingBag size={28} className="text-muted-foreground" />
    </div>
    <div>
      <p className="font-bold text-lg">
        {hasOrders ? 'No orders match this filter' : 'No orders yet'}
      </p>
      <p className="text-sm text-muted-foreground mt-1">
        {hasOrders
          ? 'Try a different platform or status filter.'
          : 'Sync from WooCommerce or create a manual order.'}
      </p>
    </div>
    {!hasOrders && (
      <div className="flex gap-3">
        <button
          onClick={onSync}
          disabled={syncing}
          className="flex items-center gap-2 bg-indigo-600 text-white px-4 py-2 rounded-xl text-sm font-semibold hover:opacity-90 disabled:opacity-50"
        >
          <RefreshCw size={14} className={syncing ? 'animate-spin' : ''} />
          Sync WooCommerce Orders
        </button>
        <button
          onClick={onNew}
          className="flex items-center gap-2 bg-primary text-primary-foreground px-4 py-2 rounded-xl text-sm font-semibold hover:opacity-90"
        >
          <Plus size={14} /> New Manual Order
        </button>
      </div>
    )}
  </div>
);

/* ── Helpers ─────────────────────────────────────────────────── */
const platformBg = (platform: string) => ({
  WOOCOMMERCE: 'bg-indigo-500/10 text-indigo-500',
  WHATSAPP:    'bg-emerald-500/10 text-emerald-500',
  INSTAGRAM:   'bg-pink-500/10 text-pink-500',
  OFFLINE:     'bg-amber-500/10 text-amber-500',
}[platform] ?? 'bg-secondary text-muted-foreground');

const PlatformIcon: React.FC<{ platform: string; size?: number }> = ({ platform, size = 16 }) => {
  const icons: Record<string, React.ReactNode> = {
    WOOCOMMERCE: <ExternalLink size={size} />,
    WHATSAPP:    <MessageCircle size={size} />,
    INSTAGRAM:   <Instagram size={size} />,
    OFFLINE:     <Store size={size} />,
    ALL:         <ShoppingBag size={size} />,
  };
  return <>{icons[platform] ?? <ShoppingBag size={size} />}</>;
};

const PlatformBadge: React.FC<{ platform: string }> = ({ platform }) => {
  const config: Record<string, { label: string; color: string }> = {
    WOOCOMMERCE: { label: 'WooCommerce', color: 'text-indigo-600 bg-indigo-500/10' },
    WHATSAPP:    { label: 'WhatsApp',    color: 'text-emerald-600 bg-emerald-500/10' },
    INSTAGRAM:   { label: 'Instagram',   color: 'text-pink-600 bg-pink-500/10' },
    OFFLINE:     { label: 'Offline',     color: 'text-amber-600 bg-amber-500/10' },
  };
  const c = config[platform] ?? { label: platform, color: 'bg-secondary text-muted-foreground' };
  return (
    <span className={cn('flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase', c.color)}>
      <PlatformIcon platform={platform} size={10} />
      {c.label}
    </span>
  );
};

const StatusBadge: React.FC<{ status: string }> = ({ status }) => {
  const colors: Record<string, string> = {
    PENDING:    'text-amber-600 bg-amber-500/10',
    PROCESSING: 'text-blue-600 bg-blue-500/10',
    SHIPPED:    'text-purple-600 bg-purple-500/10',
    DELIVERED:  'text-emerald-600 bg-emerald-500/10',
    CANCELLED:  'text-rose-600 bg-rose-500/10',
  };
  return (
    <span className={cn('px-2 py-0.5 rounded-md text-[10px] font-black uppercase', colors[status] ?? 'bg-secondary')}>
      {status}
    </span>
  );
};

export default Orders;
