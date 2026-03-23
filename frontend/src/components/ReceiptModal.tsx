import React, { useState } from 'react';
import { X, Printer, Receipt, FileText, Package } from 'lucide-react';
import { cn } from '../utils/cn';
import { useAuthStore } from '../store/auth.store';
import BarcodeImage, { generateBarcodeSVG } from './BarcodeImage';

type Template = 'store-bill' | 'a4-invoice' | 'shipping-label';

export interface ReceiptOrder {
  orderNumber: string;
  customerName: string;
  customerPhone?: string;
  customerAddress?: string;
  source: string;
  totalAmount: number;
  items: Array<{ name?: string; sku?: string; quantity: number; price: number | string }>;
  createdAt: string;
  paymentMethod?: string;
}

interface ReceiptModalProps {
  order: ReceiptOrder;
  onClose: () => void;
}

const STORE_NAME = 'Invisor Store';
const STORE_ADDRESS = '123 Main Street, City - 600001';
const STORE_PHONE = '+91 98765 43210';
const STORE_GST = 'GSTIN: 33AAAAA0000A1Z5';

const formatCurrency = (amount: number) =>
  `&#8377;${amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`;

/* ── Store Bill HTML (thermal 80mm) ─────────────────────────────── */
function storeBillHTML(order: ReceiptOrder, staffName: string, barcodeSVG: string): string {
  const date = new Date(order.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  const time = new Date(order.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
  const subtotal = order.items.reduce((s, i) => s + parseFloat(String(i.price)) * i.quantity, 0);
  const rows = order.items.map(i => {
    const amt = parseFloat(String(i.price)) * i.quantity;
    const name = (i.name || i.sku || 'Item').substring(0, 20);
    return `<tr>
      <td style="padding:2px 0;font-size:11px;">${name}</td>
      <td style="padding:2px 0;font-size:11px;text-align:center;">${i.quantity}</td>
      <td style="padding:2px 0;font-size:11px;text-align:right;">${formatCurrency(parseFloat(String(i.price)))}</td>
      <td style="padding:2px 0;font-size:11px;text-align:right;">${formatCurrency(amt)}</td>
    </tr>`;
  }).join('');

  return `<style>
    @page { size: 80mm auto; margin: 4mm; }
    body { font-family: 'Courier New', monospace; font-size: 12px; width: 72mm; margin: 0 auto; }
    .divider { border-top: 1px dashed #000; margin: 6px 0; }
    .center { text-align: center; }
    table { width: 100%; border-collapse: collapse; }
    th { font-size: 10px; text-transform: uppercase; border-bottom: 1px dashed #000; padding-bottom: 4px; }
  </style>
  <div class="center" style="margin-bottom:4px;">
    <div style="font-size:16px;font-weight:bold;">${STORE_NAME}</div>
    <div style="font-size:10px;">${STORE_ADDRESS}</div>
    <div style="font-size:10px;">Ph: ${STORE_PHONE}</div>
    <div style="font-size:10px;">${STORE_GST}</div>
  </div>
  <div class="divider"></div>
  <div style="font-size:11px;"><b>Order:</b> #${order.orderNumber}</div>
  <div style="font-size:11px;"><b>Date:</b> ${date} ${time}</div>
  <div style="font-size:11px;"><b>Customer:</b> ${order.customerName}</div>
  ${order.customerPhone ? `<div style="font-size:11px;"><b>Phone:</b> ${order.customerPhone}</div>` : ''}
  ${order.customerAddress ? `<div style="font-size:11px;"><b>Address:</b> ${order.customerAddress}</div>` : ''}
  <div class="divider"></div>
  <table>
    <thead>
      <tr>
        <th style="text-align:left;">Item</th>
        <th style="text-align:center;">Qty</th>
        <th style="text-align:right;">Rate</th>
        <th style="text-align:right;">Amt</th>
      </tr>
    </thead>
    <tbody>${rows}</tbody>
  </table>
  <div class="divider"></div>
  <table>
    <tr><td style="font-size:11px;">Subtotal</td><td style="text-align:right;font-size:11px;">${formatCurrency(subtotal)}</td></tr>
    <tr><td style="font-size:13px;font-weight:bold;">TOTAL</td><td style="text-align:right;font-size:13px;font-weight:bold;">${formatCurrency(order.totalAmount)}</td></tr>
    ${order.paymentMethod ? `<tr><td style="font-size:11px;">Payment</td><td style="text-align:right;font-size:11px;">${order.paymentMethod}</td></tr>` : ''}
  </table>
  <div class="divider"></div>
  <div class="center" style="font-size:11px;margin-top:4px;">
    <div>Thank you for shopping!</div>
    <div>Please visit again</div>
    ${staffName ? `<div style="margin-top:4px;font-size:10px;">Served by: ${staffName}</div>` : ''}
  </div>
  ${barcodeSVG ? `<div class="divider"></div><div class="center">${barcodeSVG}</div>` : ''}`;
}

/* ── A4 Invoice HTML ─────────────────────────────────────────────── */
function a4InvoiceHTML(order: ReceiptOrder, staffName: string): string {
  const date = new Date(order.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  const subtotal = order.items.reduce((s, i) => s + parseFloat(String(i.price)) * i.quantity, 0);
  const gst = subtotal * 0.05;
  const grandTotal = subtotal + gst;
  const rows = order.items.map((i, idx) => {
    const amt = parseFloat(String(i.price)) * i.quantity;
    return `<tr style="border-bottom:1px solid #e5e7eb;">
      <td style="padding:8px 12px;font-size:13px;">${idx + 1}</td>
      <td style="padding:8px 12px;font-size:13px;">${i.name || i.sku || 'Item'}<br/>${i.sku ? `<span style="font-size:10px;color:#6b7280;">${i.sku}</span>` : ''}</td>
      <td style="padding:8px 12px;font-size:13px;text-align:center;">${i.quantity}</td>
      <td style="padding:8px 12px;font-size:13px;text-align:right;">${formatCurrency(parseFloat(String(i.price)))}</td>
      <td style="padding:8px 12px;font-size:13px;text-align:right;font-weight:600;">${formatCurrency(amt)}</td>
    </tr>`;
  }).join('');

  return `<style>
    @page { size: A4; margin: 20mm; }
    body { font-family: Arial, sans-serif; font-size: 13px; color: #111827; margin: 0; padding: 0; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 32px; padding-bottom: 16px; border-bottom: 2px solid #111827; }
    .company-name { font-size: 24px; font-weight: 800; color: #111827; }
    .invoice-title { font-size: 32px; font-weight: 900; color: #6366f1; text-align: right; }
    .invoice-meta { text-align: right; font-size: 12px; color: #6b7280; margin-top: 4px; }
    .section-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; margin-bottom: 24px; }
    .section-label { font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 1px; color: #9ca3af; margin-bottom: 4px; }
    .section-value { font-size: 14px; font-weight: 600; }
    .section-sub { font-size: 12px; color: #6b7280; margin-top: 2px; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 24px; }
    thead { background: #f3f4f6; }
    th { padding: 10px 12px; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; color: #6b7280; text-align: left; }
    .totals-table { margin-left: auto; width: 280px; }
    .totals-table td { padding: 4px 8px; font-size: 13px; }
    .grand-total td { font-size: 16px; font-weight: 800; border-top: 2px solid #111827; padding-top: 8px; }
    .footer { margin-top: 40px; padding-top: 16px; border-top: 1px solid #e5e7eb; font-size: 11px; color: #9ca3af; display: flex; justify-content: space-between; }
  </style>
  <div class="header">
    <div>
      <div class="company-name">${STORE_NAME}</div>
      <div style="font-size:12px;color:#6b7280;margin-top:4px;">${STORE_ADDRESS}</div>
      <div style="font-size:12px;color:#6b7280;">${STORE_PHONE}</div>
      <div style="font-size:12px;color:#6b7280;">${STORE_GST}</div>
    </div>
    <div>
      <div class="invoice-title">INVOICE</div>
      <div class="invoice-meta">#${order.orderNumber}</div>
      <div class="invoice-meta">Date: ${date}</div>
      <div class="invoice-meta">Channel: ${order.source}</div>
      ${order.paymentMethod ? `<div class="invoice-meta">Payment: ${order.paymentMethod}</div>` : ''}
    </div>
  </div>
  <div class="section-grid">
    <div>
      <div class="section-label">Bill To</div>
      <div class="section-value">${order.customerName}</div>
      ${order.customerPhone ? `<div class="section-sub">&#128222; ${order.customerPhone}</div>` : ''}
      ${order.customerAddress ? `<div class="section-sub">&#128205; ${order.customerAddress}</div>` : ''}
    </div>
    <div>
      <div class="section-label">Invoice Details</div>
      <div class="section-value">Invoice Date: ${date}</div>
      <div class="section-sub">Order: #${order.orderNumber}</div>
      ${staffName ? `<div class="section-sub">Staff: ${staffName}</div>` : ''}
    </div>
  </div>
  <table>
    <thead>
      <tr>
        <th style="width:40px;">#</th>
        <th>Item Description</th>
        <th style="text-align:center;">Qty</th>
        <th style="text-align:right;">Unit Price</th>
        <th style="text-align:right;">Amount</th>
      </tr>
    </thead>
    <tbody>${rows}</tbody>
  </table>
  <table class="totals-table">
    <tr><td style="color:#6b7280;">Subtotal</td><td style="text-align:right;">${formatCurrency(subtotal)}</td></tr>
    <tr><td style="color:#6b7280;">GST (5%)</td><td style="text-align:right;">${formatCurrency(gst)}</td></tr>
    <tr class="grand-total"><td>Total</td><td style="text-align:right;">${formatCurrency(grandTotal)}</td></tr>
  </table>
  <div class="footer">
    <div>Thank you for your business!</div>
    <div>This is a computer-generated invoice.</div>
  </div>`;
}

/* ── Shipping Label HTML (4x6 inches) ───────────────────────────── */
function shippingLabelHTML(order: ReceiptOrder, barcodeSVG: string): string {
  const date = new Date(order.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  const itemsSummary = order.items.map(i => `${i.quantity}x ${i.name || i.sku || 'Item'}`).join(', ');

  return `<style>
    @page { size: 4in 6in; margin: 5mm; }
    body { font-family: Arial, sans-serif; width: 96mm; height: 146mm; margin: 0; padding: 4mm; box-sizing: border-box; border: 2px solid #000; }
    .row { display: flex; gap: 8px; margin-bottom: 8px; }
    .box { flex: 1; border: 1px solid #000; padding: 6px; }
    .label { font-size: 9px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; color: #555; margin-bottom: 3px; }
    .value { font-size: 12px; font-weight: 600; line-height: 1.4; }
    .order-num { font-size: 22px; font-weight: 900; text-align: center; letter-spacing: 2px; margin: 8px 0; border: 2px solid #000; padding: 6px; }
    .barcode { text-align: center; font-family: 'Courier New', monospace; font-size: 36px; letter-spacing: 4px; margin: 4px 0; }
    .barcode-text { text-align: center; font-size: 10px; font-family: monospace; letter-spacing: 1px; }
    .items-box { border: 1px solid #000; padding: 6px; margin-top: 6px; font-size: 11px; }
    .divider { border-top: 1px dashed #000; margin: 6px 0; }
  </style>
  <div>
    <div class="row">
      <div class="box">
        <div class="label">From</div>
        <div class="value" style="font-size:13px;font-weight:800;">${STORE_NAME}</div>
        <div style="font-size:10px;margin-top:2px;">${STORE_ADDRESS}</div>
        <div style="font-size:10px;">${STORE_PHONE}</div>
      </div>
      <div class="box">
        <div class="label">Ship To</div>
        <div class="value">${order.customerName}</div>
        ${order.customerPhone ? `<div style="font-size:11px;">&#128222; ${order.customerPhone}</div>` : ''}
        ${order.customerAddress ? `<div style="font-size:10px;margin-top:2px;">${order.customerAddress}</div>` : '<div style="font-size:10px;color:#999;margin-top:2px;">No address provided</div>'}
      </div>
    </div>
    <div class="order-num">#${order.orderNumber}</div>
    <div class="barcode-wrap" style="text-align:center;margin:4px 0;">
      ${barcodeSVG || `<div style="font-family:monospace;font-size:28px;letter-spacing:4px;">||||| ||| |||||</div><div style="font-family:monospace;font-size:10px;">${order.orderNumber}</div>`}
    </div>
    <div class="divider"></div>
    <div class="items-box">
      <div class="label">Items</div>
      <div style="font-size:11px;margin-top:2px;">${itemsSummary}</div>
    </div>
    <div class="row" style="margin-top:6px;">
      <div class="box">
        <div class="label">Date</div>
        <div class="value" style="font-size:11px;">${date}</div>
      </div>
      <div class="box">
        <div class="label">Channel</div>
        <div class="value" style="font-size:11px;">${order.source}</div>
      </div>
      <div class="box">
        <div class="label">Items</div>
        <div class="value" style="font-size:11px;">${order.items.length} pcs</div>
      </div>
    </div>
  </div>`;
}

/* ── Main Component ──────────────────────────────────────────────── */
const ReceiptModal: React.FC<ReceiptModalProps> = ({ order, onClose }) => {
  const [template, setTemplate] = useState<Template>('store-bill');
  const { user } = useAuthStore();
  const staffName = user?.name || '';

  const handlePrint = () => {
    const barcodeSVG = generateBarcodeSVG(order.orderNumber, 50, 10);
    let html = '';
    if (template === 'store-bill') html = storeBillHTML(order, staffName, barcodeSVG);
    else if (template === 'a4-invoice') html = a4InvoiceHTML(order, staffName);
    else html = shippingLabelHTML(order, barcodeSVG);

    const win = window.open('', '_blank', 'width=900,height=700');
    if (!win) return;
    win.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>Receipt - ${order.orderNumber}</title></head><body>${html}</body></html>`);
    win.document.close();
    setTimeout(() => { win.print(); }, 400);
  };

  const subtotal = order.items.reduce((s, i) => s + parseFloat(String(i.price)) * i.quantity, 0);
  const date = new Date(order.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  const time = new Date(order.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
  const gst = subtotal * 0.05;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-background/80 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="bg-card w-full max-w-3xl border border-border rounded-3xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200 flex flex-col max-h-[92vh]">

        {/* Header */}
        <div className="p-4 border-b border-border flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <Printer className="text-primary" size={20} />
            <h2 className="font-bold text-base">Print Receipt — <span className="text-primary font-mono">#{order.orderNumber}</span></h2>
          </div>
          <button onClick={onClose} className="p-1.5 hover:bg-secondary rounded-lg transition-colors">
            <X size={20} />
          </button>
        </div>

        {/* Template selector */}
        <div className="px-4 pt-3 pb-2 flex gap-2 shrink-0 border-b border-border bg-secondary/10">
          {([
            { id: 'store-bill', icon: Receipt, label: 'Store Bill', sub: '80mm Thermal' },
            { id: 'a4-invoice', icon: FileText, label: 'A4 Invoice', sub: 'Full Invoice' },
            { id: 'shipping-label', icon: Package, label: 'Shipping Label', sub: '4 × 6 in' },
          ] as const).map(t => (
            <button
              key={t.id}
              onClick={() => setTemplate(t.id)}
              className={cn(
                'flex items-center gap-2.5 px-4 py-2.5 rounded-xl text-sm font-semibold border transition-all',
                template === t.id
                  ? 'bg-primary text-primary-foreground border-primary shadow-md shadow-primary/20'
                  : 'bg-card border-border text-muted-foreground hover:bg-secondary'
              )}
            >
              <t.icon size={15} />
              <div className="text-left leading-tight">
                <div>{t.label}</div>
                <div className="text-[10px] opacity-60 font-normal">{t.sub}</div>
              </div>
            </button>
          ))}
        </div>

        {/* Preview area */}
        <div className="flex-1 overflow-auto p-6 bg-secondary/20">
          <div className="flex justify-center">

            {/* Store Bill Preview */}
            {template === 'store-bill' && (
              <div className="bg-white shadow-xl rounded-lg p-5 w-[320px] font-mono text-sm text-black">
                <div className="text-center mb-3">
                  <p className="text-base font-black">{STORE_NAME}</p>
                  <p className="text-[10px] text-gray-500">{STORE_ADDRESS}</p>
                  <p className="text-[10px] text-gray-500">{STORE_PHONE}</p>
                  <p className="text-[10px] text-gray-500">{STORE_GST}</p>
                </div>
                <div className="border-t border-dashed border-black my-2" />
                <div className="text-[11px] space-y-0.5">
                  <p><b>Order:</b> #{order.orderNumber}</p>
                  <p><b>Date:</b> {date} {time}</p>
                  <p><b>Customer:</b> {order.customerName}</p>
                  {order.customerPhone && <p><b>Phone:</b> {order.customerPhone}</p>}
                  {order.customerAddress && <p><b>Address:</b> {order.customerAddress}</p>}
                </div>
                <div className="border-t border-dashed border-black my-2" />
                <table className="w-full text-[11px]">
                  <thead>
                    <tr className="border-b border-dashed border-black">
                      <th className="text-left pb-1">Item</th>
                      <th className="text-center pb-1">Qty</th>
                      <th className="text-right pb-1">Amt</th>
                    </tr>
                  </thead>
                  <tbody>
                    {order.items.map((item, i) => (
                      <tr key={i}>
                        <td className="py-0.5 truncate max-w-[130px]">{item.name || item.sku || 'Item'}</td>
                        <td className="text-center">{item.quantity}</td>
                        <td className="text-right">₹{(parseFloat(String(item.price)) * item.quantity).toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <div className="border-t border-dashed border-black my-2" />
                <div className="flex justify-between text-[11px]"><span>Subtotal</span><span>₹{subtotal.toFixed(2)}</span></div>
                <div className="flex justify-between font-black text-sm mt-1"><span>TOTAL</span><span>₹{order.totalAmount.toFixed(2)}</span></div>
                {order.paymentMethod && <div className="flex justify-between text-[11px] mt-1"><span>Payment</span><span>{order.paymentMethod}</span></div>}
                <div className="border-t border-dashed border-black my-2" />
                <div className="text-center text-[11px]">
                  <p className="font-semibold">Thank you for shopping!</p>
                  <p>Please visit again</p>
                  {staffName && <p className="text-[10px] text-gray-500 mt-1">Served by: {staffName}</p>}
                </div>
                <div className="border-t border-dashed border-black my-2" />
                <div className="flex justify-center">
                  <BarcodeImage value={order.orderNumber} height={44} fontSize={9} />
                </div>
              </div>
            )}

            {/* A4 Invoice Preview */}
            {template === 'a4-invoice' && (
              <div className="bg-white shadow-xl rounded-lg p-8 w-full max-w-[600px] text-black text-sm">
                <div className="flex justify-between items-start border-b-2 border-black pb-4 mb-6">
                  <div>
                    <p className="text-xl font-black">{STORE_NAME}</p>
                    <p className="text-xs text-gray-500 mt-1">{STORE_ADDRESS}</p>
                    <p className="text-xs text-gray-500">{STORE_PHONE}</p>
                    <p className="text-xs text-gray-500">{STORE_GST}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-3xl font-black text-indigo-600">INVOICE</p>
                    <p className="text-xs text-gray-500 mt-1">#{order.orderNumber}</p>
                    <p className="text-xs text-gray-500">Date: {date}</p>
                    <p className="text-xs text-gray-500">Channel: {order.source}</p>
                    {order.paymentMethod && <p className="text-xs text-gray-500">Payment: {order.paymentMethod}</p>}
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-6 mb-6">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-1">Bill To</p>
                    <p className="font-bold">{order.customerName}</p>
                    {order.customerPhone && <p className="text-xs text-gray-500">📞 {order.customerPhone}</p>}
                    {order.customerAddress && <p className="text-xs text-gray-500">📍 {order.customerAddress}</p>}
                  </div>
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-1">Invoice Details</p>
                    <p className="text-xs">Date: {date}</p>
                    <p className="text-xs text-gray-500">Order: #{order.orderNumber}</p>
                    {staffName && <p className="text-xs text-gray-500">Staff: {staffName}</p>}
                  </div>
                </div>
                <table className="w-full text-xs mb-6">
                  <thead className="bg-gray-100">
                    <tr>
                      <th className="text-left p-2 font-semibold text-gray-500 uppercase text-[10px]">#</th>
                      <th className="text-left p-2 font-semibold text-gray-500 uppercase text-[10px]">Item</th>
                      <th className="text-center p-2 font-semibold text-gray-500 uppercase text-[10px]">Qty</th>
                      <th className="text-right p-2 font-semibold text-gray-500 uppercase text-[10px]">Rate</th>
                      <th className="text-right p-2 font-semibold text-gray-500 uppercase text-[10px]">Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {order.items.map((item, i) => (
                      <tr key={i} className="border-b border-gray-100">
                        <td className="p-2">{i + 1}</td>
                        <td className="p-2">
                          <p>{item.name || item.sku || 'Item'}</p>
                          {item.sku && <p className="text-[10px] text-gray-400 font-mono">{item.sku}</p>}
                        </td>
                        <td className="p-2 text-center">{item.quantity}</td>
                        <td className="p-2 text-right">₹{parseFloat(String(item.price)).toFixed(2)}</td>
                        <td className="p-2 text-right font-semibold">₹{(parseFloat(String(item.price)) * item.quantity).toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <div className="flex justify-end">
                  <div className="w-56 text-xs space-y-1">
                    <div className="flex justify-between"><span className="text-gray-500">Subtotal</span><span>₹{subtotal.toFixed(2)}</span></div>
                    <div className="flex justify-between"><span className="text-gray-500">GST (5%)</span><span>₹{gst.toFixed(2)}</span></div>
                    <div className="flex justify-between font-black text-sm border-t-2 border-black pt-2 mt-2">
                      <span>Total</span><span>₹{(subtotal + gst).toFixed(2)}</span>
                    </div>
                  </div>
                </div>
                <div className="border-t border-gray-200 mt-6 pt-4 flex justify-between text-[10px] text-gray-400">
                  <span>Thank you for your business!</span>
                  <span>This is a computer-generated invoice.</span>
                </div>
              </div>
            )}

            {/* Shipping Label Preview */}
            {template === 'shipping-label' && (
              <div className="bg-white shadow-xl rounded border-2 border-black p-4 w-[384px] text-black font-sans text-sm">
                <div className="grid grid-cols-2 gap-2 mb-3">
                  <div className="border border-black p-2">
                    <p className="text-[9px] font-bold uppercase text-gray-500 mb-1">From</p>
                    <p className="font-black text-sm">{STORE_NAME}</p>
                    <p className="text-[10px] mt-1">{STORE_ADDRESS}</p>
                    <p className="text-[10px]">{STORE_PHONE}</p>
                  </div>
                  <div className="border border-black p-2">
                    <p className="text-[9px] font-bold uppercase text-gray-500 mb-1">Ship To</p>
                    <p className="font-bold text-sm">{order.customerName}</p>
                    {order.customerPhone && <p className="text-[10px] mt-1">📞 {order.customerPhone}</p>}
                    {order.customerAddress
                      ? <p className="text-[10px] mt-1">{order.customerAddress}</p>
                      : <p className="text-[10px] text-gray-400 mt-1">No address provided</p>
                    }
                  </div>
                </div>
                <div className="border-2 border-black p-2 text-center mb-3">
                  <p className="text-[10px] font-bold uppercase text-gray-500">Order Number</p>
                  <p className="text-xl font-black tracking-widest mt-1">#{order.orderNumber}</p>
                </div>
                <div className="flex justify-center my-2">
                  <BarcodeImage value={order.orderNumber} height={52} fontSize={9} />
                </div>
                <div className="border-t border-dashed border-black my-2" />
                <div className="border border-black p-2 text-[11px]">
                  <p className="text-[9px] font-bold uppercase text-gray-500 mb-1">Items</p>
                  <p>{order.items.map(i => `${i.quantity}× ${i.name || i.sku || 'Item'}`).join(', ')}</p>
                </div>
                <div className="grid grid-cols-3 gap-2 mt-2">
                  {[
                    { label: 'Date', value: date },
                    { label: 'Channel', value: order.source },
                    { label: 'Pieces', value: `${order.items.length}` },
                  ].map(col => (
                    <div key={col.label} className="border border-black p-1.5 text-center">
                      <p className="text-[9px] font-bold uppercase text-gray-500">{col.label}</p>
                      <p className="text-[11px] font-semibold mt-0.5">{col.value}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-border flex justify-end gap-3 shrink-0">
          <button onClick={onClose} className="px-4 py-2 rounded-xl border border-border text-sm font-semibold hover:bg-secondary transition-colors">
            Close
          </button>
          <button
            onClick={handlePrint}
            className="px-6 py-2 bg-primary text-primary-foreground rounded-xl text-sm font-bold hover:opacity-90 transition-all flex items-center gap-2 shadow-lg shadow-primary/20"
          >
            <Printer size={15} />
            Print
          </button>
        </div>
      </div>
    </div>
  );
};

export default ReceiptModal;
