import React, { useEffect, useState, useMemo } from 'react';
import Layout from '../components/Layout';
import {
  ShoppingCart, Package, RefreshCw, ArrowUp, ArrowDown,
  PenLine, Search, Filter, AlertCircle, Loader2,
  Store, Globe, Smartphone, Instagram as InstagramIcon,
  UserCheck, Trash2, Plus, RotateCcw,
} from 'lucide-react';
import { cn } from '../utils/cn';
import { supabase } from '../lib/supabase';

/* ── Types ─────────────────────────────────────────────────────── */
type ActivityType =
  | 'ORDER_CREATED'
  | 'STOCK_ADDED'
  | 'STOCK_REDUCED'
  | 'SALE'
  | 'WOOCOMMERCE_SYNC'
  | 'ADJUSTMENT'
  | 'PRODUCT_ADDED'
  | 'PRODUCT_DELETED'
  | 'ORDER_STATUS';

interface Activity {
  id: string;
  type: ActivityType;
  title: string;
  description: string;
  staffName?: string;
  source?: string;
  amount?: number;
  timestamp: Date;
  badge?: string;
}

const TYPE_FILTERS: { id: string; label: string }[] = [
  { id: 'ALL', label: 'All' },
  { id: 'ORDER_CREATED', label: 'Orders' },
  { id: 'SALE', label: 'Sales' },
  { id: 'STOCK_ADDED', label: 'Stock Added' },
  { id: 'STOCK_REDUCED', label: 'Stock Reduced' },
  { id: 'WOOCOMMERCE_SYNC', label: 'WooCommerce Sync' },
  { id: 'ADJUSTMENT', label: 'Adjustments' },
];

/* ── Helpers ────────────────────────────────────────────────────── */
function relativeTime(date: Date): string {
  const diff = Date.now() - date.getTime();
  const mins = Math.floor(diff / 60000);
  const hrs = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  if (hrs < 24) return `${hrs}h ago`;
  if (days < 7) return `${days}d ago`;
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

function absTime(date: Date): string {
  return date.toLocaleString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit', hour12: true,
  });
}

function mapStockActionType(actionType: string): ActivityType {
  switch (actionType?.toUpperCase()) {
    case 'SALE': return 'SALE';
    case 'STOCK_ADDED': return 'STOCK_ADDED';
    case 'STOCK_REDUCED': return 'STOCK_REDUCED';
    case 'WOOCOMMERCE_SYNC': return 'WOOCOMMERCE_SYNC';
    default: return 'ADJUSTMENT';
  }
}

/* ── Config ─────────────────────────────────────────────────────── */
const TYPE_CONFIG: Record<ActivityType, {
  icon: React.ElementType;
  color: string;
  bg: string;
  label: string;
}> = {
  ORDER_CREATED:   { icon: ShoppingCart, color: 'text-indigo-600',  bg: 'bg-indigo-50 border-indigo-200',   label: 'Order Created' },
  SALE:            { icon: ArrowDown,    color: 'text-rose-600',    bg: 'bg-rose-50 border-rose-200',        label: 'Sale' },
  STOCK_ADDED:     { icon: ArrowUp,      color: 'text-emerald-600', bg: 'bg-emerald-50 border-emerald-200',  label: 'Stock Added' },
  STOCK_REDUCED:   { icon: ArrowDown,    color: 'text-orange-600',  bg: 'bg-orange-50 border-orange-200',    label: 'Stock Reduced' },
  WOOCOMMERCE_SYNC:{ icon: RefreshCw,    color: 'text-violet-600',  bg: 'bg-violet-50 border-violet-200',    label: 'WooCommerce Sync' },
  ADJUSTMENT:      { icon: PenLine,      color: 'text-sky-600',     bg: 'bg-sky-50 border-sky-200',          label: 'Adjustment' },
  PRODUCT_ADDED:   { icon: Plus,         color: 'text-teal-600',    bg: 'bg-teal-50 border-teal-200',        label: 'Product Added' },
  PRODUCT_DELETED: { icon: Trash2,       color: 'text-red-600',     bg: 'bg-red-50 border-red-200',          label: 'Product Deleted' },
  ORDER_STATUS:    { icon: RotateCcw,    color: 'text-blue-600',    bg: 'bg-blue-50 border-blue-200',        label: 'Status Update' },
};

