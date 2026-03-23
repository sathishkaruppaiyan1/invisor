import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { X, RefreshCcw, TrendingUp, TrendingDown } from 'lucide-react';
import { useInventoryStore } from '../store/useInventoryStore';
import type { Product } from '../store/useInventoryStore';

const adjustmentSchema = z.object({
  amount: z.coerce.number().min(1, 'Amount must be at least 1'),
  type: z.enum(['ADD', 'REDUCE']),
  reason: z.string().min(3, 'Reason is required'),
});

interface StockAdjustmentModalProps {
  product: Product;
  onClose: () => void;
}

const StockAdjustmentModal: React.FC<StockAdjustmentModalProps> = ({ product, onClose }) => {
  const updateStock = useInventoryStore((state) => state.updateStock);
  
  const { register, handleSubmit, watch, formState: { errors } } = useForm({
    resolver: zodResolver(adjustmentSchema),
    defaultValues: { type: 'ADD' as const, amount: 1, reason: 'Stock correction' }
  });

  const type = watch('type');

  const onSubmit = async (data: any) => {
    const finalAmount = data.type === 'ADD' ? data.amount : -data.amount;
    await updateStock(product.id, finalAmount, data.reason);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="bg-card w-full max-w-md border border-border rounded-2xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
        <div className="p-6 border-b border-border flex items-center justify-between bg-secondary/30">
          <div className="flex items-center gap-2">
            <RefreshCcw className="text-primary" size={24} />
            <h2 className="text-xl font-bold tracking-tight">Adjust Stock</h2>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-secondary rounded-xl transition-colors">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="p-6 space-y-4">
          <div className="bg-secondary/20 p-4 rounded-xl border border-border flex items-center gap-3">
             <img src={product.image} className="w-12 h-12 rounded-lg object-cover" alt="" />
             <div>
               <p className="text-sm font-bold">{product.name}</p>
               <p className="text-xs text-muted-foreground">Current Stock: <span className="font-bold text-foreground">{product.stockQuantity}</span></p>
             </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <label className={cn(
              "flex items-center justify-center gap-2 p-3 rounded-xl border-2 cursor-pointer transition-all",
              type === 'ADD' ? "border-emerald-500 bg-emerald-500/10 text-emerald-600" : "border-transparent bg-secondary/50"
            )}>
              <input type="radio" value="ADD" {...register('type')} className="hidden" />
              <TrendingUp size={18} />
              <span className="font-bold text-sm">Add</span>
            </label>
            <label className={cn(
              "flex items-center justify-center gap-2 p-3 rounded-xl border-2 cursor-pointer transition-all",
              type === 'REDUCE' ? "border-rose-500 bg-rose-500/10 text-rose-600" : "border-transparent bg-secondary/50"
            )}>
              <input type="radio" value="REDUCE" {...register('type')} className="hidden" />
              <TrendingDown size={18} />
              <span className="font-bold text-sm">Reduce</span>
            </label>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Quantity</label>
            <input 
              type="number"
              {...register('amount')}
              className="w-full bg-secondary/50 border border-border rounded-xl px-4 py-2.5 outline-none focus:ring-2 focus:ring-primary/20 transition-all font-bold text-lg"
            />
            {errors.amount && <p className="text-xs text-rose-500">{errors.amount.message as string}</p>}
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Reason / Note</label>
            <input 
              {...register('reason')}
              className="w-full bg-secondary/50 border border-border rounded-xl px-4 py-2.5 outline-none focus:ring-2 focus:ring-primary/20 transition-all"
              placeholder="e.g. Received new shipment"
            />
          </div>

          <div className="pt-4 flex gap-3">
            <button 
              type="submit"
              className={cn(
                "flex-1 text-white font-bold py-4 rounded-xl shadow-lg transition-all active:scale-[0.98]",
                type === 'ADD' ? "bg-emerald-500 shadow-emerald-500/20" : "bg-rose-500 shadow-rose-500/20"
              )}
            >
              Confirm Adjustment
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// Utility cn function if needed or import
function cn(...classes: any[]) {
  return classes.filter(Boolean).join(' ');
}

export default StockAdjustmentModal;
