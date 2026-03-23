import React, { useState, useCallback } from 'react';
import Layout from '../components/Layout';
import { Plus, Search, Filter, MoreVertical, LayoutGrid, List, Trash2, RefreshCcw, Camera } from 'lucide-react';
import { cn } from '../utils/cn';
import { useInventoryStore } from '../store/useInventoryStore';
import type { Product } from '../store/useInventoryStore';
import ProductModal from '../components/ProductModal';
import StockAdjustmentModal from '../components/StockAdjustmentModal';
import BarcodeScanner from '../components/BarcodeScanner';

const Products: React.FC = () => {
  const { products, deleteProduct } = useInventoryStore();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [adjustingProduct, setAdjustingProduct] = useState<Product | null>(null);
  const [search, setSearch] = useState('');
  const [showScanner, setShowScanner] = useState(false);

  const handleBarcodeScanned = useCallback((code: string) => {
    setSearch(code);
    setShowScanner(false);
  }, []);

  const filteredProducts = (products || []).filter(p => !p ? false : 
    (p.name || '').toLowerCase().includes(search.toLowerCase()) ||
    (p.sku || '').toLowerCase().includes(search.toLowerCase()) ||
    (p.barcode || '').includes(search)
  );

  return (
    <Layout>
      {isModalOpen && <ProductModal onClose={() => setIsModalOpen(false)} />}
      {adjustingProduct && (
        <StockAdjustmentModal 
          product={adjustingProduct} 
          onClose={() => setAdjustingProduct(null)} 
        />
      )}
      
      {showScanner && (
        <BarcodeScanner
          onScan={handleBarcodeScanned}
          onClose={() => setShowScanner(false)}
        />
      )}

      <div className="flex flex-col gap-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Products</h1>
            <p className="text-muted-foreground mt-1">Manage your clothing inventory and rack locations.</p>
          </div>
          <button
            onClick={() => setIsModalOpen(true)}
            className="bg-primary text-primary-foreground px-4 py-2 rounded-xl flex items-center gap-2 hover:bg-primary/90 transition-all shadow-lg shadow-primary/20 shadow-primary/20"
          >
            <Plus size={20} />
            Add Product
          </button>
        </div>

        <div className="flex items-center justify-between gap-4 bg-card p-4 rounded-xl border border-border">
          <div className="flex-1 relative flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
              <input
                type="text"
                placeholder="Search SKU, Name, or Barcode..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full bg-secondary/50 border border-border rounded-lg pl-10 pr-4 py-2 text-sm outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>
            <button
              onClick={() => setShowScanner(true)}
              title="Scan Barcode"
              className="p-2 bg-primary/10 text-primary border border-primary/20 rounded-lg hover:bg-primary/20 transition-colors shrink-0"
            >
              <Camera size={18} />
            </button>
          </div>
          <div className="flex items-center gap-2">
            <button className="p-2 rounded-lg border border-border hover:bg-secondary transition-colors">
              <Filter size={18} />
            </button>
            <div className="h-4 w-[1px] bg-border mx-2" />
            <button className="p-2 rounded-lg bg-secondary text-primary">
              <List size={18} />
            </button>
            <button className="p-2 rounded-lg hover:bg-secondary text-muted-foreground transition-colors">
              <LayoutGrid size={18} />
            </button>
          </div>
        </div>

        <div className="bg-card border border-border rounded-2xl overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead className="bg-secondary/50 border-b border-border">
              <tr>
                <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Product</th>
                <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wider text-muted-foreground">SKU / Barcode</th>
                <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Rack</th>
                <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Stock</th>
                <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Price</th>
                <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wider text-muted-foreground"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filteredProducts.map((product) => (
                <tr key={product.id} className="hover:bg-secondary/20 transition-colors group">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <img src={product.image} alt="" className="w-10 h-10 rounded-lg object-cover" />
                      <div>
                        <p className="text-sm font-medium">{product.name}</p>
                        <p className="text-[10px] text-muted-foreground">
                          By {product.createdByName || 'Unknown'} | Updated by {product.updatedByName || product.createdByName || 'Unknown'}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <p className="text-xs font-mono">{product.sku}</p>
                    <p className="text-[10px] text-muted-foreground">{product.barcode}</p>
                  </td>
                  <td className="px-6 py-4">
                    <span className="px-2 py-1 rounded-md bg-secondary border border-border text-[10px] font-medium tracking-wider">
                      {product.rack?.name || 'Unassigned'}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex flex-col gap-1">
                      <p className={cn("text-sm font-bold", (product.stockQuantity || 0) < 10 ? "text-rose-500" : "text-foreground")}>
                        {product.stockQuantity || 0}
                      </p>
                      <div className="w-16 bg-secondary h-1 rounded-full overflow-hidden">
                        <div className={cn("h-full", (product.stockQuantity || 0) < 10 ? "bg-rose-500" : "bg-emerald-500")} style={{ width: `${Math.min(product.stockQuantity || 0, 100)}%` }} />
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm font-medium">
                    ${(product.price || 0).toFixed(2)}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-all">
                      <button 
                        onClick={() => setAdjustingProduct(product)}
                        className="p-2 text-muted-foreground hover:text-primary transition-colors"
                        title="Adjust Stock"
                      >
                        <RefreshCcw size={16} />
                      </button>
                      <button onClick={() => deleteProduct(product.id)} className="p-2 text-muted-foreground hover:text-rose-500 transition-colors">
                        <Trash2 size={16} />
                      </button>
                      <button className="p-2 text-muted-foreground hover:text-foreground transition-colors">
                        <MoreVertical size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </Layout>
  );
};

export default Products;
