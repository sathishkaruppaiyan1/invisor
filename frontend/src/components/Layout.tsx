import React from 'react';
import { LayoutDashboard, Box, ShoppingCart, History, Settings, ExternalLink, Menu, User, Table as TableIcon, ScanBarcode, Activity } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { cn } from '../utils/cn';

interface SidebarItemProps {
  icon: React.ElementType;
  label: string;
  href: string;
}

const SidebarItem: React.FC<SidebarItemProps> = ({ icon: Icon, label, href }) => {
  const location = useLocation();
  const isActive = location.pathname === href;

  return (
    <Link
      to={href}
      className={cn(
        "flex items-center gap-3 px-4 py-3 text-sm font-medium transition-all rounded-lg",
        isActive 
          ? "bg-primary/10 text-primary shadow-sm ring-1 ring-primary/20" 
          : "text-muted-foreground hover:bg-secondary hover:text-foreground"
      )}
    >
      <Icon size={20} />
      {label}
    </Link>
  );
};

const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return (
    <div className="flex h-screen bg-background text-foreground">
      {/* Sidebar */}
      <aside className="w-64 border-r border-border bg-card/50 backdrop-blur-xl hidden md:flex flex-col p-4 gap-6">
        <div className="flex items-center gap-2 px-2 py-4">
          <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
            <Box className="text-primary-foreground" size={20} />
          </div>
          <span className="text-xl font-bold tracking-tight">Invisor</span>
        </div>
        
        <nav className="flex-1 flex flex-col gap-1">
          <SidebarItem icon={LayoutDashboard} label="Dashboard" href="/" />
          <SidebarItem icon={Box} label="Products" href="/products" />
          <SidebarItem icon={ShoppingCart} label="Orders" href="/orders" />
          <SidebarItem icon={TableIcon} label="Rack Management" href="/racks" />
          <SidebarItem icon={ScanBarcode} label="Print Labels" href="/labels" />
          <SidebarItem icon={History} label="Stock History" href="/history" />
          <SidebarItem icon={Activity} label="Activity Log" href="/activity" />
          <SidebarItem icon={Settings} label="Settings" href="/settings" />
        </nav>

        <div className="mt-auto pt-6 border-t border-border">
          <div className="flex items-center gap-3 px-4 py-3 rounded-lg bg-secondary/50 border border-border">
            <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center">
              <User size={16} />
            </div>
            <div className="flex-1 overflow-hidden">
              <p className="text-sm font-medium truncate">Admin User</p>
              <p className="text-xs text-muted-foreground truncate italic">System Architect</p>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden">
        <header className="h-16 border-b border-border bg-card/50 backdrop-blur-xl flex items-center justify-between px-6">
          <div className="md:hidden">
            <Menu size={24} />
          </div>
          <div className="search-bar hidden md:flex relative w-96">
            <input 
              type="text" 
              placeholder="Search anything..." 
              className="w-full bg-secondary/50 border border-border rounded-full px-4 py-2 text-sm outline-none focus:ring-2 focus:ring-primary/20 transition-all"
            />
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 text-primary font-medium bg-primary/10 px-3 py-1.5 rounded-full text-xs">
              <div className="w-2 h-2 rounded-full bg-primary animate-pulse" />
              Live Sync Active
            </div>
            <Link to="/sync" className="text-muted-foreground hover:text-foreground">
              <ExternalLink size={20} />
            </Link>
          </div>
        </header>

        <section className="flex-1 overflow-y-auto p-6 bg-secondary/20">
          {children}
        </section>
      </main>
    </div>
  );
};

export default Layout;
