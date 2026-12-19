import type { Bill, BusinessSettings, Party, Product, StockMovementLog } from '../types';

export const DEFAULT_SETTINGS: BusinessSettings = {
  businessName: 'Sri Anjanadri Enterprises',
  tagline: 'Wholesale Cool Drinks & Beverages Distributor',
  phone: '+91 98480 00000',
  address: 'Main Godown Road, Market Yard',
  gstin: '',
  invoicePrefix: 'SAE',
  defaultGstPercent: 0,
  pinEnabled: false,
  ownerPin: '1234',
  expiryAlertDays: 30,
  dataSourceNote: 'Prices, MRP & conversions imported from StockSummaryReport_16_12_26.xlsx',
};

export const INITIAL_PARTIES: Party[] = [
  {
    id: 'party-1',
    name: 'Sri Lakshmi Kirana & General',
    phone: '9848123456',
    route: 'Market Yard Route',
    address: 'Shop 14, Main Bazaar',
    gstin: '',
    balanceDue: 4250,
    totalBusiness: 68400,
  },
  {
    id: 'party-2',
    name: 'Balaji Super Mart',
    phone: '9849234567',
    route: 'Station Road Route',
    address: 'Opp. Railway Gate',
    gstin: '',
    balanceDue: 0,
    totalBusiness: 112600,
  },
  {
    id: 'party-3',
    name: 'Venkateswara Cool Bar & Bakery',
    phone: '9701345678',
    route: 'Bus Stand Route',
    address: 'RTC Complex Corner',
    gstin: '',
    balanceDue: 6800,
    totalBusiness: 54900,
  },
  {
    id: 'party-4',
    name: 'Annapurna Provision Store',
    phone: '9989456789',
    route: 'Market Yard Route',
    address: 'Cross Road 3',
    gstin: '',
    balanceDue: 2100,
    totalBusiness: 39200,
  },
  {
    id: 'party-5',
    name: 'Sai Ram Tiffins & Tea Stall',
    phone: '9000567890',
    route: 'Industrial Area Route',
    address: 'Gate 2, Auto Nagar',
    gstin: '',
    balanceDue: 1640,
    totalBusiness: 28750,
  },
  {
    id: 'party-6',
    name: 'Durga Wines & Cool Drinks',
    phone: '9440678901',
    route: 'Highway Route',
    address: 'NH Bypass Junction',
    gstin: '',
    balanceDue: 0,
    totalBusiness: 148500,
  },
];

function hoursAgo(h: number): string {
  return new Date(Date.now() - h * 3600 * 1000).toISOString();
}

function findProduct(products: Product[], nameIncludes: string): Product | undefined {
  return products.find((p) => p.name.toUpperCase().includes(nameIncludes.toUpperCase()));
}

