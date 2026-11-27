import {
  ArrowDownLeft,
  ArrowUpRight,
  FileText,
  MessageSquare,
  Plus,
  Search,
  Wallet,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useStore } from '../context/StoreContext.jsx';
import { formatDateTime, formatINR, formatRelativeTime } from '../utils/format.js';

export function UdhaarLedgerView({
  onOpenPaymentModal,
  onOpenSaleModal,
  onSendReminder,
  onOpenStatement,
}) {
  const { customers, ledgerEntries } = useStore();
  const [search, setSearch] = useState('');
  const [onlyPending, setOnlyPending] = useState(false);
  const [selectedId, setSelectedId] = useState(customers[0]?.id ?? '');
  const [entryFilter, setEntryFilter] = useState('all');

  const filteredCustomers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return customers
      .filter((c) => {
        if (onlyPending && c.outstandingBalance <= 0) return false;
        if (!q) return true;
        return (
          c.name.toLowerCase().includes(q) || c.phone.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => b.outstandingBalance - a.outstandingBalance);
  }, [customers, search, onlyPending]);

  const selectedCustomer =
    customers.find((c) => c.id === selectedId) ?? filteredCustomers[0] ?? null;

  const customerEntries = useMemo(() => {
    if (!selectedCustomer) return [];
    return ledgerEntries
      .filter((e) => e.customerId === selectedCustomer.id)
      .filter((e) => (entryFilter === 'all' ? true : e.type === entryFilter))
      .slice()
      .reverse();
  }, [ledgerEntries, selectedCustomer, entryFilter]);

  const totals = useMemo(() => {
    const totalDue = customers.reduce((s, c) => s + c.outstandingBalance, 0);
    const pendingCount = customers.filter((c) => c.outstandingBalance > 0).length;
    return { totalDue, pendingCount };
  }, [customers]);

  return (
    <div className="space-y-5">
      <div className="bg-white border border-[#E6E4DC] rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-extrabold text-[#172B4D]">
            Udhaar Khata Ledger
          </h1>
          <p className="text-xs text-[#64748B] mt-0.5 tabular-nums">
            Total Pending: <span className="font-bold text-[#EF4444]">{formatINR(totals.totalDue)}</span> across {totals.pendingCount} customers
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenSaleModal}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#172B4D] text-white text-xs font-semibold hover:bg-[#1E3A66] transition-colors whitespace-nowrap self-start sm:self-auto"
        >
          <Plus size={15} />
          Add New Udhaar
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-5 bg-white border border-[#E6E4DC] rounded-2xl overflow-hidden">
          <div className="p-4 border-b border-[#ECEAE2] space-y-3">
            <div className="relative">
              <Search
                size={16}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#94A3B8]"
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search customer name or phone..."
                className="w-full rounded-xl border border-[#DFDDD4] bg-[#F8F7F2]/60 pl-10 pr-3.5 py-2 text-sm text-[#172B4D] focus:outline-none focus:ring-2 focus:ring-[#172B4D]/20"
              />
            </div>

            <div className="flex items-center gap-1 p-1 bg-[#F8F7F2] rounded-xl border border-[#ECEAE2]">
              <button
                type="button"
                onClick={() => setOnlyPending(false)}
                className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                  !onlyPending
                    ? 'bg-white text-[#172B4D] shadow-xs'
                    : 'text-[#64748B] hover:text-[#172B4D]'
                }`}
              >
                All Customers ({customers.length})
              </button>
              <button
                type="button"
                onClick={() => setOnlyPending(true)}
                className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                  onlyPending
                    ? 'bg-white text-[#172B4D] shadow-xs'
                    : 'text-[#64748B] hover:text-[#172B4D]'
                }`}
              >
                Pending Due ({totals.pendingCount})
              </button>
            </div>
          </div>

          <div className="divide-y divide-[#ECEAE2] max-h-[560px] overflow-y-auto">
            {filteredCustomers.length === 0 ? (
              <div className="p-8 text-center text-sm text-[#64748B]">
                No customers match your search.
              </div>
            ) : (
              filteredCustomers.map((cust) => {
                const isSelected = selectedCustomer?.id === cust.id;
                const isDue = cust.outstandingBalance > 0;
                return (
                  <button
                    key={cust.id}
                    type="button"
                    onClick={() => setSelectedId(cust.id)}
                    className={`w-full text-left px-5 py-3.5 flex items-center justify-between gap-3 transition-colors ${
                      isSelected
                        ? 'bg-[#F8F7F2]'
                        : 'hover:bg-[#F8F7F2]/55'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span
                          className={`text-sm font-bold truncate ${
                            isSelected ? 'text-[#172B4D]' : 'text-[#1E293B]'
                          }`}
                        >
                          {cust.name}
                        </span>
                      </div>
                      <div className="text-xs text-[#64748B] tabular-nums mt-0.5">
                        {cust.phone} · {formatRelativeTime(cust.lastTransactionAt)}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div
                        className={`text-sm font-extrabold tabular-nums ${
                          isDue ? 'text-[#EF4444]' : 'text-[#16A34A]'
                        }`}
                      >
                        {formatINR(cust.outstandingBalance)}
                      </div>
                      <div
                        className={`text-[11px] font-medium ${
                          isDue ? 'text-[#D97706]' : 'text-[#64748B]'
                        }`}
                      >
                        {isDue ? 'Pending' : 'Settled'}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        <div className="lg:col-span-7 bg-white border border-[#E6E4DC] rounded-2xl overflow-hidden">
          {selectedCustomer ? (
            <>
              <div className="p-6 border-b border-[#ECEAE2]">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div>
                    <h2 className="text-xl font-extrabold text-[#172B4D]">
                      {selectedCustomer.name}
                    </h2>
                    <p className="text-xs text-[#64748B] mt-1 tabular-nums">
                      {selectedCustomer.phone} · {selectedCustomer.address}
                    </p>
                  </div>
                  <div className="sm:text-right">
                    <div className="text-xs font-semibold text-[#64748B]">
                      Total Outstanding
                    </div>
                    <div
                      className={`text-2xl sm:text-3xl font-extrabold tabular-nums mt-0.5 ${
                        selectedCustomer.outstandingBalance > 0
                          ? 'text-[#EF4444]'
                          : 'text-[#16A34A]'
                      }`}
                    >
                      {formatINR(selectedCustomer.outstandingBalance)}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 mt-5">
                  <button
                    type="button"
                    onClick={() => onOpenPaymentModal(selectedCustomer.id)}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#16A34A] text-white text-xs font-semibold hover:bg-[#15803D] transition-colors whitespace-nowrap"
                  >
                    <Wallet size={15} />
                    Record Payment
                  </button>
                  <button
                    type="button"
                    onClick={() => onSendReminder(selectedCustomer)}
                    disabled={selectedCustomer.outstandingBalance <= 0}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#DFDDD4] bg-white text-[#172B4D] text-xs font-semibold hover:bg-[#F8F7F2] disabled:opacity-45 transition-colors whitespace-nowrap"
                  >
                    <MessageSquare size={15} />
                    Send Reminder
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenStatement(selectedCustomer)}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#DFDDD4] bg-white text-[#172B4D] text-xs font-semibold hover:bg-[#F8F7F2] transition-colors whitespace-nowrap"
                  >
                    <FileText size={15} />
                    Customer Statement
                  </button>
                </div>
              </div>

              <div className="px-6 py-3 bg-[#F8F7F2]/70 border-b border-[#ECEAE2] flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs font-semibold text-[#475569]">
                  Ledger History
                </span>
                <div className="flex items-center gap-1 p-1 bg-white rounded-xl border border-[#ECEAE2]">
                  {[
                    { key: 'all', label: 'All' },
                    { key: 'udhaar', label: 'Udhaar Given' },
                    { key: 'payment', label: 'Payments Received' },
                  ].map((tab) => (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setEntryFilter(tab.key)}
                      className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                        entryFilter === tab.key
                          ? 'bg-[#172B4D] text-white'
                          : 'text-[#64748B] hover:text-[#172B4D]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="divide-y divide-[#ECEAE2] max-h-[430px] overflow-y-auto">
                {customerEntries.length === 0 ? (
                  <div className="p-10 text-center text-sm text-[#64748B]">
                    No entries found for this filter.
                  </div>
                ) : (
                  customerEntries.map((entry) => {
                    const isPayment = entry.type === 'payment';
                    return (
                      <div
                        key={entry.id}
                        className="px-6 py-4 flex items-center justify-between gap-4"
                      >
                        <div className="flex items-start gap-3 min-w-0">
                          <div
                            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                              isPayment
                                ? 'bg-[#DCFCE7] text-[#16A34A]'
                                : 'bg-[#FEE2E2] text-[#EF4444]'
                            }`}
                          >
                            {isPayment ? (
                              <ArrowDownLeft size={16} />
                            ) : (
                              <ArrowUpRight size={16} />
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="text-sm font-semibold text-[#172B4D]">
                              {isPayment
                                ? `Payment Received · ${entry.paymentMode ?? 'Cash'}`
                                : 'Udhaar Given'}
                            </div>
                            <div className="text-xs text-[#475569] mt-0.5">
                              {entry.description}
                            </div>
                            <div className="text-[11px] text-[#64748B] tabular-nums mt-1">
                              {formatDateTime(entry.createdAt)}
                              {entry.transactionId ? ` · ${entry.transactionId}` : ''}
                            </div>
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          <div
                            className={`text-base font-extrabold tabular-nums ${
                              isPayment ? 'text-[#16A34A]' : 'text-[#EF4444]'
                            }`}
                          >
                            {isPayment ? '−' : '+'}
                            {formatINR(entry.amount)}
                          </div>
                          <div className="text-[11px] text-[#64748B] tabular-nums mt-0.5">
                            Bal: {formatINR(entry.balanceAfter)}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </>
          ) : (
            <div className="p-12 text-center text-sm text-[#64748B]">
              Select a customer from the left to inspect their khata ledger.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
