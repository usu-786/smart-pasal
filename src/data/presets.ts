import type { IndustryPreset, ModuleId } from '../types';

export interface ModuleMeta {
  id: ModuleId;
  label: string;
  labelNe: string;
  description: string;
  descriptionNe: string;
  group: 'main' | 'people' | 'operations';
  locked?: boolean;
}

export const MODULES: ModuleMeta[] = [
  { id: 'dashboard', label: 'Dashboard', labelNe: 'ड्यासबोर्ड', description: "Today's money, alerts, shortcuts, and charts", descriptionNe: 'आजको कारोबार, सूचना र चार्ट', group: 'main', locked: true },
  { id: 'pos', label: 'Sales (POS)', labelNe: 'बिक्री (POS)', description: 'Billing, cash / eSewa / Khalti, udhar & bill printing', descriptionNe: 'बिलिङ, नगद / ईसेवा / खल्ती र उधारो', group: 'main' },
  { id: 'inventory', label: 'Inventory', labelNe: 'स्टक', description: 'Stock overview, low/out lists, warehouse value', descriptionNe: 'स्टक विवरण, कम सामान र मूल्य', group: 'main' },
  { id: 'products', label: 'Products', labelNe: 'सामानहरू', description: 'Items with SKU, units, prices & barcode', descriptionNe: 'SKU, मूल्य र एकाइसहित सामान', group: 'main' },
  { id: 'purchases', label: 'Purchases', labelNe: 'खरिद', description: 'Buying stock, supplier bills & payments', descriptionNe: 'सप्लायरबाट सामान खरिद र बिल', group: 'main' },
  { id: 'customers', label: 'Customers', labelNe: 'ग्राहकहरू', description: 'Directory, ledger & udhar balance', descriptionNe: 'ग्राहक सूची र उधारो हिसाब', group: 'people' },
  { id: 'suppliers', label: 'Suppliers', labelNe: 'सप्लायरहरू', description: 'Directory & payable balances', descriptionNe: 'सप्लायर सूची र तिर्न बाँकी रकम', group: 'people' },
  { id: 'udhar', label: 'Udhar / Credit', labelNe: 'उधारो / बाँकी', description: 'Credit to collect & supplier bills to pay', descriptionNe: 'लिन र तिर्न बाँकी हिसाब', group: 'people' },
  { id: 'staff', label: 'Staff & Attendance', labelNe: 'कर्मचारी र हाजिरी', description: 'Team directory, daily attendance & salary', descriptionNe: 'कर्मचारी, दैनिक हाजिरी र तलब', group: 'operations' },
  { id: 'expenses', label: 'Expenses', labelNe: 'खर्चहरू', description: 'Shop expenses by category', descriptionNe: 'भाडा, बिजुली र दैनिक खर्च', group: 'operations' },
  { id: 'reports', label: 'Reports', labelNe: 'रिपोर्ट', description: 'Sales, profit, stock summary & CSV export', descriptionNe: 'बिक्री, नाफा र CSV निर्यात', group: 'operations' },
  { id: 'settings', label: 'Settings', labelNe: 'सेटिङ्स', description: 'Profile, language, theme, bank & modules', descriptionNe: 'प्रोफाइल, भाषा, थिम र मोड्युल', group: 'operations', locked: true },
];

export const ALL_MODULE_IDS: ModuleId[] = MODULES.map(m => m.id);

