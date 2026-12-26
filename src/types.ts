export type Lang = 'en' | 'ne';
export type VoiceLang = 'en' | 'ne' | 'hi';

export type ModuleId =
  | 'dashboard'
  | 'pos'
  | 'inventory'
  | 'products'
  | 'purchases'
  | 'customers'
  | 'suppliers'
  | 'udhar'
  | 'staff'
  | 'expenses'
  | 'reports'
  | 'settings';

export type AttendanceStatus = 'present' | 'half' | 'absent';
export type PaymentMethod = 'cash' | 'esewa' | 'khalti' | 'fonepay' | 'udhar';

export interface Product {
  id: string;
  name: string;
  sku: string;
  barcode: string;
  category: string;
  unit: string;
  buy: number;
  sell: number;
  qty: number;
  minAlert: number;
  supplier: string;
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  address: string;
  balance: number; // Positive = customer owes shop (udhar)
  notes?: string;
  createdAt: string;
}

export interface Supplier {
  id: string;
  name: string;
  phone: string;
  company: string;
  address: string;
  balance: number; // Positive = shop owes supplier
  createdAt: string;
}

export interface SaleLine {
  productId: string;
  name: string;
  qty: number;
  price: number;
  buy: number;
  unit: string;
}

export interface Sale {
  id: string;
  invoiceNo: string;
  date: string; // ISO string
  customerId?: string;
  customerName: string;
  lines: SaleLine[];
  subtotal: number;
  discount: number;
  total: number;
  paid: number;
  method: PaymentMethod;
}

export interface PurchaseLine {
  productId: string;
  name: string;
  qty: number;
  cost: number;
  unit: string;
}

export interface Purchase {
  id: string;
  billNo: string;
  date: string;
  supplierId?: string;
  supplierName: string;
  lines: PurchaseLine[];
  total: number;
  paid: number;
}

export interface LedgerPayment {
  id: string;
  partyId: string;
  partyName: string;
  amount: number;
  method: Exclude<PaymentMethod, 'udhar'>;
  date: string;
  note?: string;
}

export interface Employee {
  id: string;
  name: string;
  role: string;
  phone: string;
  salary: number;
  joinedAt: string;
}

export interface Expense {
  id: string;
  category: string;
  title: string;
  amount: number;
  date: string;
  note?: string;
}

export interface ActivityItem {
  id: string;
  text: string;
  time: string;
}

export interface PaymentBankDetails {
  bankName: string;
  accName: string;
  accNo: string;
  branch: string;
  esewaId: string;
  khaltiId: string;
}

export interface ShopData {
  shopName: string;
  owner: string;
  phone: string;
  email: string;
  address: string;
  industry: string;
  modules: ModuleId[];
  staffCount: string;
  branches: number;
  setupDone: boolean;
  lowAlertDefault: number;
  invoiceCounter: number;
  payment: PaymentBankDetails;
  products: Product[];
  customers: Customer[];
  suppliers: Supplier[];
  sales: Sale[];
  purchases: Purchase[];
  customerPayments: LedgerPayment[];
  supplierPayments: LedgerPayment[];
  employees: Employee[];
  attendance: Record<string, Record<string, AttendanceStatus>>; // { 'YYYY-MM-DD': { empId: status } }
  expenses: Expense[];
  activities: ActivityItem[];
}

export interface IndustryPreset {
  id: string;
  label: string;
  labelNe: string;
  description: string;
  descriptionNe: string;
  modules: ModuleId[];
  categories: string[];
}
