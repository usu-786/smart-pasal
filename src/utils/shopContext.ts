import { todayISO } from '../data/i18n';
import type { ShopData } from '../types';

export function buildShopContext(data: ShopData) {
  const today = todayISO();
  const now = Date.now();
  const weekAgo = now - 7 * 24 * 60 * 60 * 1000;

  const salesToday = data.sales.filter(s => s.date.slice(0, 10) === today);
  const salesWeek = data.sales.filter(s => new Date(s.date).getTime() >= weekAgo);

  const revenueToday = salesToday.reduce((sum, s) => sum + s.total, 0);
  const revenueWeek = salesWeek.reduce((sum, s) => sum + s.total, 0);
  const revenueAll = data.sales.reduce((sum, s) => sum + s.total, 0);
  const totalExpenses = data.expenses.reduce((sum, e) => sum + e.amount, 0);
  const todayExpenses = data.expenses
    .filter(e => e.date.slice(0, 10) === today)
    .reduce((sum, e) => sum + e.amount, 0);

  let cogsAll = 0;
  const byProduct = new Map<string, { name: string; qty: number; revenue: number }>();
  const byMethod: Record<string, number> = {};

  for (const sale of data.sales) {
    byMethod[sale.method] = (byMethod[sale.method] || 0) + sale.total;
    for (const line of sale.lines) {
      cogsAll += line.qty * line.buy;
      const cur = byProduct.get(line.productId) || { name: line.name, qty: 0, revenue: 0 };
      cur.qty += line.qty;
      cur.revenue += line.qty * line.price;
      byProduct.set(line.productId, cur);
    }
  }

  const grossProfit = revenueAll - cogsAll;
  const netProfit = grossProfit - totalExpenses;

  const lowStock = data.products
    .filter(p => p.qty > 0 && p.qty <= p.minAlert)
    .map(p => ({ name: p.name, qty: p.qty, unit: p.unit, minAlert: p.minAlert }));

  const outOfStock = data.products
    .filter(p => p.qty <= 0)
    .map(p => ({ name: p.name, unit: p.unit }));

  const totalUdhar = data.customers.reduce((sum, c) => sum + Math.max(0, c.balance), 0);
  const totalSupplierDue = data.suppliers.reduce((sum, s) => sum + Math.max(0, s.balance), 0);
  const todayAtt = data.attendance[today] || {};

  return {
    shopName: data.shopName,
    owner: data.owner,
    industry: data.industry,
    today,
    enabledModules: data.modules,
    summary: {
      salesTodayBills: salesToday.length,
      salesTodayTotalRs: revenueToday,
      salesLast7DaysBills: salesWeek.length,
      salesLast7DaysTotalRs: revenueWeek,
      salesAllTimeBills: data.sales.length,
      salesAllTimeTotalRs: revenueAll,
      expensesTodayRs: todayExpenses,
      expensesAllTimeRs: totalExpenses,
      grossProfitRs: grossProfit,
      netProfitRs: netProfit,
      stockCostValueRs: data.products.reduce((s, p) => s + p.qty * p.buy, 0),
      stockRetailValueRs: data.products.reduce((s, p) => s + p.qty * p.sell, 0),
      totalProducts: data.products.length,
      lowStockCount: lowStock.length,
      outOfStockCount: outOfStock.length,
      totalCustomers: data.customers.length,
      udharCustomersCount: data.customers.filter(c => c.balance > 0).length,
      totalUdharToCollectRs: totalUdhar,
      totalSuppliers: data.suppliers.length,
      totalSupplierDueRs: totalSupplierDue,
      employeesCount: data.employees.length,
    },
    salesByPaymentMethod: byMethod,
    topSellingProducts: Array.from(byProduct.values())
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 8),
    lowStockItems: lowStock.slice(0, 15),
    outOfStockItems: outOfStock.slice(0, 15),
    productsSample: data.products.slice(0, 30).map(p => ({
      name: p.name,
      category: p.category,
      qty: p.qty,
      unit: p.unit,
      buy: p.buy,
      sell: p.sell,
    })),
    customersWithUdhar: data.customers
      .filter(c => c.balance > 0)
      .sort((a, b) => b.balance - a.balance)
      .slice(0, 15)
      .map(c => ({ id: c.id, name: c.name, balanceRs: c.balance, phone: c.phone })),
    customersAll: data.customers.slice(0, 25).map(c => ({ name: c.name, balanceRs: c.balance })),
    suppliersWithDue: data.suppliers
      .filter(s => s.balance > 0)
      .map(s => ({ company: s.company, contact: s.name, dueRs: s.balance })),
    recentSales: data.sales.slice(0, 8).map(s => ({
      invoiceNo: s.invoiceNo,
      date: s.date.slice(0, 10),
      customer: s.customerName,
      totalRs: s.total,
      method: s.method,
    })),
    recentExpenses: data.expenses.slice(0, 10).map(e => ({
      title: e.title,
      category: e.category,
      amountRs: e.amount,
      date: e.date,
    })),
    employees: data.employees.map(e => ({
      name: e.name,
      role: e.role,
      salaryRs: e.salary,
      todayAttendance: todayAtt[e.id] || 'unmarked',
    })),
  };
}
