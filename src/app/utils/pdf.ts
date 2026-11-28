import { jsPDF } from 'jspdf';

export interface InvoiceItem {
  name: string;
  size: string;
  color: string;
  quantity: number;
  price: number;
}

export interface InvoiceData {
  id: string;
  name: string;
  email: string;
  address: string;
  date: string;
  subtotal: number;
  discount: number;
  shipping: number;
  tax: number;
  total: number;
  items: InvoiceItem[];
  paymentMethod?: string;
}

function cleanText(str: string): string {
  if (!str) return '';
  const replaced = str
    .replace(/[\u2014\u2015]/g, '-') // em dash
    .replace(/[\u2013]/g, '-') // en dash
    .replace(/[\u2018\u2019]/g, "'") // single curly quotes
    .replace(/[\u201C\u201D]/g, '"') // double curly quotes
    .replace(/[]/g, 'Apple'); // Apple symbol
    
  let result = '';
  for (let i = 0; i < replaced.length; i++) {
    const code = replaced.charCodeAt(i);
    if (code <= 255) {
      result += replaced[i];
    } else {
      result += ' ';
    }
  }
  return result;
}

/**
 * Generates a brutalist, clean invoice PDF using jsPDF.
 */
export function generateInvoicePDF(rawOrder: InvoiceData, qrCodeBase64?: string): jsPDF {
  const order: InvoiceData = {
    ...rawOrder,
    id: cleanText(rawOrder.id),
    name: cleanText(rawOrder.name),
    email: cleanText(rawOrder.email),
    address: cleanText(rawOrder.address),
    date: cleanText(rawOrder.date),
    items: rawOrder.items.map(item => ({
      ...item,
      name: cleanText(item.name),
      size: cleanText(item.size),
      color: cleanText(item.color)
    }))
  };

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4'
  });

  // 1. Background of the entire page: Light clean neutral background
  doc.setFillColor(245, 245, 247);
  doc.rect(0, 0, 210, 297, 'F');

  // 2. Left dark sidebar: Charcoal grey block
  doc.setFillColor(34, 34, 34);
  doc.rect(12, 12, 60, 128, 'F');

  // QR Code container (white rectangle)
  doc.setFillColor(255, 255, 255);
  doc.rect(22, 20, 40, 40, 'F');

  // If QR code is retrieved, add it
  if (qrCodeBase64) {
    try {
      doc.addImage(qrCodeBase64, 'PNG', 24, 22, 36, 36);
    } catch (err) {
      console.warn("Failed to insert QR code into PDF:", err);
    }
  } else {
    // Placeholder drawing in case QR server is unreachable
    doc.setDrawColor(180, 180, 180);
    doc.setLineWidth(0.3);
    doc.line(22, 20, 62, 60);
    doc.line(62, 20, 22, 60);
  }

  // Sidebar divider line
  doc.setDrawColor(60, 60, 60);
  doc.setLineWidth(0.2);
  doc.line(22, 67, 62, 67);

  // Date
  doc.setFontSize(8);
  doc.setTextColor(163, 163, 163);
  doc.setFont("helvetica", "normal");
  doc.text("Date :", 22, 74);
  doc.setFontSize(9);
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.text(order.date, 22, 79);

  // Due Date (14 days from order date)
  let dueDateString = "";
  try {
    const orderDate = new Date(order.date);
    if (!isNaN(orderDate.getTime())) {
      const dueDate = new Date(orderDate);
      dueDate.setDate(dueDate.getDate() + 14);
      dueDateString = dueDate.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
    } else {
      const dueDate = new Date();
      dueDate.setDate(dueDate.getDate() + 14);
      dueDateString = dueDate.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
    }
  } catch (e) {
    dueDateString = "14 Days From Date";
  }
  
  doc.setFontSize(8);
  doc.setTextColor(163, 163, 163);
  doc.setFont("helvetica", "normal");
  doc.text("Due Date :", 22, 87);
  doc.setFontSize(9);
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.text(dueDateString, 22, 92);

  // Sidebar divider line
  doc.setDrawColor(60, 60, 60);
  doc.setLineWidth(0.2);
  doc.line(22, 98, 62, 98);

  // Customer shipping info
  doc.setFontSize(8);
  doc.setTextColor(163, 163, 163);
  doc.setFont("helvetica", "normal");
  doc.text("To", 22, 105);
  doc.setFontSize(9);
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.text(order.name, 22, 110);
  
  doc.setFontSize(7.5);
  doc.setTextColor(200, 200, 200);
  doc.setFont("helvetica", "normal");
  doc.text(order.email, 22, 115);
  
  const addrLines = doc.splitTextToSize(order.address, 42);
  doc.text(addrLines, 22, 120);

  // 3. Right Section details (X: 80mm)
  // Logo & Brand Header
  doc.setDrawColor(34, 34, 34);
  doc.setLineWidth(0.6);
  doc.circle(83, 20, 2.5, 'S');
  doc.circle(83, 20, 1.2, 'S');

  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(34, 34, 34);
  doc.text("TCA - THE CLOTHING AGENCY", 89, 19);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7);
  doc.setTextColor(115, 115, 115);
  doc.text("Premium B2B Garment Systems", 89, 22.5);

  // Large Title
  doc.setFont("helvetica", "bold");
  doc.setFontSize(28);
  doc.setTextColor(34, 34, 34);
  doc.text("INVOICE", 80, 42);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(115, 115, 115);
  doc.text("Document Payment Information", 80, 48);

  // Account credentials grid
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(220, 220, 222);
  doc.setLineWidth(0.2);
  doc.rect(80, 54, 118, 16, 'FD');

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(115, 115, 115);
  doc.text("Account No:", 85, 61);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(34, 34, 34);
  doc.text(import.meta.env.VITE_B2B_BANK_IBAN || "DE89 5003 0400 9982 1209 88", 85, 66);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(115, 115, 115);
  doc.text("Invoice No:", 145, 61);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(34, 34, 34);
  doc.text(order.id, 145, 66);

  // Payment wire transfer details
  if (order.paymentMethod === 'stripe' || order.paymentMethod === 'apple_pay') {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.setTextColor(34, 34, 34);
    doc.text("Payment Method", 80, 84);
    
    const methodLabel = order.paymentMethod === 'stripe' ? 'Credit/Debit Card (Stripe)' : 'Mobile Wallet (Apple Pay)';
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(80, 80, 80);
    doc.text(methodLabel, 112, 84);

    // Paid Badge
    doc.setFillColor(16, 185, 129); // Emerald green
    doc.rect(80, 89, 118, 12, 'F');
    
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.5);
    doc.setTextColor(255, 255, 255);
    doc.text("STATUS: PAID // INSTANT SETTLEMENT SECURED", 85, 96.5);
  } else {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.setTextColor(34, 34, 34);
    doc.text("Payment Method", 80, 84);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(80, 80, 80);
    doc.text("Account Name:", 108, 84); 
    doc.setFont("helvetica", "bold"); 
    doc.text(import.meta.env.VITE_B2B_BANK_BENEFICIARY || "TCA Blanks Operations", 132, 84); 
    
    doc.setFont("helvetica", "normal");
    doc.text("Beneficiary Bank:", 108, 89); 
    doc.text(import.meta.env.VITE_B2B_BANK_NAME || "BRUTALIST GLOBAL BANK AG", 132, 89);
    
    doc.text("SWIFT / BIC:", 108, 94); 
    doc.text(import.meta.env.VITE_B2B_BANK_BIC_SWIFT || "BRUTDEFFXXX", 132, 94);
    
    doc.text("Reference Memo:", 108, 99); 
    doc.setFont("helvetica", "bold"); 
    doc.text(order.id, 132, 99);
  }

  // 4. Products Table Section (Starts at Y: 148mm)
  // Table Header
  doc.setFillColor(34, 34, 34);
  doc.rect(12, 146, 186, 9, 'F');
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(255, 255, 255);
  doc.text("Item Description", 16, 152);
  doc.text("Rate", 110, 152);
  doc.text("Qty", 145, 152);
  doc.text("Subtotal", 172, 152);

  // Rows
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  let rowY = 161;
  order.items.forEach(item => {
    const descText = `${item.name} (${item.color}, Size ${item.size})`;
    // Constrain description to max 88mm width to prevent bleeding into Rate/Qty/Subtotal columns
    const descLines = doc.splitTextToSize(descText, 88);
    const lineHeight = 4.5;
    const rowHeight = Math.max(9, descLines.length * lineHeight + 4);

    // Row white container
    doc.setFillColor(255, 255, 255);
    doc.rect(12, rowY - 5, 186, rowHeight, 'F');

    doc.setTextColor(34, 34, 34);
    doc.text(descLines, 16, rowY + 1);
    doc.text(`$${item.price.toFixed(2)}`, 110, rowY + 1);
    doc.text(`${item.quantity}`, 145, rowY + 1);
    doc.text(`$${(item.price * item.quantity).toFixed(2)}`, 172, rowY + 1);

    // Divider line
    doc.setDrawColor(230, 230, 232);
    doc.setLineWidth(0.2);
    doc.line(12, rowY - 5 + rowHeight, 198, rowY - 5 + rowHeight);

    rowY += rowHeight;
  });

  rowY += 4;
  // Totals Block
  doc.setFontSize(8.5);
  doc.setTextColor(115, 115, 115);
  doc.text("Subtotal :", 142, rowY);
  doc.setTextColor(34, 34, 34);
  doc.text(`$${order.subtotal.toFixed(2)}`, 172, rowY);
  rowY += 5;

  if (order.discount > 0) {
    doc.setTextColor(115, 115, 115);
    doc.text("Discount :", 142, rowY);
    doc.setTextColor(34, 34, 34);
    doc.text(`-$${order.discount.toFixed(2)}`, 172, rowY);
    rowY += 5;
  }

  doc.setTextColor(115, 115, 115);
  doc.text("Tax :", 142, rowY);
  doc.setTextColor(34, 34, 34);
  doc.text(`$${order.tax.toFixed(2)}`, 172, rowY);
  rowY += 5;

  doc.setFont("helvetica", "bold");
  doc.setTextColor(115, 115, 115);
  doc.text("Total :", 142, rowY);
  doc.setTextColor(34, 34, 34);
  doc.text(`$${order.total.toFixed(2)}`, 172, rowY);

  // 5. Invoice Bottom Disclaimer & Info
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(140, 140, 140);
  const disclaimerText = "This document constitutes an official B2B manufacturing invoice. Standard payment terms apply. Orders are dispatched immediately upon confirmation of bank wire transfer.";
  const splitDisclaimer = doc.splitTextToSize(disclaimerText, 110);
  doc.text(splitDisclaimer, 12, 276);

  doc.text("E-mail: info.tcagarmentservices@gmail.com", 138, 278);

  return doc;
}