export function buildInitialBills(products: Product[]): Bill[] {
  const pepsi250 = findProduct(products, 'PEPSI 250ML');
  const thumsup250 = findProduct(products, 'THUMSUP 250ML');
  const sprite250 = findProduct(products, 'SPRITE 250ML');
  const sting = findProduct(products, '06 STING 250ML');
  const maaza250 = findProduct(products, 'MAAZA 250ML');
  const bisleri1 = findProduct(products, 'BISLERI 1LTR');
  const binduJeera = findProduct(products, '02 BINDU JEERA 250ML');
  const redBull = findProduct(products, 'RED BULL');
  const frootiTetra = findProduct(products, 'FROOTI 125ML 10RS TETRA');

  const line = (p: Product | undefined, qty: number, free = 0) => {
    if (!p) return null;
    return {
      productId: p.id,
      productName: p.name,
      conversion: p.conversion,
      qtyCases: qty,
      freeCases: free,
      rate: p.salePrice,
      purchasePrice: p.purchasePrice,
      lineTotal: qty * p.salePrice,
    };
  };

  const b1Items = [line(pepsi250, 8), line(sting, 5), line(bisleri1, 10)].filter(Boolean) as Bill['items'];
  const b1Sub = b1Items.reduce((s, i) => s + i.lineTotal, 0);

  const b2Items = [line(thumsup250, 10), line(sprite250, 8), line(maaza250, 6)].filter(Boolean) as Bill['items'];
  const b2Sub = b2Items.reduce((s, i) => s + i.lineTotal, 0);

  const b3Items = [line(binduJeera, 12, 1), line(frootiTetra, 10)].filter(Boolean) as Bill['items'];
  const b3Sub = b3Items.reduce((s, i) => s + i.lineTotal, 0);

  const b4Items = [line(redBull, 2), line(pepsi250, 6), line(thumsup250, 6)].filter(Boolean) as Bill['items'];
  const b4Sub = b4Items.reduce((s, i) => s + i.lineTotal, 0);

  const b5Items = [line(bisleri1, 15), line(sprite250, 4)].filter(Boolean) as Bill['items'];
  const b5Sub = b5Items.reduce((s, i) => s + i.lineTotal, 0);

  return [
    {
      id: 'bill-101',
      invoiceNo: 'SAE-1041',
      date: hoursAgo(2),
      partyId: 'party-1',
      partyName: 'Sri Lakshmi Kirana & General',
      partyPhone: '9848123456',
      route: 'Market Yard Route',
      items: b1Items,
      subtotal: b1Sub,
      discount: 100,
      gstPercent: 0,
      gstAmount: 0,
      grandTotal: Math.max(0, b1Sub - 100),
      paidAmount: Math.max(0, b1Sub - 100 - 4250),
      paymentMode: 'Credit',
      status: 'pickup',
      vehicleNo: 'Counter Pickup',
      notes: 'Driver coming at 4 PM',
    },
    {
      id: 'bill-102',
      invoiceNo: 'SAE-1042',
      date: hoursAgo(4),
      partyId: 'party-3',
      partyName: 'Venkateswara Cool Bar & Bakery',
      partyPhone: '9701345678',
      route: 'Bus Stand Route',
      items: b2Items,
      subtotal: b2Sub,
      discount: 0,
      gstPercent: 0,
      gstAmount: 0,
      grandTotal: b2Sub,
      paidAmount: Math.max(0, b2Sub - 6800),
      paymentMode: 'Credit',
      status: 'out_for_delivery',
      vehicleNo: 'AP 09 TE 4421',
      notes: 'Deliver before evening rush',
    },
    {
      id: 'bill-103',
      invoiceNo: 'SAE-1043',
      date: hoursAgo(6),
      partyId: 'party-4',
      partyName: 'Annapurna Provision Store',
      partyPhone: '9989456789',
      route: 'Market Yard Route',
      items: b3Items,
      subtotal: b3Sub,
      discount: 120,
      gstPercent: 0,
      gstAmount: 0,
      grandTotal: Math.max(0, b3Sub - 120),
      paidAmount: Math.max(0, b3Sub - 120 - 2100),
      paymentMode: 'UPI',
      status: 'out_for_delivery',
      vehicleNo: 'AP 09 TE 4421',
      notes: '1 free Bindu Jeera scheme applied',
    },
    {
      id: 'bill-104',
      invoiceNo: 'SAE-1044',
      date: hoursAgo(18),
      partyId: 'party-6',
      partyName: 'Durga Wines & Cool Drinks',
      partyPhone: '9440678901',
      route: 'Highway Route',
      items: b4Items,
      subtotal: b4Sub,
      discount: 200,
      gstPercent: 0,
      gstAmount: 0,
      grandTotal: Math.max(0, b4Sub - 200),
      paidAmount: Math.max(0, b4Sub - 200),
      paymentMode: 'UPI',
      status: 'delivered',
      vehicleNo: 'TS 07 UB 8810',
      notes: 'Signed by shop manager',
    },
    {
      id: 'bill-105',
      invoiceNo: 'SAE-1045',
      date: hoursAgo(26),
      partyId: 'party-2',
      partyName: 'Balaji Super Mart',
      partyPhone: '9849234567',
      route: 'Station Road Route',
      items: b5Items,
      subtotal: b5Sub,
      discount: 0,
      gstPercent: 0,
      gstAmount: 0,
      grandTotal: b5Sub,
      paidAmount: b5Sub,
      paymentMode: 'Cash',
      status: 'delivered',
      vehicleNo: 'TS 07 UB 8810',
      notes: '',
    },
  ];
}

export function buildInitialLogs(): StockMovementLog[] {
  return [
    {
      id: 'log-1',
      productId: 'sku-006',
      productName: '06 STING 250ML',
      type: 'pickup',
      quantityDelta: 5,
      note: 'Staged for SAE-1041 (Sri Lakshmi Kirana)',
      timestamp: hoursAgo(2),
    },
    {
      id: 'log-2',
      productId: 'sku-146',
      productName: 'THUMSUP 250ML',
      type: 'dispatch',
      quantityDelta: 10,
      note: 'Loaded on AP 09 TE 4421 for Bus Stand Route',
      timestamp: hoursAgo(4),
    },
    {
      id: 'log-3',
      productId: 'sku-022',
      productName: 'BISLERI 1LTR',
      type: 'deliver',
      quantityDelta: 15,
      note: 'Delivered to Balaji Super Mart (SAE-1045)',
      timestamp: hoursAgo(26),
    },
  ];
}
