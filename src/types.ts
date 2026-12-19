export type ProductCategory =
  | 'Carbonated Drinks'
  | 'Juices & Tetra'
  | 'Packaged Water'
  | 'Energy Drinks'
  | 'Dairy & Milk'
  | 'Snacks & Chips'
  | 'Free / Scheme'
  | 'Misc / Charges';

export interface Product {
  id: string;
  name: string;
  category: ProductCategory;
  conversion: number; // units per case/pack
  mrp: number; // per unit MRP in INR
  salePrice: number; // wholesale sale price per case
  purchasePrice: number; // distributor purchase cost per case
  availableCases: number; // current physical stock in godown + staged + out for delivery
  readyForPickup: number; // cases allocated and ready at godown counter
  outForDelivery: number; // cases loaded on van / out for delivery
  distributed: number; // total delivered / sold cases
  reorderLevel: number; // low stock alert threshold
  batchCode: string;
  expiryDate: string; // YYYY-MM-DD or empty for non-expiring misc items
  supplier: string;
  notes: string;
  updatedAt: string;
}

export type BillStatus = 'pickup' | 'out_for_delivery' | 'delivered';

export interface BillItem {
  productId: string;
  productName: string;
  conversion: number;
  qtyCases: number;
  freeCases: number;
  rate: number;
  purchasePrice: number;
  lineTotal: number;
}

export interface Bill {
  id: string;
  invoiceNo: string;
  date: string; // ISO string
  partyId: string;
  partyName: string;
  partyPhone: string;
  route: string;
  items: BillItem[];
  subtotal: number;
  discount: number;
  gstPercent: number;
  gstAmount: number;
  grandTotal: number;
  paidAmount: number;
  paymentMode: 'Cash' | 'UPI' | 'Credit' | 'Bank';
  status: BillStatus;
  vehicleNo: string;
  notes: string;
}

export interface Party {
  id: string;
  name: string;
  phone: string;
  route: string;
  address: string;
  gstin: string;
  balanceDue: number;
  totalBusiness: number;
}

export interface StockMovementLog {
  id: string;
  productId: string;
  productName: string;
  type: 'receive' | 'pickup' | 'dispatch' | 'deliver' | 'adjust' | 'price_change' | 'bill';
  quantityDelta: number;
  note: string;
  timestamp: string;
}

export interface BusinessSettings {
  businessName: string;
  tagline: string;
  phone: string;
  address: string;
  gstin: string;
  invoicePrefix: string;
  defaultGstPercent: number;
  pinEnabled: boolean;
  ownerPin: string;
  expiryAlertDays: number;
  dataSourceNote: string;
}

export type TabId = 'home' | 'stock' | 'bills' | 'insights' | 'more';

export type StockFilter =
  | 'all'
  | 'remaining'
  | 'pickup'
  | 'delivery'
  | 'expiring'
  | 'top'
  | 'low_demand'
  | 'price_alert'
  | 'low_stock';
