import React, { useState, useCallback } from 'react';
import { X, ShoppingBag, Search, Plus, Trash2, Smartphone, Globe, Instagram, Store, MapPin, Phone, Minus, Camera, Banknote, CreditCard, Wallet } from 'lucide-react';
import { useInventoryStore } from '../store/useInventoryStore';
import { cn } from '../utils/cn';
import BarcodeScanner from './BarcodeScanner';
import ReceiptModal, { type ReceiptOrder } from './ReceiptModal';

interface OrderModalProps {
  onClose: () => void;
}

const PAYMENT_METHODS = [
  { id: 'Cash', icon: Banknote, label: 'Cash' },
  { id: 'Card', icon: CreditCard, label: 'Card' },
  { id: 'UPI', icon: Wallet, label: 'UPI' },
];

const OrderModal: React.FC<OrderModalProps> = ({ onClose }) => {
  const { products, createOrder } = useInventoryStore();
  const [selectedItems, setSelectedItems] = useState<any[]>([]);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [source, setSource] = useState('OFFLINE');
  const [paymentMethod, setPaymentMethod] = useState('Cash');
  const [search, setSearch] = useState('');
  const [showScanner, setShowScanner] = useState(false);
  const [receiptOrder, setReceiptOrder] = useState<ReceiptOrder | null>(null);

  const addItem = (product: any) => {
    const existing = selectedItems.find(item => item.id === product.id);
    if (existing) {
      updateQuantity(product.id, 1);
    } else {
      setSelectedItems([...selectedItems, { ...product, quantity: 1 }]);
    }
  };

  const updateQuantity = (id: string, delta: number) => {
    setSelectedItems(selectedItems.map(item =>
      item.id === id ? { ...item, quantity: Math.max(1, item.quantity + delta) } : item
    ));
  };

  const removeItem = (id: string) => {
    setSelectedItems(selectedItems.filter(item => item.id !== id));
  };

  const handleBarcodeScanned = useCallback((code: string) => {
    const product = products.find(p => p.barcode === code || p.sku === code);
    if (product) {
      addItem(product);
    } else {
      setSearch(code);
    }
    setShowScanner(false);
  }, [products, selectedItems]);

  const total = selectedItems.reduce((acc, item) => acc + (item.price * item.quantity), 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedItems.length === 0 || !customerName) return;

    const orderData = {
      customerName,
      customerPhone,
      customerAddress,
      source: source as any,
      status: 'PROCESSING' as any,
      totalAmount: total,
      items: selectedItems,
    };

    const created = await createOrder(orderData);

    // Build receipt order from local state (includes paymentMethod)
    const orderNum = created?.orderNumber
      || `ORD-${Date.now().toString().slice(-6).toUpperCase()}`;

    const receipt: ReceiptOrder = {
      orderNumber: orderNum,
      customerName,
      customerPhone: customerPhone || undefined,
      customerAddress: customerAddress || undefined,
      source,
      totalAmount: total,
      items: selectedItems.map(i => ({
        name: i.name,
        sku: i.sku,
        quantity: i.quantity,
        price: i.price,
      })),
      createdAt: new Date().toISOString(),
      paymentMethod: source === 'OFFLINE' ? paymentMethod : undefined,
    };

    setReceiptOrder(receipt);
  };

  const filteredProducts = products.filter(p =>
    p.name.toLowerCase().includes(search.toLowerCase()) ||
    p.sku.toLowerCase().includes(search.toLowerCase()) ||
    (p.barcode || '').includes(search)
  ).slice(0, 6);

  // If receipt is ready, show receipt modal
  if (receiptOrder) {
    return (
      <ReceiptModal
        order={receiptOrder}
        onClose={onClose}
      />
    );
  }

  return (
    <>
      {showScanner && (
        <BarcodeScanner
          onScan={handleBarcodeScanned}
          onClose={() => setShowScanner(false)}
        />
      )}

      <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm p-4 animate-in fade-in duration-200">
        <div className="bg-card w-full max-w-5xl border border-border rounded-3xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200 flex flex-col md:flex-row h-[700px]">

          {/* Left Side: Product Selector */}
          <div className="flex-1 p-6 border-r border-border bg-secondary/10 flex flex-col gap-4">
            <div className="flex items-center gap-2">
              <ShoppingBag className="text-primary" size={24} />
              <h2 className="text-xl font-bold tracking-tight">Create Order</h2>
            </div>

            <div className="relative flex items-center gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
                <input
                  type="text"
                  placeholder="Search or scan barcode..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full bg-background border border-border rounded-xl pl-10 pr-4 py-2.5 outline-none focus:ring-2 focus:ring-primary/20 transition-all"
                />
              </div>
              <button
                onClick={() => setShowScanner(true)}
                title="Scan Barcode"
                className="p-2.5 bg-primary/10 text-primary border border-primary/20 rounded-xl hover:bg-primary/20 transition-colors shrink-0"
              >
                <Camera size={18} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-3 px-1">
              {filteredProducts.map(product => (
                <div
                  key={product.id}
                  onClick={() => addItem(product)}
                  className="p-3 bg-card border border-border rounded-xl hover:border-primary/50 cursor-pointer transition-all hover:shadow-md flex items-center justify-between group"
                >
                  <div className="flex items-center gap-3">
                    <img src={product.image} className="w-10 h-10 rounded-lg object-cover" alt="" />
                    <div>
                      <p className="text-sm font-medium">{product.name}</p>
                      <p className="text-[10px] text-muted-foreground">{product.sku} • ₹{product.price}</p>
                    </div>
                  </div>
                  <button className="p-1.5 bg-primary/10 text-primary rounded-lg opacity-0 group-hover:opacity-100 transition-all">
                    <Plus size={16} />
                  </button>
                </div>
              ))}
              {filteredProducts.length === 0 && search && (
                <p className="text-center text-muted-foreground py-8 text-sm italic">No products found for "{search}"</p>
              )}
            </div>
          </div>

          {/* Right Side: Order Summary */}
          <div className="flex-1 p-6 flex flex-col gap-4 bg-card overflow-y-auto">
            <div className="flex justify-between items-center shrink-0">
              <h3 className="font-bold flex items-center gap-2 uppercase tracking-widest text-xs text-muted-foreground">Order Summary</h3>
              <button onClick={onClose} className="p-1.5 hover:bg-secondary rounded-lg transition-colors">
                <X size={20} />
              </button>
            </div>

            <div className="space-y-4 shrink-0">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Customer</label>
                  <input
                    type="text"
                    placeholder="Customer Name"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="w-full bg-secondary/30 border border-border rounded-xl px-4 py-2 text-sm outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Phone</label>
                  <div className="relative">
                    <Phone size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                    <input
                      type="text"
                      placeholder="Mobile Number"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      className="w-full bg-secondary/30 border border-border rounded-xl pl-9 pr-4 py-2 text-sm outline-none focus:ring-1 focus:ring-primary"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Delivery Address</label>
                <div className="relative">
                  <MapPin size={14} className="absolute left-3 top-2.5 text-muted-foreground" />
                  <textarea
                    placeholder="Street, City, Zip Code..."
                    value={customerAddress}
                    onChange={(e) => setCustomerAddress(e.target.value)}
                    rows={2}
                    className="w-full bg-secondary/30 border border-border rounded-xl pl-9 pr-4 py-2 text-sm outline-none focus:ring-1 focus:ring-primary resize-none"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3 block">Sales Channel</label>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                  {[
                    { id: 'OFFLINE', icon: Store, label: 'Store' },
                    { id: 'WOOCOMMERCE', icon: Globe, label: 'Woo' },
                    { id: 'WHATSAPP', icon: Smartphone, label: 'WA' },
                    { id: 'INSTAGRAM', icon: Instagram, label: 'IG' },
                  ].map(item => (
                    <button
                      key={item.id}
                      onClick={() => setSource(item.id)}
                      className={cn(
                        "flex flex-col items-center justify-center gap-1 p-2 rounded-xl text-[10px] font-bold border transition-all",
                        source === item.id ? "bg-primary text-primary-foreground border-primary shadow-lg shadow-primary/20" : "bg-secondary/30 border-border text-muted-foreground"
                      )}
                    >
                      <item.icon size={16} />
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Payment Method — only for Store (OFFLINE) */}
              {source === 'OFFLINE' && (
                <div>
                  <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3 block">Payment Method</label>
                  <div className="grid grid-cols-3 gap-2">
                    {PAYMENT_METHODS.map(pm => (
                      <button
                        key={pm.id}
                        onClick={() => setPaymentMethod(pm.id)}
                        className={cn(
                          "flex flex-col items-center justify-center gap-1 p-2.5 rounded-xl text-[11px] font-bold border transition-all",
                          paymentMethod === pm.id
                            ? "bg-emerald-500 text-white border-emerald-500 shadow-lg shadow-emerald-500/20"
                            : "bg-secondary/30 border-border text-muted-foreground hover:border-emerald-300"
                        )}
                      >
                        <pm.icon size={16} />
                        {pm.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Cart items */}
            <div className="flex-1 overflow-y-auto space-y-2 py-4 px-2 -mx-2 bg-secondary/10 rounded-2xl border border-border/50 min-h-[80px]">
              {selectedItems.map(item => (
                <div key={item.id} className="flex items-center gap-3 p-3 bg-card border border-border rounded-xl animate-in slide-in-from-right-4 duration-200">
                  <img src={item.image} className="w-10 h-10 rounded-lg object-cover" alt="" />
                  <div className="flex-1">
                    <p className="text-xs font-bold truncate">{item.name}</p>
                    <p className="text-[10px] text-muted-foreground">₹{item.price}</p>
                  </div>
                  <div className="flex items-center gap-2 bg-secondary/50 rounded-lg p-1 border border-border">
                    <button onClick={() => updateQuantity(item.id, -1)} className="p-1 hover:bg-white rounded transition-colors shadow-sm"><Minus size={12} /></button>
                    <span className="text-xs font-black min-w-[20px] text-center">{item.quantity}</span>
                    <button onClick={() => updateQuantity(item.id, 1)} className="p-1 hover:bg-white rounded transition-colors shadow-sm"><Plus size={12} /></button>
                  </div>
                  <div className="text-right min-w-[60px]">
                    <p className="text-xs font-black">₹{(item.quantity * item.price).toFixed(2)}</p>
                  </div>
                  <button onClick={() => removeItem(item.id)} className="p-2 text-muted-foreground hover:text-rose-500">
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
              {selectedItems.length === 0 && <p className="text-center text-muted-foreground py-8 text-sm italic">No items added yet</p>}
            </div>

            <div className="pt-2 shrink-0">
              <div className="flex justify-between items-end mb-4 px-2">
                <span className="text-xs text-muted-foreground font-bold uppercase">Total Order Value</span>
                <span className="text-3xl font-black text-primary">₹{total.toFixed(2)}</span>
              </div>
              <button
                onClick={handleSubmit}
                disabled={selectedItems.length === 0 || !customerName}
                className="w-full bg-primary text-primary-foreground font-black py-4 rounded-2xl shadow-xl shadow-primary/30 hover:opacity-90 transition-all active:scale-[0.98] disabled:opacity-50 disabled:scale-100 uppercase tracking-widest"
              >
                Complete Order
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default OrderModal;