const SOURCE_ICON: Record<string, React.ElementType> = {
  WOOCOMMERCE: Globe,
  WHATSAPP:    Smartphone,
  INSTAGRAM:   InstagramIcon,
  OFFLINE:     Store,
};

/* ── Main Page ──────────────────────────────────────────────────── */
const ActivityLog: React.FC = () => {
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('ALL');
  const [search, setSearch] = useState('');

  useEffect(() => {
    loadActivities();
  }, []);

  const loadActivities = async () => {
    setLoading(true);
    setError('');
    try {
      // Fetch StockHistory with product name
      const [stockRes, orderRes] = await Promise.all([
        supabase
          .from('StockHistory')
          .select('id, actionType, quantityChange, staffName, source, createdAt, product:Product(name, sku)')
          .order('createdAt', { ascending: false })
          .limit(500),
        supabase
          .from('Order')
          .select('id, customerName, total, platform, status, createdAt, createdByName, wooOrderId')
          .order('createdAt', { ascending: false })
          .limit(300),
      ]);

      const merged: Activity[] = [];

      // Map stock history
      if (stockRes.data) {
        for (const row of stockRes.data) {
          const type = mapStockActionType(row.actionType);
          const productName = (row.product as any)?.name || 'Unknown Product';
          const sku = (row.product as any)?.sku || '';
          const qty = Number(row.quantityChange ?? 0);
          const absQty = Math.abs(qty);

          let title = '';
          let description = '';

          switch (type) {
            case 'SALE':
              title = `Sale — ${productName}`;
              description = `${absQty} unit${absQty !== 1 ? 's' : ''} sold${sku ? ` (${sku})` : ''}${row.source ? ` via ${row.source}` : ''}`;
              break;
            case 'STOCK_ADDED':
              title = `Stock Added — ${productName}`;
              description = `+${absQty} unit${absQty !== 1 ? 's' : ''} added to inventory${sku ? ` (${sku})` : ''}`;
              break;
            case 'STOCK_REDUCED':
              title = `Stock Reduced — ${productName}`;
              description = `−${absQty} unit${absQty !== 1 ? 's' : ''} removed${sku ? ` (${sku})` : ''}`;
              break;
            case 'WOOCOMMERCE_SYNC':
              title = `WooCommerce Sync — ${productName}`;
              description = `Stock synced from WooCommerce${qty !== 0 ? `, qty change: ${qty > 0 ? '+' : ''}${qty}` : ''}`;
              break;
            default:
              title = `Stock Adjustment — ${productName}`;
              description = `Manual adjustment: ${qty > 0 ? '+' : ''}${qty} unit${Math.abs(qty) !== 1 ? 's' : ''}${sku ? ` (${sku})` : ''}`;
          }

          merged.push({
            id: `stock-${row.id}`,
            type,
            title,
            description,
            staffName: row.staffName || undefined,
            source: row.source || undefined,
            amount: qty,
            timestamp: new Date(row.createdAt),
          });
        }
      }

      // Map orders
      if (orderRes.data) {
        for (const row of orderRes.data) {
          const orderNum = row.wooOrderId
            ? `WC-${row.wooOrderId}`
            : `ORD-${String(row.id).slice(-6).toUpperCase()}`;
          merged.push({
            id: `order-${row.id}`,
            type: 'ORDER_CREATED',
            title: `New Order #${orderNum}`,
            description: `${row.customerName} — ₹${Number(row.total ?? 0).toLocaleString('en-IN')} via ${row.platform || 'OFFLINE'}`,
            staffName: row.createdByName || undefined,
            source: row.platform || undefined,
            amount: Number(row.total ?? 0),
            timestamp: new Date(row.createdAt),
            badge: row.status,
          });
        }
      }

      // Sort all by timestamp descending
      merged.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
      setActivities(merged);
    } catch (e: any) {
      setError(e?.message || 'Failed to load activity log');
    } finally {
      setLoading(false);
    }
  };

  const filtered = useMemo(() => {
    return activities.filter(a => {
      const matchType = filter === 'ALL' || a.type === filter;
      const q = search.toLowerCase();
      const matchSearch = !q ||
        a.title.toLowerCase().includes(q) ||
        a.description.toLowerCase().includes(q) ||
        (a.staffName || '').toLowerCase().includes(q) ||
        (a.source || '').toLowerCase().includes(q);
      return matchType && matchSearch;
    });
  }, [activities, filter, search]);

  // Stats
  const stats = useMemo(() => ({
    total: activities.length,
    orders: activities.filter(a => a.type === 'ORDER_CREATED').length,
    sales: activities.filter(a => a.type === 'SALE').length,
    stockAdded: activities.filter(a => a.type === 'STOCK_ADDED').length,
    syncs: activities.filter(a => a.type === 'WOOCOMMERCE_SYNC').length,
  }), [activities]);

  return (
    <Layout>
      <div className="flex flex-col gap-6">

        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Activity Log</h1>
            <p className="text-muted-foreground mt-1">
              Full audit trail — every order, sale, stock change, and sync.
            </p>
          </div>
          <button
            onClick={loadActivities}
            disabled={loading}
            className="flex items-center gap-2 bg-primary text-primary-foreground px-4 py-2 rounded-xl text-sm font-semibold hover:opacity-90 disabled:opacity-50 transition-all"
          >
            <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
            Refresh
          </button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          {[
            { label: 'Total Events', value: stats.total, color: 'text-foreground' },
            { label: 'Orders', value: stats.orders, color: 'text-indigo-600' },
            { label: 'Sales', value: stats.sales, color: 'text-rose-600' },
            { label: 'Stock Added', value: stats.stockAdded, color: 'text-emerald-600' },
            { label: 'WC Syncs', value: stats.syncs, color: 'text-violet-600' },
          ].map(s => (
            <div key={s.label} className="bg-card border border-border rounded-2xl p-4">
              <p className="text-xs text-muted-foreground">{s.label}</p>
              <p className={cn('text-xl font-black mt-1', s.color)}>{s.value}</p>
            </div>
          ))}
        </div>

        {/* Filters */}
        <div className="flex gap-2 flex-wrap">
          {TYPE_FILTERS.map(t => (
            <button
              key={t.id}
              onClick={() => setFilter(t.id)}
              className={cn(
                'px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all',
                filter === t.id
                  ? 'bg-primary text-primary-foreground border-primary shadow-md'
                  : 'bg-card border-border text-muted-foreground hover:bg-secondary'
              )}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={16} />
          <input
            placeholder="Search activities, staff, product, source…"
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full bg-card border border-border rounded-xl pl-10 pr-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-primary/20 transition-all"
          />
          {search && (
            <button
              onClick={() => setSearch('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground text-xs"
            >
              ✕
            </button>
          )}
        </div>

        {/* Count */}
        {!loading && (
          <p className="text-xs text-muted-foreground -mt-2">
            Showing <b>{filtered.length}</b> of <b>{activities.length}</b> events
          </p>
        )}

        {/* Error */}
        {error && (
          <div className="flex items-center gap-2 p-4 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-sm">
            <AlertCircle size={16} />
            {error}
          </div>
        )}

        {/* Loading */}
        {loading && (
          <div className="flex justify-center py-20">
            <Loader2 size={32} className="animate-spin text-primary" />
          </div>
        )}

        {/* Timeline */}
        {!loading && filtered.length === 0 && (
          <div className="bg-card border border-dashed border-border rounded-2xl py-16 flex flex-col items-center gap-3">
            <Filter size={28} className="text-muted-foreground" />
            <p className="font-semibold">No activities found</p>
            <p className="text-sm text-muted-foreground">Try a different filter or search term.</p>
          </div>
        )}

        {!loading && filtered.length > 0 && (
          <div className="relative">
            {/* Timeline line */}
            <div className="absolute left-[22px] top-0 bottom-0 w-px bg-border" />

            <div className="flex flex-col gap-1">
              {filtered.map((activity, idx) => {
                const cfg = TYPE_CONFIG[activity.type] ?? TYPE_CONFIG['ADJUSTMENT'];
                const Icon = cfg.icon;
                const SourceIcon = activity.source ? SOURCE_ICON[activity.source] : null;

                // Date separator
                const showDateSep = idx === 0 ||
                  filtered[idx - 1].timestamp.toDateString() !== activity.timestamp.toDateString();

                return (
                  <React.Fragment key={activity.id}>
                    {showDateSep && (
                      <div className="flex items-center gap-3 py-3 pl-12">
                        <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground bg-secondary/80 px-3 py-1 rounded-full border border-border">
                          {activity.timestamp.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
                        </span>
                      </div>
                    )}

                    <div className="flex items-start gap-4 group py-2">
                      {/* Icon bubble on timeline */}
                      <div className={cn(
                        'relative z-10 w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 transition-all',
                        cfg.bg
                      )}>
                        <Icon size={18} className={cfg.color} />
                      </div>

                      {/* Card */}
                      <div className={cn(
                        'flex-1 bg-card border border-border rounded-2xl px-4 py-3 transition-all group-hover:border-border/60 group-hover:shadow-sm',
                      )}>
                        <div className="flex items-start justify-between gap-3 flex-wrap">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-sm font-bold truncate">{activity.title}</span>
                              {/* Type badge */}
                              <span className={cn(
                                'px-1.5 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wide border',
                                cfg.bg, cfg.color
                              )}>
                                {cfg.label}
                              </span>
                              {/* Status badge for orders */}
                              {activity.badge && (
                                <span className={cn(
                                  'px-1.5 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wide',
                                  {
                                    PENDING:    'bg-amber-50 text-amber-600 border border-amber-200',
                                    PROCESSING: 'bg-blue-50 text-blue-600 border border-blue-200',
                                    SHIPPED:    'bg-purple-50 text-purple-600 border border-purple-200',
                                    DELIVERED:  'bg-emerald-50 text-emerald-600 border border-emerald-200',
                                    CANCELLED:  'bg-rose-50 text-rose-600 border border-rose-200',
                                  }[activity.badge] ?? 'bg-secondary text-muted-foreground border border-border'
                                )}>
                                  {activity.badge}
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-muted-foreground mt-1">{activity.description}</p>
                          </div>

                          {/* Right side: amount, source, time */}
                          <div className="text-right shrink-0 flex flex-col items-end gap-1">
                            {activity.amount !== undefined && activity.type !== 'ORDER_CREATED' && (
                              <span className={cn(
                                'text-sm font-black',
                                activity.amount > 0 ? 'text-emerald-600' : 'text-rose-600'
                              )}>
                                {activity.amount > 0 ? '+' : ''}{activity.amount}
                              </span>
                            )}
                            {activity.type === 'ORDER_CREATED' && activity.amount !== undefined && (
                              <span className="text-sm font-black text-indigo-600">
                                ₹{activity.amount.toLocaleString('en-IN')}
                              </span>
                            )}
                            <div className="flex items-center gap-1.5">
                              {SourceIcon && <SourceIcon size={11} className="text-muted-foreground" />}
                              <span className="text-[10px] text-muted-foreground" title={absTime(activity.timestamp)}>
                                {relativeTime(activity.timestamp)}
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Footer: staff */}
                        {activity.staffName && (
                          <div className="flex items-center gap-1 mt-2 pt-2 border-t border-border/50">
                            <UserCheck size={11} className="text-muted-foreground" />
                            <span className="text-[10px] text-muted-foreground">
                              by <b>{activity.staffName}</b>
                            </span>
                            <span className="text-[10px] text-muted-foreground ml-auto" title={absTime(activity.timestamp)}>
                              {absTime(activity.timestamp)}
                            </span>
                          </div>
                        )}
                        {!activity.staffName && (
                          <div className="flex justify-end mt-1">
                            <span className="text-[10px] text-muted-foreground" title={absTime(activity.timestamp)}>
                              {absTime(activity.timestamp)}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  </React.Fragment>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
};

export default ActivityLog;
