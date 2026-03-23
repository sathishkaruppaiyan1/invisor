import React from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { X, Package, ScanBarcode, Plus, Trash2, ImageIcon, Upload, Loader2 } from 'lucide-react';
import { useInventoryStore } from '../store/useInventoryStore';
import { cn } from '../utils/cn';

const variationSchema = z.object({
  variant: z.string().min(1, 'Title required'),
  sku: z.string().min(1, 'SKU required'),
  barcode: z.string().min(1, 'Barcode required'),
  price: z.coerce.number().min(0),
  stockQuantity: z.coerce.number().min(0),
  image: z.string().optional(),
});

const productSchema = z.object({
  name: z.string().min(2, 'Name is too short'),
  sku: z.string().min(2, 'SKU is required'),
  barcode: z.string().min(2, 'Barcode is required'),
  price: z.coerce.number().min(0),
  stockQuantity: z.coerce.number().min(0),
  rack: z.string().optional(),
  image: z.string().optional(),
  hasVariations: z.boolean().default(false),
  variations: z.array(variationSchema).optional(),
});

interface ProductModalProps { onClose: () => void; }

// Tiny reusable image preview
const ImagePreview: React.FC<{ src?: string; size?: number }> = ({ src, size = 48 }) => (
  <div
    style={{ width: size, height: size, minWidth: size }}
    className="rounded-xl border border-border bg-secondary/50 overflow-hidden flex items-center justify-center"
  >
    {src ? (
      <img src={src} alt="preview" className="w-full h-full object-cover" onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />
    ) : (
      <ImageIcon size={size * 0.4} className="text-muted-foreground/40" />
    )}
  </div>
);

