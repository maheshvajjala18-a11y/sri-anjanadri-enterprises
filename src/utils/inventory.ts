import * as XLSX from 'xlsx';
import type { Product, ProductCategory, Bill } from '../types';

export function getRemainingCases(p: Product): number {
  return Math.max(0, p.availableCases - p.readyForPickup - p.outForDelivery);
}

export function getProfitPerCase(p: Product): number {
  if (p.salePrice <= 0 && p.purchasePrice <= 0) return 0;
  return Number((p.salePrice - p.purchasePrice).toFixed(2));
}

export function getMarginPercent(p: Product): number {
  if (p.salePrice <= 0) return 0;
  return Number((((p.salePrice - p.purchasePrice) / p.salePrice) * 100).toFixed(1));
}

export function hasPriceAlert(p: Product): boolean {
  if (p.category === 'Free / Scheme' || p.category === 'Misc / Charges') return false;
  if (p.salePrice <= 0) return true;
  if (p.purchasePrice <= 0) return true;
  if (p.salePrice < p.purchasePrice) return true;
  return false;
}

export function getPriceAlertLabel(p: Product): string | null {
  if (p.category === 'Free / Scheme' || p.category === 'Misc / Charges') return null;
  if (p.salePrice > 0 && p.purchasePrice <= 0) return 'Cost missing';
  if (p.salePrice > 0 && p.salePrice < p.purchasePrice) return 'Selling below cost';
  if (p.salePrice <= 0) return 'Rate missing';
  return null;
}

export function getDaysUntilExpiry(expiryDate: string): number | null {
  if (!expiryDate) return null;
  const target = new Date(`${expiryDate}T00:00:00`);
  if (Number.isNaN(target.getTime())) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diffMs = target.getTime() - today.getTime();
  return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
}

export type ExpiryStatus = 'expired' | 'soon' | 'watch' | 'fresh' | 'none';

export function getExpiryStatus(expiryDate: string, alertDays = 30): ExpiryStatus {
  const days = getDaysUntilExpiry(expiryDate);
  if (days === null) return 'none';
  if (days < 0) return 'expired';
  if (days <= alertDays) return 'soon';
  if (days <= 60) return 'watch';
  return 'fresh';
}

export function getDemandTier(p: Product): 'top' | 'steady' | 'slow' | 'none' {
  if (p.category === 'Free / Scheme' || p.category === 'Misc / Charges') return 'steady';
  if (p.distributed >= 45) return 'top';
  if (p.distributed >= 15) return 'steady';
  if (p.distributed >= 1) return 'slow';
  return 'none';
}

export function formatINR(value: number, showDecimals = false): string {
  const abs = Math.abs(value);
  const formatted = new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : 2,
  }).format(abs);
  return `${value < 0 ? '-' : ''}₹${formatted}`;
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat('en-IN').format(value);
}

export function formatDateShort(isoOrDate: string): string {
  if (!isoOrDate) return '—';
  const normalized = isoOrDate.includes('T') ? isoOrDate : `${isoOrDate}T00:00:00`;
  const d = new Date(normalized);
  if (Number.isNaN(d.getTime())) return isoOrDate;
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: '2-digit' });
}

export function formatDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function addDaysISO(days: number): string {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + days);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function inferCategory(rawName: string): ProductCategory {
  const n = rawName.toUpperCase().trim();
  if (['ANGER', 'HANGER', 'TENS', 'TRANSPORT'].includes(n)) {
    return 'Misc / Charges';
  }
  if (n.includes('FREE')) {
    return 'Free / Scheme';
  }
  if (n.startsWith('Z ') || n.startsWith('ZZ ') || n.startsWith('TCA ')) {
    return 'Snacks & Chips';
  }
  if (
    n.includes('WATER') ||
    n.includes('AQUAFINA') ||
    n.includes('BISLERI') ||
    n.includes('GREEN SIGNATURE')
  ) {
    if (n.includes('COCONUT')) return 'Juices & Tetra';
    return 'Packaged Water';
  }
  if (
    n.includes('STING') ||
    n.includes('RED BULL') ||
    n.includes('MONSTER') ||
    n.includes('HELL ')
  ) {
    return 'Energy Drinks';
  }
  if (
    n.includes('SMOODH') ||
    n.includes('BADAM') ||
    n.includes('LASSI') ||
    n.includes('BUTTER SCOTCH') ||
    n.includes('CHOCOLATE') ||
    n.includes('COFFEE')
  ) {
    return 'Dairy & Milk';
  }
  if (
    n.includes('MAAZA') ||
    n.includes('SLICE') ||
    n.includes('FROOTI') ||
    n.includes('APPY') ||
    n.includes('PULPY') ||
    n.includes('TETRA') ||
    n.includes('NIMBOOZ') ||
    n.includes('COCONUT WATER') ||
    n.includes('PINE APPLE') ||
    n.includes('GOWA') ||
    n.includes('LITCHI')
  ) {
    return 'Juices & Tetra';
  }
  return 'Carbonated Drinks';
}

