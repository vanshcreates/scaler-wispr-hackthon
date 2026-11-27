import { useMemo, useState } from 'react';
import {
  CashVsCreditBar,
  DailySalesChart,
  RevenueTrendLine,
} from '../components/Charts.jsx';
import { useStore } from '../context/StoreContext.jsx';
import { formatINR, getStockStatus, isSameDay } from '../utils/format.js';

export function ReportsView() {
  const { transactions, products, customers, setActiveTab } = useStore();
  const [range, setRange] = useState('weekly');

  const rangeMetrics = useMemo(() => {
    const now = Date.now();
    const filtered = transactions.filter((tx) => {
      const t = new Date(tx.createdAt).getTime();
      if (range === 'daily') return isSameDay(tx.createdAt);
      if (range === 'weekly') return t >= now - 7 * 86400 * 1000;
      return t >= now - 30 * 86400 * 1000;
    });

    const cash = filtered
      .filter((t) => t.paymentMethod === 'Cash')
      .reduce((s, t) => s + t.totalAmount, 0);
    const upi = filtered
      .filter((t) => t.paymentMethod === 'UPI')
      .reduce((s, t) => s + t.totalAmount, 0);
    const udhaar = filtered
      .filter((t) => t.paymentMethod === 'Udhaar')
      .reduce((s, t) => s + t.totalAmount, 0);

    return {
      totalRevenue: cash + upi + udhaar,
      billCount: filtered.length,
      cash,
      upi,
      udhaar,
      voiceCount: filtered.filter((t) => t.source === 'Voice').length,
    };
  }, [transactions, range]);

  const dailyBarPoints = useMemo(() => {
    const days = range === 'daily' ? 1 : range === 'weekly' ? 7 : 10;
    const list = [];
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const label =
        i === 0
          ? 'Today'
          : d.toLocaleDateString('en-IN', {
              day: 'numeric',
              month: days > 7 ? 'short' : undefined,
              weekday: days <= 7 ? 'short' : undefined,
            });
      const dayTxs = transactions.filter((t) => isSameDay(t.createdAt, d));
      const cashAndUpi = dayTxs
        .filter((t) => t.paymentMethod !== 'Udhaar')
        .reduce((s, t) => s + t.totalAmount, 0);
      const udhaar = dayTxs
        .filter((t) => t.paymentMethod === 'Udhaar')
        .reduce((s, t) => s + t.totalAmount, 0);
      list.push({ label, cashAndUpi, udhaar, total: cashAndUpi + udhaar });
    }
    return list;
  }, [transactions, range]);

  const trendPoints = useMemo(() => {
    if (range === 'monthly') {
      return [
        { label: 'Wk 1', value: 14200 },
        { label: 'Wk 2', value: 16850 },
        { label: 'Wk 3', value: 15400 },
        {
          label: 'This Wk',
          value: Math.max(
            4200,
            dailyBarPoints.reduce((s, p) => s + p.total, 0)
          ),
        },
      ];
    }
    if (range === 'daily') {
      return [
        { label: '9 AM', value: 420 },
        { label: '12 PM', value: 980 },
        { label: '3 PM', value: 1340 },
        { label: '6 PM', value: 2150 },
        { label: 'Now', value: Math.max(1200, rangeMetrics.totalRevenue) },
      ];
    }
    return dailyBarPoints.map((d) => ({ label: d.label, value: d.total }));
  }, [range, dailyBarPoints, rangeMetrics.totalRevenue]);

  const bestSelling = useMemo(
    () => products.slice().sort((a, b) => b.totalSold - a.totalSold).slice(0, 5),
    [products]
  );

  const lowStockList = useMemo(
    () =>
      products
        .filter((p) => getStockStatus(p.stock, p.minStock) !== 'In Stock')
        .sort((a, b) => a.stock - b.stock),
    [products]
  );

  const topDebtors = useMemo(
    () =>
      customers
        .filter((c) => c.outstandingBalance > 0)
        .sort((a, b) => b.outstandingBalance - a.outstandingBalance)
        .slice(0, 5),
    [customers]
  );

  const totalPendingCredit = useMemo(
    () => customers.reduce((s, c) => s + c.outstandingBalance, 0),
    [customers]
  );

  return (
    <div className="space-y-6">
      <div className="bg-white border border-[#E6E4DC] rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-extrabold text-[#172B4D]">
            Business Reports &amp; Analytics
          </h1>
          <p className="text-xs text-[#64748B] mt-0.5">
            Track daily, weekly, and monthly kirana performance
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#F8F7F2] border border-[#ECEAE2] rounded-xl self-start sm:self-auto">
          {[
            { key: 'daily', label: 'Daily' },
            { key: 'weekly', label: 'Weekly' },
            { key: 'monthly', label: 'Monthly' },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setRange(tab.key)}
              className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                range === tab.key
                  ? 'bg-[#172B4D] text-white'
                  : 'text-[#64748B] hover:text-[#172B4D]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-[#E6E4DC] rounded-2xl p-5">
          <div className="text-xs font-semibold text-[#64748B]">
            Period Revenue ({range})
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-[#172B4D] tabular-nums mt-2">
            {formatINR(rangeMetrics.totalRevenue)}
          </div>
          <div className="text-xs text-[#64748B] mt-1.5 tabular-nums">
            {rangeMetrics.billCount} bills · {rangeMetrics.voiceCount} via Voice
          </div>
        </div>
        <div className="bg-white border border-[#E6E4DC] rounded-2xl p-5">
          <div className="text-xs font-semibold text-[#64748B]">
            Cash + UPI Collected
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-[#16A34A] tabular-nums mt-2">
            {formatINR(rangeMetrics.cash + rangeMetrics.upi)}
          </div>
          <div className="text-xs text-[#64748B] mt-1.5 tabular-nums">
            Cash {formatINR(rangeMetrics.cash)} · UPI {formatINR(rangeMetrics.upi)}
          </div>
        </div>
        <div className="bg-white border border-[#E6E4DC] rounded-2xl p-5">
          <div className="text-xs font-semibold text-[#64748B]">
            Total Market Udhaar
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-[#EF4444] tabular-nums mt-2">
            {formatINR(totalPendingCredit)}
          </div>
          <div className="text-xs text-[#64748B] mt-1.5 tabular-nums">
            {customers.filter((c) => c.outstandingBalance > 0).length} active accounts
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-[#E6E4DC] rounded-2xl p-6">
          <h2 className="text-base font-bold text-[#172B4D]">
            Revenue Trend
          </h2>
          <p className="text-xs text-[#64748B] mt-0.5 mb-4">
            Gross sales trajectory across selected timeframe
          </p>
          <RevenueTrendLine points={trendPoints} />
        </div>

        <div className="lg:col-span-5 bg-white border border-[#E6E4DC] rounded-2xl p-6 flex flex-col justify-between">
          <div>
            <h2 className="text-base font-bold text-[#172B4D]">
              Cash vs Credit Mix
            </h2>
            <p className="text-xs text-[#64748B] mt-0.5 mb-6">
              Payment method distribution for selected period
            </p>
            <CashVsCreditBar
              cash={rangeMetrics.cash}
              upi={rangeMetrics.upi}
              udhaar={rangeMetrics.udhaar}
            />
          </div>

          <div className="mt-6 pt-4 border-t border-[#ECEAE2] text-xs text-[#64748B]">
            Collection Ratio:{' '}
            <span className="font-bold text-[#172B4D] tabular-nums">
              {rangeMetrics.totalRevenue > 0
                ? `${Math.round(
                    ((rangeMetrics.cash + rangeMetrics.upi) /
                      rangeMetrics.totalRevenue) *
                      100
                  )}%`
                : '100%'}
            </span>{' '}
            settled immediately
          </div>
        </div>
      </div>

      {range !== 'daily' && (
        <div className="bg-white border border-[#E6E4DC] rounded-2xl p-6">
          <h2 className="text-base font-bold text-[#172B4D]">
            Day-by-Day Sales Comparison
          </h2>
          <p className="text-xs text-[#64748B] mt-0.5 mb-4">
            Cash &amp; UPI vs Udhaar daily volume
          </p>
          <DailySalesChart data={dailyBarPoints} />
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white border border-[#E6E4DC] rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-[#ECEAE2]">
            <h2 className="text-sm font-bold text-[#172B4D]">
              Best-Selling Products
            </h2>
          </div>
          <div className="divide-y divide-[#ECEAE2]">
            {bestSelling.map((prod, idx) => (
              <div
                key={prod.id}
                className="px-5 py-3 flex items-center justify-between gap-3 text-xs"
              >
                <div className="min-w-0">
                  <div className="font-semibold text-[#172B4D] truncate">
                    {idx + 1}. {prod.name}
                  </div>
                  <div className="text-[#64748B] mt-0.5">
                    {formatINR(prod.price)} / {prod.unit}
                  </div>
                </div>
                <div className="text-right font-bold text-[#172B4D] tabular-nums shrink-0">
                  {prod.totalSold} {prod.unit}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white border border-[#E6E4DC] rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-[#ECEAE2] flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#172B4D]">
              Low &amp; Out of Stock
            </h2>
            <button
              type="button"
              onClick={() => setActiveTab('inventory')}
              className="text-xs font-semibold text-[#172B4D] hover:underline"
            >
              Manage
            </button>
          </div>
          <div className="divide-y divide-[#ECEAE2]">
            {lowStockList.length === 0 ? (
              <div className="p-6 text-center text-xs text-[#64748B]">
                All items are in stock.
              </div>
            ) : (
              lowStockList.map((prod) => (
                <div
                  key={prod.id}
                  className="px-5 py-3 flex items-center justify-between gap-3 text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-[#172B4D] truncate">
                      {prod.name}
                    </div>
                    <div className="text-[#64748B] mt-0.5">
                      Min threshold: {prod.minStock} {prod.unit}
                    </div>
                  </div>
                  <span
                    className={`font-bold tabular-nums shrink-0 ${
                      prod.stock === 0 ? 'text-[#EF4444]' : 'text-[#D97706]'
                    }`}
                  >
                    {prod.stock} {prod.unit}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="bg-white border border-[#E6E4DC] rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-[#ECEAE2] flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#172B4D]">
              Outstanding Customer Credit
            </h2>
            <button
              type="button"
              onClick={() => setActiveTab('udhaar')}
              className="text-xs font-semibold text-[#172B4D] hover:underline"
            >
              Ledger
            </button>
          </div>
          <div className="divide-y divide-[#ECEAE2]">
            {topDebtors.map((cust) => (
              <div
                key={cust.id}
                className="px-5 py-3 flex items-center justify-between gap-3 text-xs"
              >
                <div className="min-w-0">
                  <div className="font-semibold text-[#172B4D] truncate">
                    {cust.name}
                  </div>
                  <div className="text-[#64748B] tabular-nums mt-0.5">
                    {cust.phone}
                  </div>
                </div>
                <span className="font-bold text-[#EF4444] tabular-nums shrink-0">
                  {formatINR(cust.outstandingBalance)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