const ProductModal: React.FC<ProductModalProps> = ({ onClose }) => {
  const addProduct = useInventoryStore((s) => s.addProduct);
  const addProducts = useInventoryStore((s) => s.addProducts);
  const uploadProductImage = useInventoryStore((s) => s.uploadProductImage);

  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState('');
  const [imageUploading, setImageUploading] = React.useState(false);
  // Track per-variation upload states by index
  const [varImageUploading, setVarImageUploading] = React.useState<Record<number, boolean>>({});

  const { register, handleSubmit, control, watch, setValue } = useForm({
    resolver: zodResolver(productSchema),
    defaultValues: { hasVariations: false, variations: [], price: 0, stockQuantity: 0 },
  });

  const { fields, append, remove } = useFieldArray({ control, name: 'variations' });
  const isVariationEnabled = watch('hasVariations');
  const watchedImage = watch('image');
  const watchedVariations = watch('variations');

  // Upload handler for simple product image
  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageUploading(true);
    try {
      const url = await uploadProductImage(file);
      setValue('image', url);
    } catch (err: any) {
      setError(err?.message || 'Image upload failed');
    } finally {
      setImageUploading(false);
      // Reset input so same file can be re-selected
      e.target.value = '';
    }
  };

  // Upload handler for a specific variation image
  const handleVarImageUpload = async (index: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setVarImageUploading((prev) => ({ ...prev, [index]: true }));
    try {
      const url = await uploadProductImage(file);
      setValue(`variations.${index}.image`, url);
    } catch (err: any) {
      setError(err?.message || 'Image upload failed');
    } finally {
      setVarImageUploading((prev) => ({ ...prev, [index]: false }));
      e.target.value = '';
    }
  };

  const onSubmit = async (data: any) => {
    setLoading(true);
    setError('');
    try {
      if (!data.hasVariations) {
        // Simple product
        await addProduct({
          ...data,
          rack: data.rack ? { name: data.rack } : undefined,
          image: data.image || null,
        });
      } else {
        // One DB row per variation
        if (!data.variations?.length) throw new Error('Add at least one variation.');
        const rows = data.variations.map((v: any) => ({
          name: `${data.name} - ${v.variant}`,
          sku: v.sku,
          barcode: v.barcode,
          price: Number(v.price ?? 0),
          costPrice: 0,
          stockQuantity: Number(v.stockQuantity ?? 0),
          rackLocation: data.rack || null,
          image: v.image || null,
        }));
        await addProducts(rows);
      }
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Failed to create product.');
    } finally {
      setLoading(false);
    }
  };

  const isSubmitting = loading || imageUploading || Object.values(varImageUploading).some(Boolean);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="bg-card w-full max-w-2xl border border-border rounded-2xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200 flex flex-col max-h-[90vh]">

        {/* Header */}
        <div className="p-6 border-b border-border flex items-center justify-between bg-secondary/30">
          <div className="flex items-center gap-2">
            <Package className="text-primary" size={24} />
            <h2 className="text-xl font-bold tracking-tight">Add New Product</h2>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-secondary rounded-xl transition-colors"><X size={20} /></button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="p-6 space-y-6 overflow-y-auto">

          {/* ── Simple product fields ── */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Left col */}
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Product Name</label>
                <input {...register('name')} placeholder="e.g. Cotton Blue Shirt"
                  className="w-full bg-secondary/50 border border-border rounded-xl px-4 py-2.5 outline-none focus:ring-2 focus:ring-primary/20 transition-all font-medium" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Price (₹)</label>
                  <input type="number" step="0.01" {...register('price')}
                    className="w-full bg-secondary/50 border border-border rounded-xl px-4 py-2.5 outline-none focus:ring-2 focus:ring-primary/20 transition-all" />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Rack</label>
                  <input {...register('rack')} placeholder="R1-A"
                    className="w-full bg-secondary/50 border border-border rounded-xl px-4 py-2.5 outline-none focus:ring-2 focus:ring-primary/20 transition-all" />
                </div>
              </div>

              {/* Image URL + Upload */}
              {!isVariationEnabled && (
                <div className="space-y-2">
                  <label className="text-sm font-medium">Product Image</label>
                  <div className="flex gap-2 items-center">
                    <ImagePreview src={watchedImage} />
                    <div className="flex-1 flex gap-1.5">
                      <input {...register('image')} placeholder="https://... or upload →"
                        className="flex-1 min-w-0 bg-secondary/50 border border-border rounded-xl px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-primary/20 transition-all" />
                      <label
                        className={cn(
                          'cursor-pointer flex items-center gap-1 px-3 py-2.5 rounded-xl border border-dashed text-xs font-bold whitespace-nowrap transition-all',
                          imageUploading
                            ? 'border-primary/40 text-primary/60 cursor-wait'
                            : 'border-primary/40 text-primary hover:bg-primary/10 hover:border-primary'
                        )}
                      >
                        {imageUploading
                          ? <Loader2 size={12} className="animate-spin" />
                          : <Upload size={12} />
                        }
                        {imageUploading ? 'Uploading…' : 'Upload'}
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          disabled={imageUploading}
                          onChange={handleImageUpload}
                        />
                      </label>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Right col */}
            <div className="space-y-4">
              {!isVariationEnabled ? (
                <>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">SKU</label>
                    <input {...register('sku')}
                      className="w-full bg-secondary/50 border border-border rounded-xl px-4 py-2.5 outline-none focus:ring-2 focus:ring-primary/20 transition-all" />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Barcode / EAN</label>
                    <input {...register('barcode')}
                      className="w-full bg-secondary/50 border border-border rounded-xl px-4 py-2.5 outline-none focus:ring-2 focus:ring-primary/20 transition-all" />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Stock Qty</label>
                    <input type="number" {...register('stockQuantity')}
                      className="w-full bg-secondary/50 border border-border rounded-xl px-4 py-2.5 outline-none focus:ring-2 focus:ring-primary/20 transition-all" />
                  </div>
                </>
              ) : (
                <div className="h-full flex flex-col items-center justify-center p-6 border-2 border-dashed border-primary/20 rounded-2xl bg-primary/5 text-center">
                  <ScanBarcode className="text-primary mb-2" size={32} />
                  <p className="text-sm font-bold text-primary">Variations Enabled</p>
                  <p className="text-xs text-muted-foreground">Each variation is a separate stock entry</p>
                </div>
              )}
            </div>
          </div>

          {/* ── Variations toggle ── */}
          <div className="space-y-4">
            <div className="flex items-center justify-between p-4 bg-secondary/50 rounded-2xl border border-border">
              <div className="flex items-center gap-3">
                <div className={cn('w-10 h-6 border rounded-full relative transition-all cursor-pointer', isVariationEnabled ? 'bg-primary border-primary' : 'bg-card border-border')}>
                  <input type="checkbox" {...register('hasVariations')} className="absolute inset-0 opacity-0 cursor-pointer z-10" />
                  <div className={cn('absolute top-1 w-4 h-4 rounded-full bg-white shadow-sm transition-all', isVariationEnabled ? 'left-5' : 'left-1')} />
                </div>
                <span className="text-sm font-bold">Product has variations (Size, Color, etc.)</span>
              </div>
            </div>

            {/* ── Variation rows ── */}
            {isVariationEnabled && (
              <div className="space-y-4 animate-in fade-in slide-in-from-top-2 duration-300">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-black uppercase tracking-widest text-muted-foreground">Variant List</h3>
                  <button type="button"
                    onClick={() => append({ variant: '', sku: '', barcode: '', price: 0, stockQuantity: 0, image: '' })}
                    className="flex items-center gap-1.5 text-xs font-bold text-primary bg-primary/10 px-3 py-1.5 rounded-lg hover:bg-primary/20 transition-all">
                    <Plus size={14} /> Add Variant
                  </button>
                </div>

                <div className="space-y-3">
                  {fields.map((field, index) => {
                    const varImg = watchedVariations?.[index]?.image;
                    const isVarUploading = varImageUploading[index] ?? false;
                    return (
                      <div key={field.id} className="p-4 bg-card border border-border rounded-2xl space-y-3 relative group hover:border-primary/30 transition-all shadow-sm">
                        <button type="button" onClick={() => remove(index)}
                          className="absolute top-3 right-3 p-1.5 text-muted-foreground hover:text-rose-500 hover:bg-rose-50 rounded-xl transition-all opacity-0 group-hover:opacity-100">
                          <Trash2 size={14} />
                        </button>

                        {/* Row 1: Title · SKU · Barcode */}
                        <div className="grid grid-cols-3 gap-3">
                          <div className="space-y-1">
                            <label className="text-[10px] font-black uppercase text-muted-foreground">Title</label>
                            <input {...register(`variations.${index}.variant`)} placeholder="Red / L"
                              className="w-full bg-secondary/50 border border-border rounded-lg px-3 py-1.5 text-xs outline-none focus:ring-2 focus:ring-primary/20" />
                          </div>
                          <div className="space-y-1">
                            <label className="text-[10px] font-black uppercase text-muted-foreground">SKU</label>
                            <input {...register(`variations.${index}.sku`)}
                              className="w-full bg-secondary/50 border border-border rounded-lg px-3 py-1.5 text-xs outline-none focus:ring-2 focus:ring-primary/20" />
                          </div>
                          <div className="space-y-1">
                            <label className="text-[10px] font-black uppercase text-muted-foreground">Barcode</label>
                            <input {...register(`variations.${index}.barcode`)}
                              className="w-full bg-secondary/50 border border-border rounded-lg px-3 py-1.5 text-xs outline-none focus:ring-2 focus:ring-primary/20" />
                          </div>
                        </div>

                        {/* Row 2: Price · Stock · Image */}
                        <div className="grid grid-cols-3 gap-3 items-end">
                          <div className="space-y-1">
                            <label className="text-[10px] font-black uppercase text-muted-foreground">Price (₹)</label>
                            <input type="number" step="0.01" {...register(`variations.${index}.price`)}
                              className="w-full bg-secondary/50 border border-border rounded-lg px-3 py-1.5 text-xs outline-none focus:ring-2 focus:ring-primary/20" />
                          </div>
                          <div className="space-y-1">
                            <label className="text-[10px] font-black uppercase text-muted-foreground">Stock Qty</label>
                            <input type="number" {...register(`variations.${index}.stockQuantity`)}
                              className="w-full bg-secondary/50 border border-border rounded-lg px-3 py-1.5 text-xs outline-none focus:ring-2 focus:ring-primary/20" />
                          </div>
                          <div className="space-y-1">
                            <label className="text-[10px] font-black uppercase text-muted-foreground">Image</label>
                            <div className="flex gap-1 items-center">
                              <ImagePreview src={varImg} size={28} />
                              <input {...register(`variations.${index}.image`)} placeholder="https://..."
                                className="flex-1 min-w-0 bg-secondary/50 border border-border rounded-lg px-2 py-1.5 text-xs outline-none focus:ring-2 focus:ring-primary/20" />
                              <label
                                className={cn(
                                  'cursor-pointer flex items-center gap-0.5 px-2 py-1.5 rounded-lg border border-dashed text-[10px] font-bold whitespace-nowrap transition-all',
                                  isVarUploading
                                    ? 'border-primary/40 text-primary/60 cursor-wait'
                                    : 'border-primary/40 text-primary hover:bg-primary/10'
                                )}
                              >
                                {isVarUploading
                                  ? <Loader2 size={10} className="animate-spin" />
                                  : <Upload size={10} />
                                }
                                <input
                                  type="file"
                                  accept="image/*"
                                  className="hidden"
                                  disabled={isVarUploading}
                                  onChange={(e) => handleVarImageUpload(index, e)}
                                />
                              </label>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                  {fields.length === 0 && (
                    <p className="text-center py-8 text-xs text-muted-foreground italic border-2 border-dashed border-border rounded-2xl">
                      No variations added yet. Click "Add Variant" to start.
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>

          {error && <p className="text-sm text-rose-500 font-medium">{error}</p>}
        </form>

        {/* Footer */}
        <div className="p-6 border-t border-border bg-secondary/30 flex gap-3">
          <button type="button" onClick={onClose}
            className="flex-1 bg-secondary text-secondary-foreground font-semibold py-3.5 rounded-xl border border-border hover:bg-secondary/80 transition-all">
            Cancel
          </button>
          <button onClick={handleSubmit(onSubmit)} disabled={isSubmitting}
            className="flex-1 bg-primary text-primary-foreground font-black py-3.5 rounded-xl shadow-xl shadow-primary/30 hover:opacity-90 transition-all active:scale-[0.98] disabled:opacity-60 flex items-center justify-center gap-2">
            {loading && <Loader2 size={16} className="animate-spin" />}
            {imageUploading || Object.values(varImageUploading).some(Boolean)
              ? 'Uploading image…'
              : loading ? 'Creating…' : 'Create Product'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ProductModal;