export function exportProductsToXlsx(products: Product[], filename = 'Sri_Anjanadri_Stock_Summary.xlsx') {
  const rows = products.map((p) => ({
    'Item Name': p.name,
    Category: p.category,
    COVERTION: p.conversion,
    MRP: p.mrp,
    'Sale Price': p.salePrice,
    'Purchase Price': p.purchasePrice,
    'Profit/Case': getProfitPerCase(p),
    'Margin %': getMarginPercent(p),
    'Available Cases': p.availableCases,
    'Ready for Pickup': p.readyForPickup,
    'Out for Delivery': p.outForDelivery,
    'Remaining Cases': getRemainingCases(p),
    Distributed: p.distributed,
    'Batch Code': p.batchCode,
    'Expiry Date': p.expiryDate,
    'Stock Value (Cost)': Number((p.availableCases * p.purchasePrice).toFixed(2)),
    'Reorder Level': p.reorderLevel,
    Supplier: p.supplier,
    Notes: p.notes,
  }));

  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(rows);
  XLSX.utils.book_append_sheet(wb, ws, 'Stock Summary');
  XLSX.writeFile(wb, filename);
}

export function exportProductsToCsv(products: Product[], filename = 'Sri_Anjanadri_Stock_Summary.csv') {
  const rows = products.map((p) => ({
    'Item Name': p.name,
    Category: p.category,
    COVERTION: p.conversion,
    MRP: p.mrp,
    'Sale Price': p.salePrice,
    'Purchase Price': p.purchasePrice,
    'Available Cases': p.availableCases,
    'Ready for Pickup': p.readyForPickup,
    'Out for Delivery': p.outForDelivery,
    'Remaining Cases': getRemainingCases(p),
    Distributed: p.distributed,
    'Expiry Date': p.expiryDate,
    'Batch Code': p.batchCode,
  }));
  const ws = XLSX.utils.json_to_sheet(rows);
  const csv = XLSX.utils.sheet_to_csv(ws);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportBillsToXlsx(bills: Bill[], filename = 'Sri_Anjanadri_Bills.xlsx') {
  const rows = bills.map((b) => ({
    'Invoice No': b.invoiceNo,
    Date: formatDateShort(b.date),
    Party: b.partyName,
    Phone: b.partyPhone,
    Route: b.route,
    Items: b.items.reduce((acc, i) => acc + i.qtyCases, 0),
    Subtotal: b.subtotal,
    Discount: b.discount,
    GST: b.gstAmount,
    'Grand Total': b.grandTotal,
    Paid: b.paidAmount,
    Balance: Math.max(0, b.grandTotal - b.paidAmount),
    'Payment Mode': b.paymentMode,
    Status: b.status,
    Vehicle: b.vehicleNo,
  }));
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(rows);
  XLSX.utils.book_append_sheet(wb, ws, 'Bills Register');
  XLSX.writeFile(wb, filename);
}

export async function parseSpreadsheetFile(file: File): Promise<{
  products: Partial<Product>[];
  rowCount: number;
}> {
  const buffer = await file.arrayBuffer();
  const wb = XLSX.read(buffer, { type: 'array' });
  const firstSheet = wb.SheetNames[0];
  const ws = wb.Sheets[firstSheet];
  const rawRows = XLSX.utils.sheet_to_json<(string | number | undefined)[]>(ws, { header: 1 });

  // Locate header row (supports MyBillBook / Vyapar style leading blank rows!)
  let headerRowIdx = -1;
  for (let i = 0; i < Math.min(rawRows.length, 10); i++) {
    const row = (rawRows[i] || []).map((c) => String(c ?? '').toLowerCase().trim());
    if (row.some((c) => c.includes('item name') || c === 'name' || c === 'item' || c === 'product')) {
      headerRowIdx = i;
      break;
    }
  }
  if (headerRowIdx === -1) headerRowIdx = 0;

  const headers = (rawRows[headerRowIdx] || []).map((c) => String(c ?? '').toLowerCase().trim());
  const findCol = (patterns: string[]) => headers.findIndex((h) => patterns.some((p) => h.includes(p)));

  const idxName = findCol(['item name', 'product name', 'item', 'product', 'name']);
  const idxConv = findCol(['covertion', 'conversion', 'conv', 'pack', 'pcs']);
  const idxMrp = findCol(['mrp']);
  const idxSale = findCol(['sale price', 'sale rate', 'wholesale', 'selling', 'rate']);
  const idxPurchase = findCol(['purchase price', 'cost', 'purchase rate', 'buy']);
  const idxAvail = findCol(['available', 'stock', 'opening', 'qty']);
  const idxPickup = findCol(['pickup', 'ready']);
  const idxDeliv = findCol(['delivery', 'out for']);
  const idxDist = findCol(['distributed', 'sold']);
  const idxExpiry = findCol(['expiry', 'exp']);
  const idxBatch = findCol(['batch']);
  const idxCat = findCol(['category', 'group']);

  const toNum = (v: unknown) => {
    if (v === undefined || v === null || v === '') return undefined;
    const n = Number(String(v).replace(/[^0-9.-]/g, ''));
    return Number.isFinite(n) ? n : undefined;
  };

  const results: Partial<Product>[] = [];
  for (let r = headerRowIdx + 1; r < rawRows.length; r++) {
    const row = rawRows[r] || [];
    const name = String(row[idxName >= 0 ? idxName : 0] ?? '').trim();
    if (!name) continue;

    const categoryRaw = idxCat >= 0 ? String(row[idxCat] ?? '').trim() : '';
    const item: Partial<Product> = {
      name,
      category: (categoryRaw as ProductCategory) || inferCategory(name),
    };
    const conv = idxConv >= 0 ? toNum(row[idxConv]) : undefined;
    const mrp = idxMrp >= 0 ? toNum(row[idxMrp]) : undefined;
    const sale = idxSale >= 0 ? toNum(row[idxSale]) : undefined;
    const pur = idxPurchase >= 0 ? toNum(row[idxPurchase]) : undefined;
    const avail = idxAvail >= 0 ? toNum(row[idxAvail]) : undefined;
    const pickup = idxPickup >= 0 ? toNum(row[idxPickup]) : undefined;
    const deliv = idxDeliv >= 0 ? toNum(row[idxDeliv]) : undefined;
    const dist = idxDist >= 0 ? toNum(row[idxDist]) : undefined;

    if (conv !== undefined) item.conversion = conv;
    if (mrp !== undefined) item.mrp = mrp;
    if (sale !== undefined) item.salePrice = sale;
    if (pur !== undefined) item.purchasePrice = pur;
    if (avail !== undefined) item.availableCases = avail;
    if (pickup !== undefined) item.readyForPickup = pickup;
    if (deliv !== undefined) item.outForDelivery = deliv;
    if (dist !== undefined) item.distributed = dist;
    if (idxBatch >= 0 && row[idxBatch]) item.batchCode = String(row[idxBatch]).trim();
    if (idxExpiry >= 0 && row[idxExpiry]) {
      const expRaw = String(row[idxExpiry]).trim();
      if (/^\d{4}-\d{2}-\d{2}$/.test(expRaw)) item.expiryDate = expRaw;
    }

    results.push(item);
  }

  return { products: results, rowCount: results.length };
}

export function buildWhatsAppBillText(bill: Bill, businessName: string): string {
  const lines = [
    `*${businessName.toUpperCase()}*`,
    `Invoice: ${bill.invoiceNo}`,
    `Date: ${formatDateShort(bill.date)}`,
    `Party: ${bill.partyName}`,
    bill.route ? `Route: ${bill.route}` : '',
    `Status: ${bill.status === 'delivered' ? 'Delivered' : bill.status === 'out_for_delivery' ? 'Out for Delivery' : 'Ready for Pickup'}`,
    '----------------------',
    ...bill.items.map(
      (i) =>
        `${i.productName} x ${i.qtyCases} cs${i.freeCases ? ` (+${i.freeCases} free)` : ''} @ ${formatINR(i.rate)} = ${formatINR(i.lineTotal)}`
    ),
    '----------------------',
    bill.discount > 0 ? `Discount: -${formatINR(bill.discount)}` : '',
    bill.gstAmount > 0 ? `GST (${bill.gstPercent}%): ${formatINR(bill.gstAmount)}` : '',
    `*Grand Total: ${formatINR(bill.grandTotal)}*`,
    `Paid (${bill.paymentMode}): ${formatINR(bill.paidAmount)}`,
    bill.grandTotal - bill.paidAmount > 0
      ? `Balance Due: ${formatINR(bill.grandTotal - bill.paidAmount)}`
      : 'Payment Status: Paid in Full',
  ].filter(Boolean);

  return lines.join('\n');
}
