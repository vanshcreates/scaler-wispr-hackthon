import {
  ArrowDownLeft,
  ArrowUpRight,
  Mic,
  PackagePlus,
  Plus,
  ShoppingBag,
  Wallet,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useMemo } from 'react';
import { DailySalesChart } from '../components/Charts.jsx';
import { useStore } from '../context/StoreContext.jsx';
import {
  formatINR,
  formatRelativeTime,
  getGreetingByLanguage,
  getStockStatus,
  isSameDay,
} from '../utils/format.js';

export function DashboardView({
  onOpenSaleModal,
  onOpenPaymentModal,
  onOpenStockModal,
  onOpenReceipt,
  onSelectCustomer,
}) {
  const { customers, products, transactions, language, setActiveTab } = useStore();
  const { greeting, subtitle } = getGreetingByLanguage(language);

  const todayFormatted = new Date().toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const stats = useMemo(() => {
    const todayTxs = transactions.filter((t) => isSameDay(t.createdAt));
    const todaySales = todayTxs.reduce((s, t) => s + t.totalAmount, 0);
    const cashAndUpiToday = todayTxs
      .filter((t) => t.paymentMethod !== 'Udhaar')
      .reduce((s, t) => s + t.totalAmount, 0);
    const totalUdhaar = customers.reduce((s, c) => s + c.outstandingBalance, 0);
    const pendingCustomerCount = customers.filter(
      (c) => c.outstandingBalance > 0
    ).length;
    const lowOrOutCount = products.filter(
      (p) => getStockStatus(p.stock, p.minStock) !== 'In Stock'
    ).length;

    return {
      todaySales,
      todayCount: todayTxs.length,
      cashAndUpiToday,
      totalUdhaar,
      pendingCustomerCount,
      totalProducts: products.length,
      lowOrOutCount,
    };
  }, [transactions, customers, products]);

  const weeklyChartData = useMemo(() => {
    const result = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const label =
        i === 0
          ? 'Today'
          : d.toLocaleDateString('en-IN', { weekday: 'short' });
      const dayTxs = transactions.filter((t) => isSameDay(t.createdAt, d));
      const cashAndUpi = dayTxs
        .filter((t) => t.paymentMethod !== 'Udhaar')
        .reduce((s, t) => s + t.totalAmount, 0);
      const udhaar = dayTxs
        .filter((t) => t.paymentMethod === 'Udhaar')
        .reduce((s, t) => s + t.totalAmount, 0);
      result.push({
        label,
        cashAndUpi,
        udhaar,
        total: cashAndUpi + udhaar,
      });
    }
    return result;
  }, [transactions]);

  const pendingCustomers = useMemo(
    () =>
      customers
        .filter((c) => c.outstandingBalance > 0)
        .sort((a, b) => b.outstandingBalance - a.outstandingBalance)
        .slice(0, 5),
    [customers]
  );

  const lowStockProducts = useMemo(
    () =>
      products
        .filter((p) => getStockStatus(p.stock, p.minStock) !== 'In Stock')
        .sort((a, b) => a.stock - b.stock)
        .slice(0, 5),
    [products]
  );

  const recentTransactions = transactions.slice(0, 6);

  return (
    <div className="space-y-6">
      <div className="bg-white border border-[#E6E4DC] rounded-2xl p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-5">
        <div>
          <p className="text-xs font-medium text-[#64748B]">{todayFormatted}</p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#172B4D] tracking-tight mt-1 text-balance">
            {greeting}
          </h1>
          <p className="text-sm text-[#475569] mt-1">{subtitle}</p>
        </div>

        <button
          type="button"
          onClick={() => setActiveTab('voice')}
          className="inline-flex items-center justify-center gap-3 px-6 py-3.5 rounded-2xl bg-[#172B4D] hover:bg-[#1E3A66] text-white font-semibold text-sm sm:text-base shadow-sm transition-colors whitespace-nowrap shrink-0"
        >
          <span className="w-8 h-8 rounded-full bg-[#16A34A] flex items-center justify-center shrink-0">
            <Mic size={17} />
          </span>
          Start Voice Assistant
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {[
          {
            label: "Today's Sales",
            value: formatINR(stats.todaySales),
            meta: `${stats.todayCount} bills recorded today`,
            accent: 'text-[#172B4D]',
            onClick: () => setActiveTab('transactions'),
          },
          {
            label: 'Cash & UPI Received',
            value: formatINR(stats.cashAndUpiToday),
            meta: 'Settled counter collection today',
            accent: 'text-[#16A34A]',
            onClick: () => setActiveTab('transactions'),
          },
          {
            label: 'Total Udhaar Due',
            value: formatINR(stats.totalUdhaar),
            meta: `${stats.pendingCustomerCount} customers pending`,
            accent: 'text-[#EF4444]',
            onClick: () => setActiveTab('udhaar'),
          },
          {
            label: 'Total Products',
            value: String(stats.totalProducts),
            meta:
              stats.lowOrOutCount > 0
                ? `${stats.lowOrOutCount} need restocking`
                : 'All stock healthy',
            accent: 'text-[#172B4D]',
            onClick: () => setActiveTab('inventory'),
          },
        ].map((card, idx) => (
          <motion.button
            key={card.label}
            type="button"
            onClick={card.onClick}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22, delay: idx * 0.04 }}
            className="text-left bg-white border border-[#E6E4DC] hover:border-[#CBC7B8] rounded-2xl p-5 transition-colors"
          >
            <div className="text-xs font-semibold text-[#64748B]">
              {card.label}
            </div>
            <div
              className={`text-2xl sm:text-3xl font-extrabold tracking-tight tabular-nums mt-2 ${card.accent}`}
            >
              {card.value}
            </div>
            <div className="text-xs text-[#64748B] mt-2">{card.meta}</div>
          </motion.button>
        ))}
      </div>

      <div className="bg-white border border-[#E6E4DC] rounded-2xl p-4 sm:p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-[#172B4D]">Quick Actions</h2>
            <p className="text-xs text-[#64748B]">
              Fast one-tap counter entries
            </p>
          </div>
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => onOpenSaleModal('Cash')}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#172B4D] text-white text-xs font-semibold hover:bg-[#1E3A66] transition-colors whitespace-nowrap"
            >
              <ShoppingBag size={15} />
              Record Sale
            </button>
            <button
              type="button"
              onClick={() => onOpenSaleModal('Udhaar')}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#FEF2F2] text-[#DC2626] border border-[#FECACA] text-xs font-semibold hover:bg-[#FEE2E2] transition-colors whitespace-nowrap"
            >
              <Plus size={15} />
              Add Udhaar
            </button>
            <button
              type="button"
              onClick={() => onOpenPaymentModal()}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#DCFCE7] text-[#15803D] border border-[#BBF7D0] text-xs font-semibold hover:bg-[#BBF7D0]/60 transition-colors whitespace-nowrap"
            >
              <Wallet size={15} />
              Receive Payment
            </button>
            <button
              type="button"
              onClick={() => onOpenStockModal()}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#F8F7F2] text-[#172B4D] border border-[#DFDDD4] text-xs font-semibold hover:bg-[#EFECE3] transition-colors whitespace-nowrap"
            >
              <PackagePlus size={15} />
              Add Stock
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white border border-[#E6E4DC] rounded-2xl p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-base font-bold text-[#172B4D]">
                  Daily Sales Overview
                </h2>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Last 7 days · Cash/UPI vs Udhaar breakdown
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('reports')}
                className="text-xs font-semibold text-[#172B4D] hover:underline whitespace-nowrap"
              >
                View Reports
              </button>
            </div>
            <DailySalesChart data={weeklyChartData} />
          </div>

          <div className="bg-white border border-[#E6E4DC] rounded-2xl overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#ECEAE2]">
              <div>
                <h2 className="text-base font-bold text-[#172B4D]">
                  Recent Transactions
                </h2>
                <p className="text-xs text-[#64748B]">
                  Click any entry to view printable receipt
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('transactions')}
                className="text-xs font-semibold text-[#172B4D] hover:underline whitespace-nowrap"
              >
                See All
              </button>
            </div>
            <div className="divide-y divide-[#ECEAE2]">
              {recentTransactions.map((tx) => (
                <button
                  key={tx.id}
                  type="button"
                  onClick={() => onOpenReceipt(tx)}
                  className="w-full text-left px-6 py-3.5 hover:bg-[#F8F7F2]/80 transition-colors flex items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-[#172B4D] truncate">
                        {tx.customerName}
                      </span>
                      <span className="text-xs text-[#64748B] font-mono">
                        · {tx.id}
                      </span>
                    </div>
                    <div className="text-xs text-[#64748B] truncate mt-0.5">
                      {tx.items
                        .map((i) => `${i.quantity} ${i.unit} ${i.name.split(' ')[0]}`)
                        .join(', ')}{' '}
                      · {formatRelativeTime(tx.createdAt)}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-sm font-bold text-[#172B4D] tabular-nums">
                      {formatINR(tx.totalAmount)}
                    </div>
                    <div
                      className={`text-xs font-medium mt-0.5 ${
                        tx.paymentMethod === 'Udhaar'
                          ? 'text-[#EF4444]'
                          : 'text-[#16A34A]'
                      }`}
                    >
                      {tx.paymentMethod} · {tx.source}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white border border-[#E6E4DC] rounded-2xl overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#ECEAE2]">
              <div>
                <h2 className="text-base font-bold text-[#172B4D]">
                  Pending Customer Udhaar
                </h2>
                <p className="text-xs text-[#64748B]">
                  Highest outstanding balances
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('udhaar')}
                className="text-xs font-semibold text-[#172B4D] hover:underline whitespace-nowrap"
              >
                Open Ledger
              </button>
            </div>
            <div className="divide-y divide-[#ECEAE2]">
              {pendingCustomers.length === 0 ? (
                <div className="px-6 py-8 text-center text-sm text-[#64748B]">
                  All customer accounts are settled.
                </div>
              ) : (
                pendingCustomers.map((cust) => (
                  <div
                    key={cust.id}
                    className="px-6 py-3.5 flex items-center justify-between gap-3 hover:bg-[#F8F7F2]/60 transition-colors"
                  >
                    <button
                      type="button"
                      onClick={() => onSelectCustomer(cust)}
                      className="text-left min-w-0 flex-1"
                    >
                      <div className="text-sm font-semibold text-[#172B4D] truncate hover:underline">
                        {cust.name}
                      </div>
                      <div className="text-xs text-[#64748B] tabular-nums mt-0.5">
                        {cust.phone} · {formatRelativeTime(cust.lastTransactionAt)}
                      </div>
                    </button>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="text-sm font-bold text-[#EF4444] tabular-nums">
                        {formatINR(cust.outstandingBalance)}
                      </span>
                      <button
                        type="button"
                        onClick={() => onOpenPaymentModal(cust.id)}
                        className="px-3 py-1.5 rounded-lg bg-[#DCFCE7] text-[#15803D] text-xs font-semibold hover:bg-[#BBF7D0]/70 transition-colors whitespace-nowrap"
                      >
                        Collect
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="bg-white border border-[#E6E4DC] rounded-2xl overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#ECEAE2]">
              <div>
                <h2 className="text-base font-bold text-[#172B4D]">
                  Low-Stock Products
                </h2>
                <p className="text-xs text-[#64748B]">
                  Items below minimum shelf threshold
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('inventory')}
                className="text-xs font-semibold text-[#172B4D] hover:underline whitespace-nowrap"
              >
                Inventory
              </button>
            </div>
            <div className="divide-y divide-[#ECEAE2]">
              {lowStockProducts.length === 0 ? (
                <div className="px-6 py-8 text-center text-sm text-[#64748B]">
                  All inventory items are adequately stocked.
                </div>
              ) : (
                lowStockProducts.map((prod) => {
                  const status = getStockStatus(prod.stock, prod.minStock);
                  return (
                    <div
                      key={prod.id}
                      className="px-6 py-3.5 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-[#172B4D] truncate">
                          {prod.name}
                        </div>
                        <div className="text-xs mt-0.5 flex items-center gap-1.5">
                          <span
                            className={`font-semibold ${
                              status === 'Out of Stock'
                                ? 'text-[#EF4444]'
                                : 'text-[#D97706]'
                            }`}
                          >
                            {status}
                          </span>
                          <span className="text-[#64748B] tabular-nums">
                            · {prod.stock} {prod.unit} left (min {prod.minStock})
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onOpenStockModal(prod)}
                        className="px-3 py-1.5 rounded-lg border border-[#DFDDD4] bg-[#F8F7F2] text-[#172B4D] text-xs font-semibold hover:bg-[#EFECE3] transition-colors whitespace-nowrap shrink-0"
                      >
                        + Restock
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-white border border-[#E6E4DC] rounded-2xl p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#DCFCE7] text-[#16A34A] flex items-center justify-center">
              <ArrowDownLeft size={18} />
            </div>
            <div>
              <div className="text-xs text-[#64748B]">Voice-Recorded Bills</div>
              <div className="text-sm font-bold text-[#172B4D] tabular-nums">
                {transactions.filter((t) => t.source === 'Voice').length} of{' '}
                {transactions.length} transactions
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setActiveTab('voice')}
            className="text-xs font-semibold text-[#16A34A] hover:underline"
          >
            Try Voice
          </button>
        </div>
        <div className="bg-white border border-[#E6E4DC] rounded-2xl p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#F1EFE7] text-[#172B4D] flex items-center justify-center">
              <ArrowUpRight size={18} />
            </div>
            <div>
              <div className="text-xs text-[#64748B]">Average Bill Value</div>
              <div className="text-sm font-bold text-[#172B4D] tabular-nums">
                {formatINR(
                  transactions.length > 0
                    ? Math.round(
                        transactions.reduce((s, t) => s + t.totalAmount, 0) /
                          transactions.length
                      )
                    : 0
                )}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setActiveTab('reports')}
            className="text-xs font-semibold text-[#172B4D] hover:underline"
          >
            Analytics
          </button>
        </div>
      </div>
    </div>
  );
}
