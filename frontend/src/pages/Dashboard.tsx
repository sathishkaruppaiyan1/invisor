import React from 'react';
import Layout from '../components/Layout';
import { ShoppingCart, Package, TrendingUp, AlertTriangle, ArrowUpRight } from 'lucide-react';

const StatCard: React.FC<{ title: string, value: string, icon: React.ElementType, trend: string, color: string }> = ({ title, value, icon: Icon, trend, color }) => (
  <div className="bg-card p-6 rounded-2xl border border-border shadow-sm flex flex-col gap-4">
    <div className="flex items-center justify-between">
      <div className={`p-3 rounded-xl ${color} bg-opacity-10`}>
        <Icon className={color.replace('bg-', 'text-')} size={24} />
      </div>
      <div className="flex items-center gap-1 text-emerald-500 text-sm font-medium">
        {trend}
        <ArrowUpRight size={16} />
      </div>
    </div>
    <div>
      <p className="text-sm text-muted-foreground">{title}</p>
      <h3 className="text-3xl font-bold tracking-tight mt-1">{value}</h3>
    </div>
  </div>
);

const Dashboard: React.FC = () => {
  return (
    <Layout>
      <div className="flex flex-col gap-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Overview</h1>
          <p className="text-muted-foreground mt-1">Monitor your inventory and sales across all platforms.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <StatCard title="Total Inventory" value="12,450" icon={Package} trend="+12.5%" color="bg-blue-500" />
          <StatCard title="Total Orders" value="1,240" icon={ShoppingCart} trend="+8.2%" color="bg-purple-500" />
          <StatCard title="Revenue" value="$42,500" icon={TrendingUp} trend="+15.3%" color="bg-emerald-500" />
          <StatCard title="Low Stock Items" value="12" icon={AlertTriangle} trend="-2.4%" color="bg-amber-500" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-card rounded-2xl border border-border p-6">
            <h3 className="font-semibold mb-4">Sales by Platform</h3>
            <div className="space-y-4">
              {[
                { name: 'WooCommerce', value: 65, color: 'bg-indigo-500' },
                { name: 'WhatsApp', value: 20, color: 'bg-emerald-500' },
                { name: 'Instagram', value: 10, color: 'bg-pink-500' },
                { name: 'Offline Store', value: 5, color: 'bg-amber-500' },
              ].map((platform) => (
                <div key={platform.name}>
                  <div className="flex justify-between text-sm mb-1.5">
                    <span>{platform.name}</span>
                    <span className="text-muted-foreground">{platform.value}%</span>
                  </div>
                  <div className="w-full bg-secondary h-2 rounded-full overflow-hidden">
                    <div className={`${platform.color} h-full transition-all duration-1000`} style={{ width: `${platform.value}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-card rounded-2xl border border-border p-6">
            <h3 className="font-semibold mb-4">Recent Stock Movements</h3>
            <div className="space-y-4">
              {[
                { item: 'Cotton Oversized T-Shirt (White/L)', action: 'Sale - WhatsApp', qty: -1, time: '2 mins ago' },
                { item: 'Denim Jacket (Blue/M)', action: 'WooCommerce Sync', qty: -5, time: '15 mins ago' },
                { item: 'Cargo Pants (Black/XL)', action: 'Manual Addition', qty: 20, time: '1 hour ago' },
                { item: 'Summer Dress (Floral)', action: 'Offline Sale', qty: -2, time: '3 hours ago' },
              ].map((move, i) => (
                <div key={i} className="flex items-center justify-between p-3 rounded-lg hover:bg-secondary/30 transition-colors">
                  <div>
                    <p className="text-sm font-medium">{move.item}</p>
                    <p className="text-xs text-muted-foreground">{move.action}</p>
                  </div>
                  <div className="text-right">
                    <p className={`text-sm font-bold ${move.qty > 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                      {move.qty > 0 ? '+' : ''}{move.qty}
                    </p>
                    <p className="text-[10px] text-muted-foreground">{move.time}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
};

export default Dashboard;
