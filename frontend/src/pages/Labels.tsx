import React, { useState } from 'react';
import Layout from '../components/Layout';
import { Printer, Search, CheckCircle2, ChevronRight, LayoutGrid, CheckCircle } from 'lucide-react';
import { useInventoryStore } from '../store/useInventoryStore';
import { useAuthStore } from '../store/auth.store';
import { supabase } from '../lib/supabase';
import { cn } from '../utils/cn';

const Labels: React.FC = () => {
  const { products, refreshHistory } = useInventoryStore();
  const { user } = useAuthStore();

  const [selected, setSelected] = useState<string[]>([]);
  const [search, setSearch] = useState('');
  const [printQty, setPrintQty] = useState<Record<string, number>>({});
  const [generating, setGenerating] = useState(false);
  const [generated, setGenerated] = useState(false);

  const toggleSelect = (id: string) => {
    setSelected(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  const updateQty = (id: string, qty: number) => {
    setPrintQty(prev => ({ ...prev, [id]: Math.max(1, qty) }));
  };

  const filtered = products.filter(p =>
    p.name.toLowerCase().includes(search.toLowerCase()) ||
    p.sku.toLowerCase().includes(search.toLowerCase())
  );

  // Generate PDF labels and log to StockHistory
  const handleGenerateLabels = async () => {
    if (selected.length === 0) return;
    setGenerating(true);
    setGenerated(false);

    try {
      const staffName = user?.name || 'Unknown';

      // Log each selected product's label print to StockHistory
      const logPromises = selected.map(async (id) => {
        const product = products.find(p => p.id === id);
        if (!product) return;
        const qty = printQty[id] || 1;

        await supabase.from('StockHistory').insert({
          productId: product.id,
          actionType: 'LABEL_PRINTED',
          quantityChange: qty,
          staffName,
          source: 'OFFLINE',
          notes: `Printed ${qty} label${qty !== 1 ? 's' : ''} for ${product.name}`,
        });
      });

      await Promise.all(logPromises);
      await refreshHistory();

      // Open print dialog (browser prints the current page)
      // In a real implementation this would generate a PDF with barcode library
      window.print();
      setGenerated(true);
    } catch (e: any) {
      console.error('Label generation error:', e);
    } finally {
      setGenerating(false);
    }
  };

  const totalLabelCount = selected.reduce((sum, id) => sum + (printQty[id] || 1), 0);

  return (
    <Layout>
      <div className="flex flex-col gap-8">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-white">Barcode Label Center</h1>
            <p className="text-muted-foreground mt-1 text-white/60">Select products to generate and print industrial barcode sheets.</p>
          </div>
          <button
            onClick={handleGenerateLabels}
            disabled={selected.length === 0 || generating}
            className="bg-primary text-primary-foreground px-8 py-3 rounded-2xl flex items-center gap-2 hover:bg-primary/90 transition-all shadow-xl shadow-primary/30 disabled:opacity-50 font-black scale-110"
          >
            {generated ? <CheckCircle size={20} /> : <Printer size={20} className={generating ? 'animate-pulse' : ''} />}
            {generating
              ? 'Generating…'
              : generated
                ? `Printed ${totalLabelCount} Labels ✓`
                : `Generate PDF for ${selected.length} Item${selected.length !== 1 ? 's' : ''}`}
          </button>
        </div>

        {generated && (
          <div className="flex items-center gap-2 bg-emerald-50 text-emerald-700 rounded-2xl px-4 py-3 text-sm font-medium">
            <CheckCircle size={16} />
            Label print job logged to Stock History. {totalLabelCount} labels for {selected.length} product{selected.length !== 1 ? 's' : ''}.
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Product Library */}
          <div className="lg:col-span-3 space-y-6">
            <div className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" size={20} />
              <input
                placeholder="Search inventory for labels..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full bg-card border border-border rounded-2xl pl-12 pr-6 py-4 outline-none focus:ring-2 focus:ring-primary/20 transition-all shadow-sm"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filtered.map(product => (
                <div
                  key={product.id}
                  onClick={() => toggleSelect(product.id)}
                  className={cn(
                    "p-4 rounded-2xl border-2 transition-all cursor-pointer flex items-center gap-4 bg-card",
                    selected.includes(product.id) ? "border-primary bg-primary/5 shadow-md scale-[1.02]" : "border-border hover:border-border-foreground"
                  )}
                >
                  <div className="relative">
                    <img
                      src={product.image || ''}
                      className="w-16 h-16 rounded-xl object-cover bg-secondary"
                      alt=""
                      onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
                    />
                    {selected.includes(product.id) && (
                      <div className="absolute -top-2 -right-2 bg-primary text-white rounded-full p-1 border-2 border-background">
                        <CheckCircle2 size={12} />
                      </div>
                    )}
                  </div>
                  <div className="flex-1">
                    <p className="font-bold text-sm">{product.name}</p>
                    <p className="text-xs text-muted-foreground font-mono">{product.barcode} | {product.sku}</p>
                    <div className="mt-2 flex items-center gap-2">
                      <span className="px-2 py-0.5 bg-secondary text-[10px] rounded-md font-bold uppercase tracking-wider">{product.rack?.name || 'STOCK'}</span>
                    </div>
                  </div>
                  <ChevronRight size={16} className="text-muted-foreground" />
                </div>
              ))}
              {filtered.length === 0 && (
                <p className="col-span-2 text-center py-12 text-muted-foreground text-sm">No products found</p>
              )}
            </div>
          </div>

          {/* Configuration Panel */}
          <div className="space-y-6">
            <aside className="bg-card border border-border rounded-2xl p-6 h-fit sticky top-6">
              <h3 className="font-black text-sm uppercase tracking-widest mb-6 flex items-center gap-2">
                <LayoutGrid size={18} className="text-primary" />
                Sheet Config
              </h3>

              <div className="space-y-8">
                <div className="space-y-3">
                  <p className="text-xs font-bold text-muted-foreground uppercase">Selected Items</p>
                  <div className="space-y-3 max-h-[300px] overflow-y-auto pr-2">
                    {selected.map(id => {
                      const p = products.find(x => x.id === id);
                      if (!p) return null;
                      return (
                        <div key={id} className="flex items-center justify-between gap-3 animate-in fade-in slide-in-from-right-4">
                          <span className="text-xs truncate flex-1 font-medium">{p.name}</span>
                          <input
                            type="number"
                            value={printQty[id] || 1}
                            onChange={(e) => updateQty(id, parseInt(e.target.value) || 1)}
                            onClick={(e) => e.stopPropagation()}
                            className="w-14 bg-secondary border border-border rounded-lg px-2 py-1 text-xs text-center font-bold"
                          />
                        </div>
                      );
                    })}
                    {selected.length === 0 && (
                      <p className="text-xs text-muted-foreground italic text-center py-4">No items selected</p>
                    )}
                  </div>
                  {selected.length > 0 && (
                    <p className="text-xs font-bold text-primary">
                      Total: {totalLabelCount} label{totalLabelCount !== 1 ? 's' : ''}
                    </p>
                  )}
                </div>

                <div className="space-y-4 pt-6 border-t border-border">
                  <p className="text-xs font-bold text-muted-foreground uppercase">Page Settings</p>
                  <div className="grid grid-cols-1 gap-2">
                    {['A4 - 24 Labels (70x37mm)', 'A4 - 65 Labels (38.1x21.2mm)', 'Direct Thermal (50x25mm)'].map((size, i) => (
                      <button key={i} className={cn(
                        "text-left p-3 rounded-xl border text-xs font-medium transition-all",
                        i === 0 ? "border-primary bg-primary/5 text-primary" : "border-border bg-card hover:bg-secondary"
                      )}>
                        {size}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </aside>
          </div>
        </div>
      </div>
    </Layout>
  );
};

export default Labels;
