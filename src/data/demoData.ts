import type { ShopData } from '../types';
import { INDUSTRY_PRESETS } from './presets';

export const STORAGE_KEY = 'sajilobiz_state_v1';
export const THEME_KEY = 'sajilobiz_theme_v1';
export const LANG_KEY = 'sajilobiz_lang_v1';

function daysAgoISO(days: number, hour = 11): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(hour, 15 + days * 3, 0, 0);
  return d.toISOString();
}

export function createDemoData(): ShopData {
  const today = new Date().toISOString().slice(0, 10);
  const yesterday = daysAgoISO(1).slice(0, 10);

  return {
    shopName: 'Kathmandu General Store',
    owner: 'Demo Owner',
    phone: '9841234567',
    email: 'demo@smartpasal.com',
    address: 'Chabahil, Kathmandu',
    industry: 'retail',
    modules: [...INDUSTRY_PRESETS[0].modules],
    staffCount: '2–5',
    branches: 1,
    setupDone: true,
    lowAlertDefault: 10,
    invoiceCounter: 1047,
    payment: {
      bankName: 'NIC Asia Bank',
      accName: 'Kathmandu General Store',
      accNo: '0123456789012345',
      branch: 'Chabahil',
      esewaId: '9841234567',
      khaltiId: '9841234567',
    },
    products: [
      { id: 'p1', name: 'Basmati Rice 25kg', sku: 'GR-001', barcode: '8901000101', category: 'Grocery', unit: 'bag', buy: 1920, sell: 2150, qty: 23, minAlert: 8, supplier: 'Pashupati Traders' },
      { id: 'p2', name: 'Sunflower Oil 1L', sku: 'OL-002', barcode: '8901000102', category: 'Oil & Ghee', unit: 'L', buy: 280, sell: 320, qty: 6, minAlert: 12, supplier: 'Pashupati Traders' },
      { id: 'p3', name: 'Mansuli Rice 1kg', sku: 'GR-003', barcode: '8901000103', category: 'Grocery', unit: 'kg', buy: 82, sell: 95, qty: 84, minAlert: 20, supplier: 'Pashupati Traders' },
      { id: 'p4', name: 'Red Lentils (Musuro)', sku: 'GR-004', barcode: '8901000104', category: 'Grocery', unit: 'kg', buy: 155, sell: 185, qty: 32, minAlert: 10, supplier: 'Annapurna Wholesale' },
      { id: 'p5', name: 'Wai Wai Noodles Pack', sku: 'SN-005', barcode: '8901000105', category: 'Snacks', unit: 'pack', buy: 18, sell: 25, qty: 140, minAlert: 30, supplier: 'Annapurna Wholesale' },
      { id: 'p6', name: 'Mustard Oil 1L', sku: 'OL-006', barcode: '8901000106', category: 'Oil & Ghee', unit: 'L', buy: 340, sell: 390, qty: 4, minAlert: 10, supplier: 'Pashupati Traders' },
      { id: 'p7', name: 'Bathing Soap 100g', sku: 'PC-007', barcode: '8901000107', category: 'Personal Care', unit: 'pcs', buy: 48, sell: 60, qty: 42, minAlert: 12, supplier: 'Valley Distributors' },
      { id: 'p8', name: 'Chiuri Honey 500g', sku: 'GR-008', barcode: '8901000108', category: 'Grocery', unit: 'pcs', buy: 420, sell: 520, qty: 0, minAlert: 5, supplier: 'Valley Distributors' },
      { id: 'p9', name: 'Ilam Black Tea 500g', sku: 'BV-009', barcode: '8901000109', category: 'Beverages', unit: 'pack', buy: 260, sell: 325, qty: 18, minAlert: 6, supplier: 'Annapurna Wholesale' },
      { id: 'p10', name: 'Detergent Powder 1kg', sku: 'HH-010', barcode: '8901000110', category: 'Household', unit: 'pack', buy: 185, sell: 230, qty: 7, minAlert: 10, supplier: 'Valley Distributors' },
      { id: 'p11', name: 'Sugar 1kg', sku: 'GR-011', barcode: '8901000111', category: 'Grocery', unit: 'kg', buy: 98, sell: 112, qty: 55, minAlert: 15, supplier: 'Pashupati Traders' },
      { id: 'p12', name: 'DDC Ghee 500ml', sku: 'DA-012', barcode: '8901000112', category: 'Dairy', unit: 'pcs', buy: 560, sell: 640, qty: 11, minAlert: 5, supplier: 'Valley Distributors' },
    ],
    customers: [
      { id: 'c1', name: 'Sunita Shrestha', phone: '9841002211', address: 'Bauddha, Kathmandu', balance: 2850, notes: 'Monthly grocery account', createdAt: daysAgoISO(32) },
      { id: 'c2', name: 'Bikash Tamang', phone: '9818223344', address: 'Jorpati, Kathmandu', balance: 1640, notes: 'Tea stall owner', createdAt: daysAgoISO(24) },
      { id: 'c3', name: 'Ramesh Adhikari', phone: '9851112233', address: 'Chabahil Chowk', balance: 3742, notes: 'Pays on 1st of month', createdAt: daysAgoISO(19) },
      { id: 'c4', name: 'Gita Gurung', phone: '9803445566', address: 'Mitrapark', balance: 0, notes: 'Regular cash buyer', createdAt: daysAgoISO(15) },
      { id: 'c5', name: 'Prakash Maharjan', phone: '9849556677', address: 'Sukedhara', balance: 950, notes: '', createdAt: daysAgoISO(9) },
    ],
    suppliers: [
      { id: 's1', name: 'Hari Prasad', company: 'Pashupati Traders', phone: '9851099881', address: 'Kalimati, Kathmandu', balance: 9400, createdAt: daysAgoISO(90) },
      { id: 's2', name: 'Dipak Agrawal', company: 'Annapurna Wholesale', phone: '9851077662', address: 'New Road, Kathmandu', balance: 6075, createdAt: daysAgoISO(75) },
      { id: 's3', name: 'Kamal KC', company: 'Valley Distributors', phone: '9801122339', address: 'Balkhu, Kathmandu', balance: 0, createdAt: daysAgoISO(60) },
    ],
    sales: [
      {
        id: 'sl1', invoiceNo: 'SB-1046', date: daysAgoISO(0, 10), customerId: 'c4', customerName: 'Gita Gurung',
        lines: [
          { productId: 'p1', name: 'Basmati Rice 25kg', qty: 1, price: 2150, buy: 1920, unit: 'bag' },
          { productId: 'p2', name: 'Sunflower Oil 1L', qty: 2, price: 320, buy: 280, unit: 'L' },
          { productId: 'p7', name: 'Bathing Soap 100g', qty: 3, price: 60, buy: 48, unit: 'pcs' },
        ],
        subtotal: 2970, discount: 70, total: 2900, paid: 2900, method: 'esewa',
      },
      {
        id: 'sl2', invoiceNo: 'SB-1045', date: daysAgoISO(0, 8), customerName: 'Walk-in Customer',
        lines: [
          { productId: 'p5', name: 'Wai Wai Noodles Pack', qty: 12, price: 25, buy: 18, unit: 'pack' },
          { productId: 'p9', name: 'Ilam Black Tea 500g', qty: 2, price: 325, buy: 260, unit: 'pack' },
          { productId: 'p11', name: 'Sugar 1kg', qty: 2, price: 112, buy: 98, unit: 'kg' },
        ],
        subtotal: 1174, discount: 0, total: 1174, paid: 1174, method: 'cash',
      },
      {
        id: 'sl3', invoiceNo: 'SB-1044', date: daysAgoISO(1, 16), customerId: 'c1', customerName: 'Sunita Shrestha',
        lines: [
          { productId: 'p6', name: 'Mustard Oil 1L', qty: 2, price: 390, buy: 340, unit: 'L' },
          { productId: 'p4', name: 'Red Lentils (Musuro)', qty: 3, price: 185, buy: 155, unit: 'kg' },
          { productId: 'p12', name: 'DDC Ghee 500ml', qty: 1, price: 640, buy: 560, unit: 'pcs' },
        ],
        subtotal: 1975, discount: 0, total: 1975, paid: 1000, method: 'udhar',
      },
      {
        id: 'sl4', invoiceNo: 'SB-1043', date: daysAgoISO(2, 14), customerName: 'Walk-in Customer',
        lines: [
          { productId: 'p1', name: 'Basmati Rice 25kg', qty: 2, price: 2150, buy: 1920, unit: 'bag' },
          { productId: 'p10', name: 'Detergent Powder 1kg', qty: 4, price: 230, buy: 185, unit: 'pack' },
        ],
        subtotal: 5220, discount: 120, total: 5100, paid: 5100, method: 'khalti',
      },
      {
        id: 'sl5', invoiceNo: 'SB-1042', date: daysAgoISO(3, 12), customerId: 'c2', customerName: 'Bikash Tamang',
        lines: [
          { productId: 'p9', name: 'Ilam Black Tea 500g', qty: 5, price: 325, buy: 260, unit: 'pack' },
          { productId: 'p11', name: 'Sugar 1kg', qty: 10, price: 112, buy: 98, unit: 'kg' },
        ],
        subtotal: 2745, discount: 45, total: 2700, paid: 2060, method: 'udhar',
      },
      {
        id: 'sl6', invoiceNo: 'SB-1041', date: daysAgoISO(4, 15), customerName: 'Walk-in Customer',
        lines: [
          { productId: 'p3', name: 'Mansuli Rice 1kg', qty: 25, price: 95, buy: 82, unit: 'kg' },
          { productId: 'p2', name: 'Sunflower Oil 1L', qty: 6, price: 320, buy: 280, unit: 'L' },
        ],
        subtotal: 4295, discount: 95, total: 4200, paid: 4200, method: 'fonepay',
      },
      {
        id: 'sl7', invoiceNo: 'SB-1040', date: daysAgoISO(5, 11), customerId: 'c3', customerName: 'Ramesh Adhikari',
        lines: [
          { productId: 'p1', name: 'Basmati Rice 25kg', qty: 2, price: 2150, buy: 1920, unit: 'bag' },
          { productId: 'p4', name: 'Red Lentils (Musuro)', qty: 5, price: 185, buy: 155, unit: 'kg' },
          { productId: 'p7', name: 'Bathing Soap 100g', qty: 8, price: 60, buy: 48, unit: 'pcs' },
        ],
        subtotal: 5705, discount: 0, total: 5705, paid: 3000, method: 'udhar',
      },
      {
        id: 'sl8', invoiceNo: 'SB-1039', date: daysAgoISO(6, 17), customerName: 'Walk-in Customer',
        lines: [
          { productId: 'p12', name: 'DDC Ghee 500ml', qty: 3, price: 640, buy: 560, unit: 'pcs' },
          { productId: 'p5', name: 'Wai Wai Noodles Pack', qty: 20, price: 25, buy: 18, unit: 'pack' },
        ],
        subtotal: 2420, discount: 0, total: 2420, paid: 2420, method: 'cash',
      },
    ],
    purchases: [
      {
        id: 'po1', billNo: 'PO-209', date: daysAgoISO(3, 9), supplierId: 's1', supplierName: 'Pashupati Traders',
        lines: [
          { productId: 'p1', name: 'Basmati Rice 25kg', qty: 10, cost: 1920, unit: 'bag' },
          { productId: 'p2', name: 'Sunflower Oil 1L', qty: 12, cost: 280, unit: 'L' },
        ],
        total: 22560, paid: 13160,
      },
      {
        id: 'po2', billNo: 'PO-208', date: daysAgoISO(7, 13), supplierId: 's2', supplierName: 'Annapurna Wholesale',
        lines: [
          { productId: 'p5', name: 'Wai Wai Noodles Pack', qty: 100, cost: 18, unit: 'pack' },
          { productId: 'p9', name: 'Ilam Black Tea 500g', qty: 15, cost: 260, unit: 'pack' },
          { productId: 'p4', name: 'Red Lentils (Musuro)', qty: 20, cost: 155, unit: 'kg' },
        ],
        total: 8800, paid: 2725,
      },
    ],
    customerPayments: [
      { id: 'cp1', partyId: 'c1', partyName: 'Sunita Shrestha', amount: 1500, method: 'esewa', date: daysAgoISO(4), note: 'Partial udhar paid' },
      { id: 'cp2', partyId: 'c3', partyName: 'Ramesh Adhikari', amount: 2000, method: 'cash', date: daysAgoISO(2), note: 'Cash received at counter' },
    ],
    supplierPayments: [
      { id: 'sp1', partyId: 's1', partyName: 'Pashupati Traders', amount: 10000, method: 'fonepay', date: daysAgoISO(5), note: 'Bank transfer' },
    ],
    employees: [
      { id: 'e1', name: 'Suman Rai', role: 'Cashier', phone: '9841778899', salary: 22000, joinedAt: '2025-04-12' },
      { id: 'e2', name: 'Anita Magar', role: 'Sales Helper', phone: '9813665544', salary: 18000, joinedAt: '2025-08-01' },
      { id: 'e3', name: 'Dipesh Thapa', role: 'Delivery Rider', phone: '9808991122', salary: 19500, joinedAt: '2026-01-15' },
    ],
    attendance: {
      [today]: { e1: 'present', e2: 'present', e3: 'half' },
      [yesterday]: { e1: 'present', e2: 'absent', e3: 'present' },
    },
    expenses: [
      { id: 'ex1', category: 'Rent', title: 'Shop rent (Mangsir)', amount: 25000, date: daysAgoISO(5).slice(0, 10) },
      { id: 'ex2', category: 'Electricity', title: 'NEA electricity bill', amount: 2850, date: daysAgoISO(3).slice(0, 10) },
      { id: 'ex3', category: 'Transport', title: 'Tempo freight from Kalimati', amount: 1200, date: daysAgoISO(2).slice(0, 10) },
      { id: 'ex4', category: 'Tea & Snacks', title: 'Staff khaja & tea', amount: 640, date: today },
    ],
    activities: [
      { id: 'a1', text: 'Bill SB-1046 completed for Gita Gurung (Rs. 2,900 · eSewa)', time: daysAgoISO(0, 10) },
      { id: 'a2', text: 'Bill SB-1045 completed for Walk-in Customer (Rs. 1,174 · Cash)', time: daysAgoISO(0, 8) },
      { id: 'a3', text: 'Low stock alert: Chiuri Honey 500g is out of stock', time: daysAgoISO(0, 7) },
      { id: 'a4', text: 'Received Rs. 2,000 udhar payment from Ramesh Adhikari', time: daysAgoISO(2) },
      { id: 'a5', text: 'Recorded purchase PO-209 from Pashupati Traders', time: daysAgoISO(3, 9) },
    ],
  };
}

export function loadShopData(): ShopData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<ShopData>;
      if (parsed && Array.isArray(parsed.products) && Array.isArray(parsed.modules)) {
        return { ...createDemoData(), ...parsed };
      }
    }
  } catch {
    // ignore corrupted local storage
  }
  return createDemoData();
}

export function saveShopData(data: ShopData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // ignore quota errors
  }
}
