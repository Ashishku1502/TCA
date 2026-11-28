import React, { useState } from 'react';
import { motion } from 'motion/react';
import { 
  CheckCircle, Copy, MapPin, User, Mail, CreditCard, 
  Package, ArrowRight, Download, ExternalLink, FileText, Check, Clock, AlertTriangle, Sparkles
} from 'lucide-react';
import { toast } from 'sonner';
import { generateInvoicePDF, InvoiceData } from '../utils/pdf';
import { getItemThumb } from '../utils/images';
import { generateTrackingTimeline } from '../utils/carrier';

interface OrderReceiptCardProps {
  order: any; // Can be Order (from Supabase) or OrderDetails (from checkout modal)
  showActions?: boolean; // Show checkout modal buttons like "Continue Shopping"
  isSuccessHeader?: boolean; // Show big checkmark + "Thank You!"
  onDone?: () => void; // Triggered when clicking "Continue Shopping"
  onReorder?: (items: any[]) => void; // Optional reorder handler (useful for client profile page)
}

export function OrderReceiptCard({
  order,
  showActions = false,
  isSuccessHeader = false,
  onDone,
  onReorder
}: OrderReceiptCardProps) {
  const [copied, setCopied] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);

  if (!order) return null;

  // 1. Normalize data fields from OrderDetails or Order
  const orderId = order.id;
  const name = order.customerName || order.name || 'B2B Client';
  const email = order.customerEmail || order.email || 'info.tcagarmentservices@gmail.com';
  const address = order.shippingAddress || order.address || 'N/A';
  const total = Number(order.total || 0);
  const subtotal = Number(order.subtotal !== undefined ? order.subtotal : order.total || 0);
  const discount = Number(order.discount || 0);
  const shipping = Number(order.shipping || 0);
  const tax = Number(order.tax || 0);
  
  // Format Date and Time
  const dateStr = order.createdAt || order.date || new Date().toLocaleDateString();
  const timeStr = order.time || '';

  // Get status color styles
  const orderStatus = order.status || 'pending';
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'delivered':
        return 'emerald';
      case 'shipped':
        return 'sky';
      case 'confirmed':
        return 'amber';
      case 'processing':
        return 'violet';
      case 'pending':
      case 'pending_payment':
        return 'rose';
      default:
        return 'zinc';
    }
  };

  const statusColor = getStatusColor(orderStatus);

  // Normalize items
  const items = (order.items || []).map((item: any) => {
    const quantity = item.qty !== undefined ? item.qty : (item.quantity !== undefined ? item.quantity : 1);
    const image = item.image || getItemThumb(item.name || '');
    const price = Number(item.price || 0);
    const priceString = item.priceString || `$${price.toFixed(2)}`;
    return {
      name: item.name || 'Garment Item',
      size: item.size || 'N/A',
      color: item.color || 'N/A',
      quantity,
      image,
      price,
      priceString
    };
  });

  const totalItems = items.reduce((sum: number, item: any) => sum + item.quantity, 0);

  // Handle Copy Order ID
  const handleCopyOrderId = () => {
    navigator.clipboard.writeText(orderId);
    setCopied(true);
    toast.success("ORDER ID COPIED", {
      description: "Order reference code stored on clipboard.",
    });
    setTimeout(() => setCopied(false), 2000);
  };

  // Handle PDF Generation & Download
  const handleDownloadInvoice = async () => {
    const cloudUrl = order.invoiceUrl || order.invoice_url;
    if (cloudUrl) {
      window.open(cloudUrl, '_blank');
      toast.success("OPENING CLOUD INVOICE", {
        description: "Viewing archived invoice PDF from Supabase Storage.",
      });
      return;
    }

    setIsDownloading(true);
    const downloadToast = toast.loading("PREPARING DIGITAL INVOICE...");
    try {
      // 1. Fetch payment QR Code
      const qrData = `Order ID: ${orderId}\nTotal: $${total}\nBeneficiary: TCA Blanks Operations\nBank: BRUTALIST GLOBAL BANK AG\nIBAN: DE89 5003 0400 9982 1209 88\nBIC/SWIFT Code: BRUTDEFFXXX\nWire Reference Memo: ${orderId}`;
      let qrCodeBase64 = '';
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 2000);
        const qrResponse = await fetch(
          `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(qrData)}`,
          { signal: controller.signal }
        );
        clearTimeout(timeoutId);
        if (qrResponse.ok) {
          const blob = await qrResponse.blob();
          qrCodeBase64 = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve(reader.result as string);
            reader.onerror = reject;
            reader.readAsDataURL(blob);
          });
        }
      } catch (qrErr) {
        console.warn("Failed to retrieve QR code image for invoice PDF:", qrErr);
      }

      // 2. Generate PDF
      const pdfData: InvoiceData = {
        id: orderId,
        name,
        email,
        address,
        date: dateStr,
        subtotal,
        discount,
        shipping,
        tax,
        total,
        items: items.map((item: any) => ({
          name: item.name,
          size: item.size,
          color: item.color,
          quantity: item.quantity,
          price: item.price
        }))
      };

      const doc = generateInvoicePDF(pdfData, qrCodeBase64);
      doc.save(`${orderId}_invoice.pdf`);
      toast.dismiss(downloadToast);
      toast.success("INVOICE DOWNLOAD COMPLETED", {
        description: `Official invoice document ${orderId}_invoice.pdf successfully generated.`,
      });
    } catch (err: any) {
      toast.dismiss(downloadToast);
      toast.error("DOWNLOAD ERROR", {
        description: err.message || "Failed to generate PDF document.",
      });
    } finally {
      setIsDownloading(false);
    }
  };

  const getStatusBadge = () => {
    switch (orderStatus) {
      case 'delivered':
        return <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 text-[9px] uppercase tracking-wider font-bold">Delivered</span>;
      case 'shipped':
        return <span className="bg-sky-500/10 text-sky-400 border border-sky-500/20 px-2 py-0.5 text-[9px] uppercase tracking-wider font-bold">Shipped</span>;
      case 'confirmed':
        return <span className="bg-amber-500/10 text-amber-400 border border-amber-500/20 px-2 py-0.5 text-[9px] uppercase tracking-wider font-bold">Confirmed</span>;
      case 'processing':
        return <span className="bg-violet-500/10 text-violet-400 border border-violet-500/20 px-2 py-0.5 text-[9px] uppercase tracking-wider font-bold">Processing</span>;
      case 'pending':
      case 'pending_payment':
        return <span className="bg-rose-500/10 text-rose-400 border border-rose-500/20 px-2 py-0.5 text-[9px] uppercase tracking-wider font-bold animate-pulse">Pending Payment</span>;
      default:
        return <span className="bg-white/5 text-white/40 border border-white/10 px-2 py-0.5 text-[9px] uppercase tracking-wider font-bold">{orderStatus}</span>;
    }
  };

  const topAccentColors: Record<string, string> = {
    emerald: "via-emerald-500",
    sky: "via-sky-500",
    amber: "via-amber-500",
    violet: "via-violet-500",
    rose: "via-rose-500",
    zinc: "via-white/20"
  };

  return (
    <div className="relative z-10 w-full bg-[#0a0a0a] border border-white/10 shadow-2xl overflow-hidden text-left">
      {/* Dynamic gradient accent bar based on status */}
      <div className={`h-[2px] w-full bg-gradient-to-r from-transparent ${topAccentColors[statusColor]} to-transparent`} />
      {/* Content wrapper */}
      <div className="p-4 sm:p-5 space-y-4">
        
        {/* Success Header (If requested) */}
        {isSuccessHeader ? (
          <div className="text-center space-y-2 pb-2">
            <div className="relative w-12 h-12 mx-auto">
              <div className="absolute inset-0 bg-emerald-500/10 rounded-full blur-xl" />
              <div className="relative w-12 h-12 border border-emerald-500/30 bg-emerald-500/5 rounded-full flex items-center justify-center">
                <CheckCircle className="w-5 h-5 text-emerald-500" />
              </div>
            </div>
            <h3 className="text-xl sm:text-2xl uppercase tracking-[0.08em] font-extrabold text-white" style={{ fontFamily: "'Anton', sans-serif" }}>
              Thank You!
            </h3>
            <p className="text-[11px] text-white/50 max-w-md mx-auto leading-relaxed" style={{ fontFamily: "'Outfit', sans-serif" }}>
              Your order has been placed successfully. We've sent a confirmation to <span className="text-white font-semibold">{email}</span>.
            </p>
          </div>
        ) : (
          /* Minimalist Header for History / Admin */
          <div className="flex justify-between items-center pb-2 border-b border-white/5">
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-white/40" />
              <span className="text-[10px] uppercase font-bold tracking-[0.15em] text-white/60" style={{ fontFamily: "'Outfit', sans-serif" }}>
                Order Receipt
              </span>
            </div>
            {getStatusBadge()}
          </div>
        )}

        {/* Copy Badge for Order ID */}
        <div className="flex items-center justify-start sm:justify-between gap-3">
          <button
            type="button"
            onClick={handleCopyOrderId}
            className="group flex items-center gap-2 bg-[#111] border border-white/10 hover:border-emerald-500/40 px-3 py-1.5 transition-all duration-300"
          >
            <span className="text-[9px] uppercase tracking-[0.2em] text-white/40" style={{ fontFamily: "'Outfit', sans-serif" }}>
              Order ID
            </span>
            <span className="font-mono text-xs font-bold text-white tracking-wider select-all group-hover:text-emerald-400 transition-colors">
              {orderId}
            </span>
            {copied ? (
              <Check className="w-3.5 h-3.5 text-emerald-400" />
            ) : (
              <Copy className="w-3.5 h-3.5 text-white/30 group-hover:text-emerald-400 transition-colors" />
            )}
          </button>

          {/* Inline Action for quick download */}
          <button
            type="button"
            onClick={handleDownloadInvoice}
            disabled={isDownloading}
            className="hidden sm:flex items-center gap-1.5 text-[9px] uppercase tracking-[0.15em] text-white/40 hover:text-white transition-colors bg-white/5 hover:bg-white/10 border border-white/10 px-3 py-1.5"
            style={{ fontFamily: "'Outfit', sans-serif" }}
          >
            <Download className="w-3.5 h-3.5" />
            <span>{isDownloading ? "Generating..." : "Download Invoice"}</span>
          </button>
        </div>

        {/* Responsive Two-Column Layout Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* LEFT COLUMN: Shipping & Manual Payment info */}
          <div className="space-y-4">
            {/* Shipping Information */}
            <div className="bg-[#0e0e0f] border border-white/5 p-3.5 space-y-2.5">
              <div className="flex items-center gap-2 pb-1 border-b border-white/5">
                <MapPin className="w-3 h-3 text-white/30" />
                <span className="text-[9px] uppercase tracking-[0.2em] font-bold text-white/40" style={{ fontFamily: "'Outfit', sans-serif" }}>
                  Shipping To
                </span>
              </div>
              <div className="space-y-1.5 text-[11px]" style={{ fontFamily: "'Outfit', sans-serif" }}>
                <div className="flex items-center gap-1.5">
                  <User className="w-3 h-3 text-white/20 flex-shrink-0" />
                  <span className="text-white font-semibold">{name}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Mail className="w-3 h-3 text-white/20 flex-shrink-0" />
                  <span className="text-white/60 truncate max-w-[200px]">{email}</span>
                </div>
                {(order.customerPhone || order.customer_phone) && (
                  <div className="flex items-center gap-1.5 font-mono">
                    <Clock className="w-3 h-3 text-white/20 flex-shrink-0" />
                    <span className="text-white/60">{order.customerPhone || order.customer_phone}</span>
                  </div>
                )}
                <div className="flex items-start gap-1.5 pt-0.5">
                  <MapPin className="w-3 h-3 text-white/20 flex-shrink-0 mt-0.5" />
                  <span className="text-white/60 leading-normal line-clamp-2">{address}</span>
                </div>
              </div>
            </div>

            {/* Wire settlement instructions if payment pending */}
            {(orderStatus === 'pending' || orderStatus === 'pending_payment') && (
              <div className="bg-[#0e0e0f] border border-white/5 p-3.5 space-y-2.5">
                <div className="flex items-center gap-2 pb-1 border-b border-white/5">
                  <AlertTriangle className="w-3 h-3 text-amber-500/80 animate-pulse animate-duration-1000" />
                  <span className="text-[9px] uppercase tracking-[0.2em] font-bold text-white/40" style={{ fontFamily: "'Outfit', sans-serif" }}>
                    MANUAL WIRE TRANSFER PROTOCOL
                  </span>
                </div>
                <p className="text-[10px] text-white/45 leading-relaxed font-sans" style={{ fontFamily: "'Outfit', sans-serif" }}>
                  To finalize verification, please submit a bank wire for the exact invoice total. Include your Order ID <span className="text-emerald-400 font-mono font-bold select-all">{orderId}</span> in the transfer memo field.
                </p>
                <div className="font-mono text-[9px] bg-black/40 border border-white/5 p-3 space-y-2 text-white/60">
                  <div>
                    <span className="text-white/30 text-[8px] uppercase block">Beneficiary Bank</span>
                    <span className="text-white font-bold">BRUTALIST GLOBAL BANK AG</span>
                  </div>
                  <div>
                    <span className="text-white/30 text-[8px] uppercase block">IBAN Coordinates</span>
                    <span className="text-white font-bold select-all">DE89 5003 0400 9982 1209 88</span>
                  </div>
                  <div>
                    <span className="text-white/30 text-[8px] uppercase block">BIC / SWIFT Code</span>
                    <span className="text-white font-bold select-all">BRUTDEFFXXX</span>
                  </div>
                </div>
              </div>
            )}

            {/* Date and Telemetry Metadata */}
            <div className="bg-[#0e0e0f] border border-white/5 p-3.5 space-y-1 text-center sm:text-left text-[10px] text-white/25" style={{ fontFamily: "'Outfit', sans-serif" }}>
              <p>Ordered on {dateStr} {timeStr ? `at ${timeStr}` : ''}</p>
              <p className="flex items-center justify-center sm:justify-start gap-1">
                <Clock className="w-3 h-3 text-white/20" />
                <span>Estimated delivery: 5–7 business days</span>
              </p>
              {order.trackingNumber && order.trackingNumber !== 'CANCELLED' && (
                <p className="text-emerald-400/80 font-mono tracking-wider pt-1 flex items-center justify-center sm:justify-start gap-1 select-all font-bold">
                  <span>TRACKING ID: {order.trackingNumber}</span>
                </p>
              )}
            </div>

            {/* Tracking checkpoints timeline */}
            {order.trackingNumber && order.trackingNumber !== 'CANCELLED' && (() => {
              const tracking = generateTrackingTimeline(order.trackingNumber, orderStatus);
              return (
                <div className="bg-[#0e0e0f] border border-white/5 p-4 space-y-4 font-sans select-none">
                  <div className="flex justify-between items-center pb-2 border-b border-white/5">
                    <span className="text-[9px] uppercase tracking-[0.2em] font-bold text-white/45">
                      Shipment Tracking ({tracking.carrier})
                    </span>
                    <span className="text-[9px] font-mono font-bold text-emerald-400 select-all">
                      {tracking.trackingNumber}
                    </span>
                  </div>

                  <div className="space-y-4 relative pl-4 before:absolute before:left-1.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-white/10">
                    {tracking.checkpoints.map((cp, idx) => (
                      <div key={idx} className="relative text-[10px] space-y-1 text-left">
                        <span className={`absolute -left-[18.5px] top-1 w-2 h-2 rounded-full border border-black ${idx === 0 ? 'bg-emerald-400 ring-2 ring-emerald-500/20' : 'bg-zinc-700'}`} />
                        <div className="flex justify-between items-baseline gap-2">
                          <span className="font-bold text-white uppercase tracking-wider">{cp.status}</span>
                          <span className="text-[8px] text-white/30 font-mono">{cp.timestamp}</span>
                        </div>
                        <p className="text-white/50 leading-relaxed font-light mt-0.5">{cp.detail}</p>
                        <span className="text-[8px] text-white/35 font-mono uppercase block mt-0.5">{cp.location}</span>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })()}
          </div>

          {/* RIGHT COLUMN: Items List & Total Payment */}
          <div className="space-y-4">
            {/* Payment breakdown */}
            <div className="bg-[#0e0e0f] border border-white/5 p-3.5 space-y-2">
              <div className="flex items-center gap-2 pb-1 border-b border-white/5">
                <CreditCard className="w-3 h-3 text-white/30" />
                <span className="text-[9px] uppercase tracking-[0.2em] font-bold text-white/40" style={{ fontFamily: "'Outfit', sans-serif" }}>
                  Financial Breakdown
                </span>
              </div>
              <div className="space-y-1 text-[11px]" style={{ fontFamily: "'Outfit', sans-serif" }}>
                <div className="flex justify-between">
                  <span className="text-white/40">Subtotal</span>
                  <span className="text-white font-mono">${subtotal.toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
                </div>
                {discount > 0 && (
                  <div className="flex justify-between">
                    <span className="text-emerald-400">Discount</span>
                    <span className="text-emerald-400 font-mono">-${discount.toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
                  </div>
                )}
                {tax > 0 && (
                  <div className="flex justify-between">
                    <span className="text-white/40">Tax</span>
                    <span className="text-white font-mono">${tax.toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-white/40">Shipping</span>
                  <span className="text-emerald-500 font-semibold">{shipping === 0 ? 'Free' : `$${shipping.toFixed(2)}`}</span>
                </div>
                <div className="flex justify-between pt-1.5 border-t border-white/5">
                  <span className="text-white font-bold">
                    {(orderStatus === 'pending' || orderStatus === 'pending_payment') ? 'Total Amount Due' : 'Total Paid'}
                  </span>
                  <span className="text-white font-bold font-mono text-xs sm:text-sm">
                    ${total.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                  </span>
                </div>
              </div>
            </div>

            {/* Items list */}
            <div className="bg-[#0e0e0f] border border-white/5 p-3.5 space-y-2">
              <div className="flex items-center justify-between pb-1 border-b border-white/5">
                <div className="flex items-center gap-2">
                  <Package className="w-3 h-3 text-white/30" />
                  <span className="text-[9px] uppercase tracking-[0.2em] font-bold text-white/40" style={{ fontFamily: "'Outfit', sans-serif" }}>
                    Items Ordered
                  </span>
                </div>
                <span className="text-[9px] text-white/30 font-mono">{totalItems} item{totalItems !== 1 ? 's' : ''}</span>
              </div>

              <div className="space-y-2.5 max-h-[220px] overflow-y-auto pr-1 scrollbar-thin">
                {items.map((item: any, idx: number) => (
                  <div key={idx} className="flex items-center gap-3">
                    <div className="w-8 h-10 bg-[#1a1a1b] border border-white/5 flex-shrink-0 overflow-hidden">
                      <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="text-[11px] font-semibold text-white truncate" style={{ fontFamily: "'Outfit', sans-serif" }}>
                        {item.name}
                      </h4>
                      <p className="text-[9px] text-white/40 mt-0.5" style={{ fontFamily: "'Outfit', sans-serif" }}>
                        Size {item.size} · Color {item.color} · Qty {item.quantity}
                      </p>
                    </div>
                    <span className="text-[11px] font-semibold text-white/70 font-mono">{item.priceString}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Action Panel */}
        <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-white/5">
          {/* Mobile Download button (visible on mobile only since desktop has header button) */}
          <button
            type="button"
            onClick={handleDownloadInvoice}
            disabled={isDownloading}
            className="flex sm:hidden w-full items-center justify-center gap-1.5 text-[10px] uppercase font-bold tracking-widest bg-white/5 border border-white/10 text-white py-2 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{isDownloading ? "Generating PDF..." : "Download Invoice"}</span>
          </button>

          {/* Reorder Button */}
          {onReorder && (
            <button
              type="button"
              onClick={() => onReorder(items)}
              className="w-full bg-[#111] text-white border border-white/10 hover:border-white/30 py-2 px-4 flex items-center justify-center gap-2 font-bold tracking-[0.15em] uppercase text-[10px] transition-all duration-300 cursor-pointer"
              style={{ fontFamily: "'Outfit', sans-serif" }}
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              <span>Reorder items</span>
            </button>
          )}

          {/* Done / Continue Shopping Button */}
          {showActions && onDone && (
            <button
              type="button"
              onClick={onDone}
              className="w-full bg-white text-black py-2 px-4 flex items-center justify-center gap-2 font-bold tracking-[0.15em] uppercase text-[10px] hover:bg-transparent hover:text-white border border-white transition-all duration-500 cursor-pointer"
              style={{ fontFamily: "'Outfit', sans-serif" }}
              id="receipt-done-btn"
            >
              <span>Continue Shopping</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