export const INDUSTRY_PRESETS: IndustryPreset[] = [
  {
    id: 'retail',
    label: 'Retail shop',
    labelNe: 'खुद्रा पसल',
    description: 'Kirana, grocery, clothing, hardware & daily shops',
    descriptionNe: 'किराना, कपडा, हार्डवेयर र दैनिक पसल',
    modules: ['dashboard', 'pos', 'inventory', 'products', 'purchases', 'customers', 'suppliers', 'udhar', 'staff', 'expenses', 'reports', 'settings'],
    categories: ['Grocery', 'Oil & Ghee', 'Beverages', 'Snacks', 'Dairy', 'Personal Care', 'Household', 'Stationery', 'Other'],
  },
  {
    id: 'restaurant',
    label: 'Restaurant & café',
    labelNe: 'रेस्टुरेन्ट र क्याफे',
    description: 'Meals, tea shops, bakeries & takeaway counters',
    descriptionNe: 'खाना, चिया पसल, बेकरी र टेकअवे',
    modules: ['dashboard', 'pos', 'products', 'inventory', 'purchases', 'suppliers', 'staff', 'expenses', 'reports', 'settings'],
    categories: ['Momo & Snacks', 'Main Course', 'Hot Drinks', 'Cold Drinks', 'Bakery', 'Ingredients', 'Packaging', 'Other'],
  },
  {
    id: 'clinic',
    label: 'Hospital & clinic',
    labelNe: 'अस्पताल र क्लिनिक',
    description: 'Medical halls, pharmacies, dental & lab clinics',
    descriptionNe: 'मेडिकल, फार्मेसी, डेन्टल र ल्याब',
    modules: ['dashboard', 'pos', 'inventory', 'products', 'purchases', 'customers', 'suppliers', 'staff', 'expenses', 'reports', 'settings'],
    categories: ['Medicines', 'Syrups & Drops', 'Vitamins', 'Surgical Items', 'Consultation', 'Lab Test', 'Other'],
  },
  {
    id: 'school',
    label: 'School & tuition',
    labelNe: 'विद्यालय र ट्युसन',
    description: 'Schools, coaching centers & fee tracking',
    descriptionNe: 'स्कुल, कोचिङ र शुल्क व्यवस्थापन',
    modules: ['dashboard', 'pos', 'customers', 'udhar', 'staff', 'expenses', 'reports', 'settings'],
    categories: ['Tuition Fee', 'Admission Fee', 'Exam Fee', 'Books & Uniform', 'Transport', 'Other'],
  },
  {
    id: 'manufacturing',
    label: 'Manufacturing',
    labelNe: 'उत्पादन / उद्योग',
    description: 'Factories, small workshops & raw-to-finished goods',
    descriptionNe: 'कारखाना, वर्कसप र उत्पादन एकाइ',
    modules: ['dashboard', 'inventory', 'products', 'purchases', 'customers', 'suppliers', 'udhar', 'staff', 'expenses', 'reports', 'settings'],
    categories: ['Raw Material', 'Finished Goods', 'Packaging', 'Spare Parts', 'Tools', 'Other'],
  },
  {
    id: 'construction',
    label: 'Construction',
    labelNe: 'निर्माण व्यवसाय',
    description: 'Contractors, cement/rod depots & site expenses',
    descriptionNe: 'ठेकेदार, सिमेन्ट, रड र साइट खर्च',
    modules: ['dashboard', 'pos', 'inventory', 'products', 'purchases', 'customers', 'suppliers', 'udhar', 'staff', 'expenses', 'reports', 'settings'],
    categories: ['Cement', 'Steel & Rod', 'Sand & Aggregate', 'Bricks', 'Paints', 'Hardware', 'Labour', 'Other'],
  },
  {
    id: 'wholesale',
    label: 'Wholesale & distribution',
    labelNe: 'थोक र वितरण',
    description: 'Distributors, dealers & bulk credit billing',
    descriptionNe: 'डिलर, डिस्ट्रिब्युटर र थोक उधारो',
    modules: ['dashboard', 'pos', 'inventory', 'products', 'purchases', 'customers', 'suppliers', 'udhar', 'staff', 'expenses', 'reports', 'settings'],
    categories: ['Bulk Grains', 'FMCG Cartons', 'Beverage Crates', 'Personal Care', 'Electrical', 'Other'],
  },
  {
    id: 'agriculture',
    label: 'Agriculture & farm',
    labelNe: 'कृषि र फार्म',
    description: 'Agro-vets, poultry, dairy & fresh produce',
    descriptionNe: 'एग्रोभेट, कुखुरा, डेरी र तरकारी',
    modules: ['dashboard', 'pos', 'inventory', 'products', 'purchases', 'customers', 'suppliers', 'udhar', 'expenses', 'reports', 'settings'],
    categories: ['Seeds', 'Fertilizer', 'Animal Feed', 'Fresh Produce', 'Dairy', 'Tools', 'Other'],
  },
  {
    id: 'transport',
    label: 'Transport & logistics',
    labelNe: 'यातायात र लजिस्टिक्स',
    description: 'Delivery vans, cargo fleets & courier desks',
    descriptionNe: 'ढुवानी, कुरियर र गाडी भाडा',
    modules: ['dashboard', 'pos', 'customers', 'suppliers', 'udhar', 'staff', 'expenses', 'reports', 'settings'],
    categories: ['Freight Charge', 'Fuel', 'Maintenance', 'Courier Fee', 'Driver Allowance', 'Other'],
  },
  {
    id: 'it',
    label: 'IT & services',
    labelNe: 'आइटी र सेवा',
    description: 'Software teams, repair shops & service desks',
    descriptionNe: 'सफ्टवेयर, मर्मत पसल र आइटी सेवा',
    modules: ['dashboard', 'pos', 'products', 'customers', 'udhar', 'staff', 'expenses', 'reports', 'settings'],
    categories: ['Web Development', 'Repair Service', 'AMC Contract', 'Accessories', 'Hosting & Cloud', 'Other'],
  },
  {
    id: 'realestate',
    label: 'Real estate',
    labelNe: 'घरजग्गा व्यवसाय',
    description: 'Brokers, rentals, property fees & commissions',
    descriptionNe: 'दलाली, भाडा र कमिसन हिसाब',
    modules: ['dashboard', 'customers', 'udhar', 'staff', 'expenses', 'reports', 'settings'],
    categories: ['Brokerage', 'Rental Deposit', 'Site Visit', 'Legal Fee', 'Marketing', 'Other'],
  },
  {
    id: 'salon',
    label: 'Salon & beauty',
    labelNe: 'सैलुन र ब्युटी',
    description: 'Hair salons, parlors, spas & cosmetics',
    descriptionNe: 'हेयर सैलुन, पार्लर र कस्मेटिक',
    modules: ['dashboard', 'pos', 'products', 'inventory', 'customers', 'staff', 'expenses', 'reports', 'settings'],
    categories: ['Haircut & Styling', 'Facial & Skin', 'Makeup', 'Cosmetics', 'Spa', 'Other'],
  },
  {
    id: 'online',
    label: 'Online shop',
    labelNe: 'अनलाइन पसल',
    description: 'Social commerce, COD orders & stock tracking',
    descriptionNe: 'फेसबुक/इन्स्टा पसल र COD अर्डर',
    modules: ['dashboard', 'pos', 'inventory', 'products', 'purchases', 'customers', 'suppliers', 'udhar', 'expenses', 'reports', 'settings'],
    categories: ['Apparel', 'Electronics', 'Beauty', 'Home Decor', 'Packaging', 'Delivery', 'Other'],
  },
  {
    id: 'travel',
    label: 'Travel & tours',
    labelNe: 'ट्राभल र टुर',
    description: 'Ticketing, trekking packages & bookings',
    descriptionNe: 'टिकट, ट्रेकिङ र टुर बुकिङ',
    modules: ['dashboard', 'pos', 'customers', 'suppliers', 'udhar', 'staff', 'expenses', 'reports', 'settings'],
    categories: ['Flight Ticket', 'Tour Package', 'Hotel Booking', 'Visa Service', 'Vehicle Hire', 'Other'],
  },
  {
    id: 'agency',
    label: 'Freelance & agency',
    labelNe: 'फ्रिल्यान्स र एजेन्सी',
    description: 'Design, marketing, media & client invoicing',
    descriptionNe: 'डिजाइन, मार्केटिङ र बिलिङ',
    modules: ['dashboard', 'pos', 'customers', 'udhar', 'staff', 'expenses', 'reports', 'settings'],
    categories: ['Branding', 'Social Media', 'Video Editing', 'Photography', 'Retainer', 'Other'],
  },
  {
    id: 'startup',
    label: 'Startup',
    labelNe: 'स्टार्टअप',
    description: 'Flexible starter suite for growing teams',
    descriptionNe: 'नयाँ व्यवसाय र टिमको लागि सरल सेटअप',
    modules: ['dashboard', 'pos', 'products', 'customers', 'udhar', 'staff', 'expenses', 'reports', 'settings'],
    categories: ['Subscription', 'Product', 'Service', 'Consulting', 'Software', 'Other'],
  },
];

export function getPreset(industryId: string): IndustryPreset {
  return INDUSTRY_PRESETS.find(p => p.id === industryId) || INDUSTRY_PRESETS[0];
}
