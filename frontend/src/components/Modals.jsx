import { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  MessageSquare,
  Minus,
  Plus,
  Printer,
  Trash2,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useStore } from '../context/StoreContext.jsx';
import {
  formatDateShort,
  formatDateTime,
  formatINR,
  formatTimeShort,
} from '../utils/format.js';

function ModalShell({
  open,
  onClose,
  title,
  subtitle,
  children,
  maxWidth = 'max-w-lg',
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#172B4D]/35 backdrop-blur-[2px]"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className={`relative z-10 w-full ${maxWidth} bg-white border border-[#E6E4DC] rounded-2xl shadow-xl overflow-hidden max-h-[90vh] flex flex-col`}
            role="dialog"
            aria-modal="true"
            aria-label={title}
          >
            <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-[#ECEAE2]">
              <div>
                <h2 className="text-lg font-bold text-[#172B4D]">{title}</h2>
                {subtitle && (
                  <p className="text-xs text-[#64748B] mt-0.5">{subtitle}</p>
                )}
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close modal"
                className="p-1.5 rounded-lg text-[#64748B] hover:text-[#172B4D] hover:bg-[#F8F7F2] transition-colors"
              >
                <X size={18} />
              </button>
            </div>
            <div className="p-6 overflow-y-auto">{children}</div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

function DrawerShell({ open, onClose, title, subtitle, children }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#172B4D]/35 backdrop-blur-[2px]"
          />
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-md bg-white border-l border-[#E6E4DC] h-full shadow-2xl flex flex-col"
            role="dialog"
            aria-modal="true"
            aria-label={title}
          >
            <div className="no-print flex items-start justify-between gap-4 px-6 py-4 border-b border-[#ECEAE2]">
              <div>
                <h2 className="text-lg font-bold text-[#172B4D]">{title}</h2>
                {subtitle && (
                  <p className="text-xs text-[#64748B] mt-0.5">{subtitle}</p>
                )}
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close drawer"
                className="p-1.5 rounded-lg text-[#64748B] hover:text-[#172B4D] hover:bg-[#F8F7F2] transition-colors"
              >
                <X size={18} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-6">{children}</div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}

export function RecordSaleModal({ open, onClose, defaultMode = 'Cash' }) {
  const { customers, products, recordSaleOrUdhaar } = useStore();
  const [paymentMethod, setPaymentMethod] = useState(defaultMode);
  const [customerId, setCustomerId] = useState(
    defaultMode === 'Udhaar' ? customers[0]?.id ?? '' : ''
  );
  const [selectedProdId, setSelectedProdId] = useState(products[0]?.id ?? '');
  const [qty, setQty] = useState(1);
  const [items, setItems] = useState([]);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setPaymentMethod(defaultMode);
      setCustomerId(defaultMode === 'Udhaar' ? customers[0]?.id ?? '' : '');
      setItems([]);
      setQty(1);
      setError('');
    }
  }, [open, defaultMode, customers]);

  const handleAddItem = () => {
    const prod = products.find((p) => p.id === selectedProdId);
    if (!prod || qty <= 0) return;
    setError('');
    setItems((prev) => {
      const existing = prev.find((i) => i.productId === prod.id);
      if (existing) {
        return prev.map((i) =>
          i.productId === prod.id
            ? {
                ...i,
                quantity: i.quantity + qty,
                total: Math.round((i.quantity + qty) * i.unitPrice),
              }
            : i
        );
      }
      return [
        ...prev,
        {
          productId: prod.id,
          name: prod.name,
          quantity: qty,
          unit: prod.unit,
          unitPrice: prod.price,
          total: Math.round(qty * prod.price),
        },
      ];
    });
    setQty(1);
  };

  const total = items.reduce((sum, i) => sum + i.total, 0);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (items.length === 0) {
      setError('Please add at least one product to the bill.');
      return;
    }
    if (paymentMethod === 'Udhaar' && !customerId) {
      setError('Please select a customer for Udhaar credit.');
      return;
    }
    const cust = customers.find((c) => c.id === customerId);
    setSaving(true);
    try {
      await recordSaleOrUdhaar({
        customerId: cust ? cust.id : null,
        customerName: cust ? cust.name : 'Walk-in Customer',
        items,
        paymentMethod,
        source: 'Manual',
      });
      onClose();
    } catch (saveError) {
      setError(saveError.message || 'Could not save this transaction');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      title={paymentMethod === 'Udhaar' ? 'Add Udhaar Entry' : 'Record New Sale'}
      subtitle="Add items and select payment method"
      maxWidth="max-w-xl"
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label className="block text-xs font-semibold text-[#475569] mb-2">
            Payment Method
          </label>
          <div className="grid grid-cols-3 gap-2 p-1 bg-[#F8F7F2] rounded-xl border border-[#ECEAE2]">
            {['Cash', 'UPI', 'Udhaar'].map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => {
                  setPaymentMethod(mode);
                  if (mode === 'Udhaar' && !customerId && customers[0]) {
                    setCustomerId(customers[0].id);
                  }
                }}
                className={`py-2 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap ${
                  paymentMethod === mode
                    ? mode === 'Udhaar'
                      ? 'bg-[#EF4444] text-white'
                      : 'bg-[#172B4D] text-white'
                    : 'text-[#475569] hover:text-[#172B4D]'
                }`}
              >
                {mode}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label
            htmlFor="sale-customer"
            className="block text-xs font-semibold text-[#475569] mb-1.5"
          >
            Customer {paymentMethod === 'Udhaar' ? '(Required)' : '(Optional)'}
          </label>
          <select
            id="sale-customer"
            value={customerId}
            onChange={(e) => setCustomerId(e.target.value)}
            className="w-full rounded-xl border border-[#DFDDD4] bg-white px-3.5 py-2.5 text-sm text-[#172B4D] focus:outline-none focus:ring-2 focus:ring-[#172B4D]/20"
          >
            {paymentMethod !== 'Udhaar' && (
              <option value="">Walk-in Customer</option>
            )}
            {customers.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.phone}) — Bal: {formatINR(c.outstandingBalance)}
              </option>
            ))}
          </select>
        </div>

        <div className="pt-2 border-t border-[#ECEAE2]">
          <label className="block text-xs font-semibold text-[#475569] mb-2">
            Add Products
          </label>
          <div className="flex flex-col sm:flex-row gap-2">
            <select
              value={selectedProdId}
              onChange={(e) => setSelectedProdId(e.target.value)}
              className="flex-1 rounded-xl border border-[#DFDDD4] bg-white px-3 py-2.5 text-sm text-[#172B4D] focus:outline-none focus:ring-2 focus:ring-[#172B4D]/20"
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} — {formatINR(p.price)}/{p.unit} ({p.stock} left)
                </option>
              ))}
            </select>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min={0.5}
                step={0.5}
                value={qty}
                onChange={(e) => setQty(Math.max(0.5, Number(e.target.value)))}
                className="w-20 rounded-xl border border-[#DFDDD4] bg-white px-3 py-2.5 text-sm text-[#172B4D] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#172B4D]/20"
              />
              <button
                type="button"
                onClick={handleAddItem}
                className="px-4 py-2.5 rounded-xl bg-[#172B4D] text-white text-sm font-semibold hover:bg-[#1E3A66] transition-colors whitespace-nowrap shrink-0"
              >
                + Add
              </button>
            </div>
          </div>
        </div>

        {items.length > 0 && (
          <div className="rounded-xl border border-[#ECEAE2] divide-y divide-[#ECEAE2]">
            {items.map((item) => (
              <div
                key={item.productId}
                className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm"
              >
                <div className="min-w-0">
                  <div className="font-medium text-[#172B4D] truncate">
                    {item.name}
                  </div>
                  <div className="text-xs text-[#64748B] tabular-nums">
                    {item.quantity} {item.unit} × {formatINR(item.unitPrice)}
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="font-semibold text-[#172B4D] tabular-nums">
                    {formatINR(item.total)}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setItems((prev) =>
                        prev.filter((i) => i.productId !== item.productId)
                      )
                    }
                    aria-label={`Remove ${item.name}`}
                    className="p-1 text-[#94A3B8] hover:text-[#EF4444] transition-colors"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            ))}
            <div className="flex items-center justify-between px-4 py-3 bg-[#F8F7F2] rounded-b-xl">
              <span className="text-sm font-semibold text-[#475569]">
                Bill Total
              </span>
              <span className="text-lg font-extrabold text-[#172B4D] tabular-nums">
                {formatINR(total)}
              </span>
            </div>
          </div>
        )}

        {error && (
          <p className="text-xs font-medium text-[#EF4444]">{error}</p>
        )}

        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl border border-[#DFDDD4] text-sm font-semibold text-[#475569] hover:bg-[#F8F7F2] transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className={`px-5 py-2.5 rounded-xl text-sm font-semibold text-white transition-colors ${
              paymentMethod === 'Udhaar'
                ? 'bg-[#EF4444] hover:bg-[#DC2626]'
                : 'bg-[#16A34A] hover:bg-[#15803D]'
            }`}
          >
            {saving
              ? 'Saving…'
              : paymentMethod === 'Udhaar'
                ? 'Save Udhaar Entry'
                : 'Complete Sale'}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

export function ReceivePaymentModal({
  open,
  onClose,
  preselectedCustomerId,
}) {
  const { customers, recordPayment } = useStore();
  const pendingCustomers = customers.filter((c) => c.outstandingBalance > 0);
  const [customerId, setCustomerId] = useState('');
  const [amount, setAmount] = useState('');
  const [paymentMode, setPaymentMode] = useState('Cash');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      const target =
        preselectedCustomerId ||
        pendingCustomers[0]?.id ||
        customers[0]?.id ||
        '';
      setCustomerId(target);
      const cust = customers.find((c) => c.id === target);
      setAmount(cust && cust.outstandingBalance > 0 ? String(cust.outstandingBalance) : '');
      setPaymentMode('Cash');
      setNote('');
      setError('');
    }
  }, [open, preselectedCustomerId]);

  const selectedCust = customers.find((c) => c.id === customerId);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const numeric = Number(amount);
    if (!selectedCust) {
      setError('Please select a customer.');
      return;
    }
    if (!Number.isFinite(numeric) || numeric <= 0) {
      setError('Enter a valid payment amount greater than ₹0.');
      return;
    }
    setSaving(true);
    try {
      await recordPayment({
        customerId: selectedCust.id,
        amount: numeric,
        paymentMode,
        note,
      });
      onClose();
    } catch (saveError) {
      setError(saveError.message || 'Could not record this payment');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      title="Receive Udhaar Payment"
      subtitle="Record cash or UPI recovery against customer khata"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label
            htmlFor="pay-customer"
            className="block text-xs font-semibold text-[#475569] mb-1.5"
          >
            Customer
          </label>
          <select
            id="pay-customer"
            value={customerId}
            onChange={(e) => {
              const id = e.target.value;
              setCustomerId(id);
              const c = customers.find((x) => x.id === id);
              if (c && c.outstandingBalance > 0) {
                setAmount(String(c.outstandingBalance));
              }
            }}
            className="w-full rounded-xl border border-[#DFDDD4] bg-white px-3.5 py-2.5 text-sm text-[#172B4D] focus:outline-none focus:ring-2 focus:ring-[#172B4D]/20"
          >
            {customers.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} — Due: {formatINR(c.outstandingBalance)}
              </option>
            ))}
          </select>
        </div>

        {selectedCust && (
          <div className="flex items-center justify-between rounded-xl bg-[#F8F7F2] px-4 py-3 text-sm">
            <span className="text-[#475569]">Outstanding Balance</span>
            <span className="font-bold text-[#EF4444] tabular-nums">
              {formatINR(selectedCust.outstandingBalance)}
            </span>
          </div>
        )}

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label
              htmlFor="pay-amount"
              className="text-xs font-semibold text-[#475569]"
            >
              Amount Received (₹)
            </label>
            {selectedCust && selectedCust.outstandingBalance > 0 && (
              <button
                type="button"
                onClick={() => setAmount(String(selectedCust.outstandingBalance))}
                className="text-xs font-semibold text-[#16A34A] hover:underline"
              >
                Full Balance ({formatINR(selectedCust.outstandingBalance)})
              </button>
            )}
          </div>
          <input
            id="pay-amount"
            type="number"
            min={1}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="e.g. 500"
            className="w-full rounded-xl border border-[#DFDDD4] bg-white px-3.5 py-2.5 text-base font-bold text-[#172B4D] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#172B4D]/20"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#475569] mb-1.5">
            Payment Mode
          </label>
          <div className="grid grid-cols-2 gap-2 p-1 bg-[#F8F7F2] rounded-xl border border-[#ECEAE2]">
            {['Cash', 'UPI'].map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setPaymentMode(mode)}
                className={`py-2 text-sm font-semibold rounded-lg transition-colors ${
                  paymentMode === mode
                    ? 'bg-[#172B4D] text-white'
                    : 'text-[#475569] hover:text-[#172B4D]'
                }`}
              >
                {mode}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label
            htmlFor="pay-note"
            className="block text-xs font-semibold text-[#475569] mb-1.5"
          >
            Note (Optional)
          </label>
          <input
            id="pay-note"
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="e.g. Settled at counter"
            className="w-full rounded-xl border border-[#DFDDD4] bg-white px-3.5 py-2.5 text-sm text-[#172B4D] focus:outline-none focus:ring-2 focus:ring-[#172B4D]/20"
          />
        </div>

        {error && <p className="text-xs font-medium text-[#EF4444]">{error}</p>}

        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl border border-[#DFDDD4] text-sm font-semibold text-[#475569] hover:bg-[#F8F7F2] transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 rounded-xl bg-[#16A34A] text-white text-sm font-semibold hover:bg-[#15803D] transition-colors"
          >
            {saving ? 'Saving…' : 'Confirm Payment'}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

export function AddCustomerModal({ open, onClose }) {
  const { addCustomer } = useStore();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('+91 ');
  const [address, setAddress] = useState('');
  const [openingUdhaar, setOpeningUdhaar] = useState('0');
  const [creditLimit, setCreditLimit] = useState('4000');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setName('');
      setPhone('+91 ');
      setAddress('');
      setOpeningUdhaar('0');
      setCreditLimit('4000');
      setError('');
    }
  }, [open]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Customer name is required.');
      return;
    }
    if (phone.replace(/\D/g, '').length < 10) {
      setError('Please enter a valid 10-digit mobile number.');
      return;
    }
    setSaving(true);
    try {
      await addCustomer({
        name: name.trim(),
        phone: phone.trim(),
        address: address.trim() || 'Local Neighbourhood',
        outstandingBalance: Math.max(0, Number(openingUdhaar) || 0),
        creditLimit: Math.max(500, Number(creditLimit) || 4000),
      });
      onClose();
    } catch (saveError) {
      setError(saveError.message || 'Could not add customer');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      title="Add New Customer"
      subtitle="Create a customer khata profile"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-semibold text-[#475569] mb-1.5">
            Full Name
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Kuldeep Singh"
            className="w-full rounded-xl border border-[#DFDDD4] px-3.5 py-2.5 text-sm text-[#172B4D] focus:outline-none focus:ring-2 focus:ring-[#172B4D]/20"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#475569] mb-1.5">
            Mobile Number
          </label>
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+91 98765 43210"
            className="w-full rounded-xl border border-[#DFDDD4] px-3.5 py-2.5 text-sm text-[#172B4D] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#172B4D]/20"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#475569] mb-1.5">
            Address / Mohalla
          </label>
          <input
            type="text"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="e.g. House 12, Model Town"
            className="w-full rounded-xl border border-[#DFDDD4] px-3.5 py-2.5 text-sm text-[#172B4D] focus:outline-none focus:ring-2 focus:ring-[#172B4D]/20"
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-[#475569] mb-1.5">
              Opening Udhaar (₹)
            </label>
            <input
              type="number"
              min={0}
              value={openingUdhaar}
              onChange={(e) => setOpeningUdhaar(e.target.value)}
              className="w-full rounded-xl border border-[#DFDDD4] px-3.5 py-2.5 text-sm text-[#172B4D] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#172B4D]/20"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#475569] mb-1.5">
              Credit Limit (₹)
            </label>
            <input
              type="number"
              min={500}
              step={500}
              value={creditLimit}
              onChange={(e) => setCreditLimit(e.target.value)}
              className="w-full rounded-xl border border-[#DFDDD4] px-3.5 py-2.5 text-sm text-[#172B4D] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#172B4D]/20"
            />
          </div>
        </div>
        {error && <p className="text-xs font-medium text-[#EF4444]">{error}</p>}
        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl border border-[#DFDDD4] text-sm font-semibold text-[#475569] hover:bg-[#F8F7F2]"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 rounded-xl bg-[#172B4D] text-white text-sm font-semibold hover:bg-[#1E3A66]"
          >
            {saving ? 'Saving…' : 'Add Customer'}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

const CATEGORIES = [
  'Grains & Flour',
  'Dairy & Eggs',
  'Oils & Ghee',
  'Pulses & Spices',
  'Tea & Snacks',
  'Household',
];

export function ProductModal({ open, onClose, editingProduct }) {
  const { addProduct, updateProduct } = useStore();
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Grains & Flour');
  const [price, setPrice] = useState('');
  const [unit, setUnit] = useState('kg');
  const [stock, setStock] = useState('20');
  const [minStock, setMinStock] = useState('8');
  const [aliases, setAliases] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      if (editingProduct) {
        setName(editingProduct.name);
        setCategory(editingProduct.category);
        setPrice(String(editingProduct.price));
        setUnit(editingProduct.unit);
        setStock(String(editingProduct.stock));
        setMinStock(String(editingProduct.minStock));
        setAliases(editingProduct.localAliases.join(', '));
      } else {
        setName('');
        setCategory('Grains & Flour');
        setPrice('');
        setUnit('kg');
        setStock('20');
        setMinStock('8');
        setAliases('');
      }
      setError('');
    }
  }, [open, editingProduct]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const numPrice = Number(price);
    if (!name.trim() || !Number.isFinite(numPrice) || numPrice <= 0) {
      setError('Enter a valid product name and selling price.');
      return;
    }
    const parsedAliases = aliases
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);
    const defaultAliases =
      parsedAliases.length > 0
        ? parsedAliases
        : [name.trim().toLowerCase().split(' ')[0]];

    setSaving(true);
    try {
      if (editingProduct) {
        await updateProduct({
          ...editingProduct,
          name: name.trim(),
          category,
          price: numPrice,
          unit: unit.trim() || 'unit',
          minStock: Math.max(1, Number(minStock) || 5),
          localAliases: defaultAliases,
        });
      } else {
        await addProduct({
          name: name.trim(),
          category,
          price: numPrice,
          unit: unit.trim() || 'unit',
          stock: Math.max(0, Number(stock) || 0),
          minStock: Math.max(1, Number(minStock) || 5),
          localAliases: defaultAliases,
        });
      }
      onClose();
    } catch (saveError) {
      setError(saveError.message || 'Could not save product');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      title={editingProduct ? 'Edit Product' : 'Add New Product'}
      subtitle="Configure pricing, units, and low-stock alert threshold"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-semibold text-[#475569] mb-1.5">
            Product Name
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Fortune Chakki Aata"
            className="w-full rounded-xl border border-[#DFDDD4] px-3.5 py-2.5 text-sm text-[#172B4D] focus:outline-none focus:ring-2 focus:ring-[#172B4D]/20"
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-[#475569] mb-1.5">
              Category
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full rounded-xl border border-[#DFDDD4] bg-white px-3 py-2.5 text-sm text-[#172B4D]"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#475569] mb-1.5">
              Unit
            </label>
            <select
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
              className="w-full rounded-xl border border-[#DFDDD4] bg-white px-3 py-2.5 text-sm text-[#172B4D]"
            >
              <option value="kg">kg</option>
              <option value="litre">litre</option>
              <option value="packet">packet</option>
              <option value="pack">pack</option>
              <option value="bottle">bottle</option>
              <option value="box">box</option>
            </select>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-semibold text-[#475569] mb-1.5">
              Selling Price (₹)
            </label>
            <input
              type="number"
              min={1}
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              className="w-full rounded-xl border border-[#DFDDD4] px-3 py-2.5 text-sm text-[#172B4D] tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#475569] mb-1.5">
              Current Stock
            </label>
            <input
              type="number"
              min={0}
              value={stock}
              onChange={(e) => setStock(e.target.value)}
              disabled={Boolean(editingProduct)}
              className="w-full rounded-xl border border-[#DFDDD4] px-3 py-2.5 text-sm text-[#172B4D] tabular-nums disabled:bg-[#F8F7F2] disabled:text-[#94A3B8]"
            />
            {editingProduct && (
              <p className="mt-1 text-[10px] text-[#64748B]">
                Use Update Stock to adjust inventory.
              </p>
            )}
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#475569] mb-1.5">
              Low Alert At
            </label>
            <input
              type="number"
              min={1}
              value={minStock}
              onChange={(e) => setMinStock(e.target.value)}
              className="w-full rounded-xl border border-[#DFDDD4] px-3 py-2.5 text-sm text-[#172B4D] tabular-nums"
            />
          </div>
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#475569] mb-1.5">
            Hindi / Punjabi Voice Keywords (comma separated)
          </label>
          <input
            type="text"
            value={aliases}
            onChange={(e) => setAliases(e.target.value)}
            placeholder="e.g. aata, atta, flour, kanak"
            className="w-full rounded-xl border border-[#DFDDD4] px-3.5 py-2.5 text-sm text-[#172B4D]"
          />
        </div>
        {error && <p className="text-xs font-medium text-[#EF4444]">{error}</p>}
        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl border border-[#DFDDD4] text-sm font-semibold text-[#475569] hover:bg-[#F8F7F2]"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 rounded-xl bg-[#172B4D] text-white text-sm font-semibold hover:bg-[#1E3A66]"
          >
            {saving ? 'Saving…' : editingProduct ? 'Save Changes' : 'Add Product'}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

export function AdjustStockModal({ open, onClose, preselectedProduct }) {
  const { products, adjustStock } = useStore();
  const [productId, setProductId] = useState('');
  const [mode, setMode] = useState('add');
  const [quantity, setQuantity] = useState('10');
  const [reason, setReason] = useState('New distributor delivery');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setProductId(preselectedProduct?.id ?? products[0]?.id ?? '');
      setMode('add');
      setQuantity('10');
      setReason('New distributor delivery');
      setError('');
    }
  }, [open, preselectedProduct, products]);

  const prod = products.find((p) => p.id === productId);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const q = Number(quantity);
    if (!prod || !Number.isFinite(q) || q <= 0) {
      setError('Choose a product and enter a valid quantity.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await adjustStock(prod.id, mode === 'add' ? q : -q, reason);
      onClose();
    } catch (saveError) {
      setError(saveError.message || 'Could not update stock');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      title="Update Product Stock"
      subtitle="Add incoming inventory or record damaged/expired adjustment"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-semibold text-[#475569] mb-1.5">
            Product
          </label>
          <select
            value={productId}
            onChange={(e) => setProductId(e.target.value)}
            className="w-full rounded-xl border border-[#DFDDD4] bg-white px-3.5 py-2.5 text-sm text-[#172B4D]"
          >
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} (Current: {p.stock} {p.unit})
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-2 p-1 bg-[#F8F7F2] rounded-xl border border-[#ECEAE2]">
          <button
            type="button"
            onClick={() => {
              setMode('add');
              setReason('New distributor delivery');
            }}
            className={`py-2 text-sm font-semibold rounded-lg flex items-center justify-center gap-1.5 transition-colors ${
              mode === 'add'
                ? 'bg-[#16A34A] text-white'
                : 'text-[#475569] hover:text-[#172B4D]'
            }`}
          >
            <Plus size={15} /> Add Stock
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('remove');
              setReason('Damaged / Manual correction');
            }}
            className={`py-2 text-sm font-semibold rounded-lg flex items-center justify-center gap-1.5 transition-colors ${
              mode === 'remove'
                ? 'bg-[#EF4444] text-white'
                : 'text-[#475569] hover:text-[#172B4D]'
            }`}
          >
            <Minus size={15} /> Reduce Stock
          </button>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#475569] mb-1.5">
            Quantity ({prod?.unit ?? 'units'})
          </label>
          <div className="flex items-center gap-2">
            <input
              type="number"
              min={1}
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              className="flex-1 rounded-xl border border-[#DFDDD4] px-3.5 py-2.5 text-base font-bold text-[#172B4D] tabular-nums"
            />
            {[5, 10, 25].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setQuantity(String(preset))}
                className="px-3 py-2.5 rounded-xl border border-[#DFDDD4] text-xs font-semibold text-[#172B4D] hover:bg-[#F8F7F2] tabular-nums"
              >
                {preset}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#475569] mb-1.5">
            Reason
          </label>
          <input
            type="text"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className="w-full rounded-xl border border-[#DFDDD4] px-3.5 py-2.5 text-sm text-[#172B4D]"
          />
        </div>
        {error && <p role="alert" className="text-xs font-medium text-[#EF4444]">{error}</p>}

        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl border border-[#DFDDD4] text-sm font-semibold text-[#475569] hover:bg-[#F8F7F2]"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 rounded-xl bg-[#172B4D] text-white text-sm font-semibold hover:bg-[#1E3A66]"
          >
            {saving ? 'Saving…' : 'Update Stock'}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

export function ReceiptDrawer({ transaction, onClose }) {
  const { settings } = useStore();

  return (
    <DrawerShell
      open={Boolean(transaction)}
      onClose={onClose}
      title={transaction ? `Receipt ${transaction.id}` : 'Receipt'}
      subtitle={transaction ? formatDateTime(transaction.createdAt) : ''}
    >
      {transaction && (
        <div className="space-y-5">
          <div
            id="printable-receipt"
            className="rounded-2xl border border-[#E6E4DC] bg-[#F8F7F2]/60 p-5 space-y-4"
          >
            <div className="text-center border-b border-dashed border-[#D5D2C8] pb-4">
              <div className="text-base font-extrabold text-[#172B4D]">
                {settings.shopName}
              </div>
              <div className="text-xs text-[#64748B] mt-1">
                {settings.address}
              </div>
              <div className="text-xs text-[#64748B] tabular-nums mt-0.5">
                Ph: {settings.phone} · GSTIN: {settings.gstin}
              </div>
            </div>

            <div className="flex justify-between text-xs text-[#475569] border-b border-dashed border-[#D5D2C8] pb-3">
              <div className="space-y-1">
                <div>
                  Bill No:{' '}
                  <span className="font-mono font-semibold text-[#172B4D]">
                    {transaction.id}
                  </span>
                </div>
                <div>
                  Customer:{' '}
                  <span className="font-semibold text-[#172B4D]">
                    {transaction.customerName}
                  </span>
                </div>
              </div>
              <div className="text-right space-y-1 tabular-nums">
                <div>{formatDateShort(transaction.createdAt)}</div>
                <div>{formatTimeShort(transaction.createdAt)}</div>
              </div>
            </div>

            <div className="space-y-2.5 border-b border-dashed border-[#D5D2C8] pb-4">
              <div className="grid grid-cols-12 text-[11px] font-semibold text-[#64748B]">
                <span className="col-span-6">Item</span>
                <span className="col-span-2 text-right">Qty</span>
                <span className="col-span-2 text-right">Rate</span>
                <span className="col-span-2 text-right">Amt</span>
              </div>
              {transaction.items.map((item, idx) => (
                <div
                  key={`${item.productId}-${idx}`}
                  className="grid grid-cols-12 text-xs text-[#172B4D] items-baseline"
                >
                  <span className="col-span-6 font-medium pr-2">
                    {item.name}
                  </span>
                  <span className="col-span-2 text-right tabular-nums text-[#475569]">
                    {item.quantity} {item.unit === 'packet' ? 'pkt' : item.unit}
                  </span>
                  <span className="col-span-2 text-right tabular-nums text-[#475569]">
                    {formatINR(item.unitPrice)}
                  </span>
                  <span className="col-span-2 text-right font-semibold tabular-nums">
                    {formatINR(item.total)}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between pt-1">
              <div>
                <div className="text-xs text-[#64748B]">
                  Payment Mode · {transaction.paymentMethod}
                </div>
                <div
                  className={`text-xs font-semibold mt-0.5 ${
                    transaction.status === 'Pending Udhaar'
                      ? 'text-[#EF4444]'
                      : 'text-[#16A34A]'
                  }`}
                >
                  {transaction.status}
                </div>
              </div>
              <div className="text-right">
                <div className="text-xs text-[#64748B]">Grand Total</div>
                <div className="text-xl font-extrabold text-[#172B4D] tabular-nums">
                  {formatINR(transaction.totalAmount)}
                </div>
              </div>
            </div>

            <div className="text-center text-[11px] text-[#64748B] pt-2 border-t border-dashed border-[#D5D2C8]">
              Dhanyavaad · Sat Sri Akal · Visit Again
            </div>
          </div>

          {transaction.transcript && (
            <div className="no-print rounded-xl border border-[#ECEAE2] p-3.5 text-xs">
              <div className="font-semibold text-[#475569] mb-1">
                Captured Voice Command
              </div>
              <div className="text-[#172B4D] italic">
                &ldquo;{transaction.transcript}&rdquo;
              </div>
            </div>
          )}

          <div className="no-print flex items-center gap-3">
            <button
              type="button"
              onClick={() => window.print()}
              className="flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#172B4D] text-white text-sm font-semibold hover:bg-[#1E3A66] transition-colors"
            >
              <Printer size={16} />
              Print Receipt
            </button>
            <button
              type="button"
              onClick={onClose}
              className="py-2.5 px-4 rounded-xl border border-[#DFDDD4] text-sm font-semibold text-[#475569] hover:bg-[#F8F7F2]"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </DrawerShell>
  );
}

export function CustomerDrawer({
  customer,
  onClose,
  onReceivePayment,
  onSendReminder,
}) {
  const { transactions, ledgerEntries } = useStore();

  const custTx = customer
    ? transactions.filter((t) => t.customerId === customer.id)
    : [];
  const custLedger = customer
    ? ledgerEntries
        .filter((l) => l.customerId === customer.id)
        .slice()
        .reverse()
    : [];

  return (
    <DrawerShell
      open={Boolean(customer)}
      onClose={onClose}
      title={customer?.name ?? 'Customer'}
      subtitle={customer ? `${customer.phone} · ${customer.address}` : ''}
    >
      {customer && (
        <div className="space-y-6">
          <div className="rounded-2xl bg-[#F8F7F2] border border-[#E6E4DC] p-5">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs font-medium text-[#64748B]">
                  Outstanding Udhaar
                </div>
                <div
                  className={`text-2xl font-extrabold tabular-nums mt-1 ${
                    customer.outstandingBalance > 0
                      ? 'text-[#EF4444]'
                      : 'text-[#16A34A]'
                  }`}
                >
                  {formatINR(customer.outstandingBalance)}
                </div>
              </div>
              <div className="text-right">
                <div className="text-xs text-[#64748B]">Lifetime Purchases</div>
                <div className="text-base font-bold text-[#172B4D] tabular-nums mt-1">
                  {formatINR(customer.totalLifetimeSpend)}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2.5 mt-4">
              <button
                type="button"
                onClick={() => onReceivePayment(customer.id)}
                className="flex-1 py-2.5 px-3 rounded-xl bg-[#16A34A] text-white text-xs font-semibold hover:bg-[#15803D] transition-colors"
              >
                Receive Payment
              </button>
              {customer.outstandingBalance > 0 && (
                <button
                  type="button"
                  onClick={() => onSendReminder(customer)}
                  className="flex-1 py-2.5 px-3 rounded-xl bg-white border border-[#DFDDD4] text-[#172B4D] text-xs font-semibold hover:bg-[#F1EFE7] transition-colors"
                >
                  Send Reminder
                </button>
              )}
            </div>
          </div>

          <div>
            <h3 className="text-sm font-bold text-[#172B4D] mb-3">
              Khata &amp; Payment History
            </h3>
            {custLedger.length === 0 ? (
              <p className="text-xs text-[#64748B] py-4 text-center border border-dashed border-[#DFDDD4] rounded-xl">
                No credit or payment entries yet.
              </p>
            ) : (
              <div className="divide-y divide-[#ECEAE2] border border-[#ECEAE2] rounded-xl">
                {custLedger.map((entry) => (
                  <div
                    key={entry.id}
                    className="flex items-center justify-between gap-3 px-4 py-3 text-xs"
                  >
                    <div>
                      <div className="font-semibold text-[#172B4D]">
                        {entry.type === 'payment'
                          ? `Payment (${entry.paymentMode ?? 'Cash'})`
                          : 'Udhaar Given'}
                      </div>
                      <div className="text-[#64748B] mt-0.5">
                        {entry.description}
                      </div>
                      <div className="text-[#94A3B8] mt-0.5 tabular-nums">
                        {formatDateTime(entry.createdAt)}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div
                        className={`font-bold text-sm tabular-nums ${
                          entry.type === 'payment'
                            ? 'text-[#16A34A]'
                            : 'text-[#EF4444]'
                        }`}
                      >
                        {entry.type === 'payment' ? '−' : '+'}
                        {formatINR(entry.amount)}
                      </div>
                      <div className="text-[11px] text-[#64748B] tabular-nums mt-0.5">
                        Bal: {formatINR(entry.balanceAfter)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div>
            <h3 className="text-sm font-bold text-[#172B4D] mb-3">
              Recent Bills ({custTx.length})
            </h3>
            {custTx.length === 0 ? (
              <p className="text-xs text-[#64748B] py-4 text-center border border-dashed border-[#DFDDD4] rounded-xl">
                No recent bills recorded.
              </p>
            ) : (
              <div className="divide-y divide-[#ECEAE2] border border-[#ECEAE2] rounded-xl">
                {custTx.map((tx) => (
                  <div
                    key={tx.id}
                    className="flex items-center justify-between gap-3 px-4 py-3 text-xs"
                  >
                    <div>
                      <div className="font-mono font-semibold text-[#172B4D]">
                        {tx.id} · {tx.paymentMethod}
                      </div>
                      <div className="text-[#64748B] mt-0.5">
                        {tx.items.map((i) => `${i.quantity} ${i.name.split(' ')[0]}`).join(', ')}
                      </div>
                      <div className="text-[#94A3B8] mt-0.5 tabular-nums">
                        {formatDateShort(tx.createdAt)}
                      </div>
                    </div>
                    <div className="font-bold text-sm text-[#172B4D] tabular-nums">
                      {formatINR(tx.totalAmount)}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </DrawerShell>
  );
}

export function SendReminderModal({ customer, onClose }) {
  const { settings } = useStore();
  const [copied, setCopied] = useState(false);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    setCopied(false);
    setSent(false);
  }, [customer]);

  const message = customer
    ? settings.reminderTemplate
        .replace('{name}', customer.name)
        .replace('{amount}', customer.outstandingBalance.toLocaleString('en-IN'))
    : '';

  const handleCopy = () => {
    if (!message) return;
    navigator.clipboard?.writeText(message).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <ModalShell
      open={Boolean(customer)}
      onClose={onClose}
      title="Send Payment Reminder"
      subtitle={customer ? `${customer.name} · ${customer.phone}` : ''}
    >
      {customer && (
        <div className="space-y-4">
          <div className="rounded-xl bg-[#F8F7F2] border border-[#ECEAE2] p-4 text-sm text-[#172B4D] leading-relaxed">
            {message}
          </div>

          {sent ? (
            <div className="flex items-center gap-2 rounded-xl bg-[#DCFCE7] text-[#15803D] px-4 py-3 text-sm font-semibold">
              <Check size={16} />
              Reminder queued for {customer.name} ({customer.phone})
            </div>
          ) : (
            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={handleCopy}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#DFDDD4] text-sm font-semibold text-[#172B4D] hover:bg-[#F8F7F2]"
              >
                {copied ? <Check size={15} className="text-[#16A34A]" /> : <Copy size={15} />}
                {copied ? 'Copied' : 'Copy Text'}
              </button>
              <button
                type="button"
                onClick={() => setSent(true)}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#16A34A] text-white text-sm font-semibold hover:bg-[#15803D]"
              >
                <MessageSquare size={15} />
                Send via WhatsApp / SMS
              </button>
            </div>
          )}
        </div>
      )}
    </ModalShell>
  );
}

export function StatementModal({ customer, onClose }) {
  const { settings, ledgerEntries } = useStore();
  const entries = customer
    ? ledgerEntries.filter((e) => e.customerId === customer.id)
    : [];

  return (
    <ModalShell
      open={Boolean(customer)}
      onClose={onClose}
      title="Customer Khata Statement"
      subtitle={customer ? `${customer.name} · ${customer.phone}` : ''}
      maxWidth="max-w-xl"
    >
      {customer && (
        <div className="space-y-4">
          <div className="flex items-center justify-between rounded-xl bg-[#F8F7F2] p-4 text-sm">
            <div>
              <div className="font-bold text-[#172B4D]">{settings.shopName}</div>
              <div className="text-xs text-[#64748B]">{settings.phone}</div>
            </div>
            <div className="text-right">
              <div className="text-xs text-[#64748B]">Closing Balance</div>
              <div className="text-lg font-extrabold text-[#EF4444] tabular-nums">
                {formatINR(customer.outstandingBalance)}
              </div>
            </div>
          </div>

          <div className="border border-[#ECEAE2] rounded-xl overflow-hidden">
            <table className="w-full text-xs">
              <thead className="bg-[#F8F7F2] text-[#64748B]">
                <tr>
                  <th className="text-left font-semibold px-3.5 py-2.5">Date</th>
                  <th className="text-left font-semibold px-3.5 py-2.5">Particulars</th>
                  <th className="text-right font-semibold px-3.5 py-2.5">Amount</th>
                  <th className="text-right font-semibold px-3.5 py-2.5">Balance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECEAE2]">
                {entries.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="text-center py-6 text-[#64748B]">
                      No ledger transactions recorded.
                    </td>
                  </tr>
                ) : (
                  entries.map((entry) => (
                    <tr key={entry.id}>
                      <td className="px-3.5 py-2.5 text-[#64748B] tabular-nums whitespace-nowrap">
                        {formatDateShort(entry.createdAt)}
                      </td>
                      <td className="px-3.5 py-2.5 text-[#172B4D]">
                        {entry.description}
                      </td>
                      <td
                        className={`px-3.5 py-2.5 text-right font-semibold tabular-nums whitespace-nowrap ${
                          entry.type === 'payment'
                            ? 'text-[#16A34A]'
                            : 'text-[#EF4444]'
                        }`}
                      >
                        {entry.type === 'payment' ? '−' : '+'}
                        {formatINR(entry.amount)}
                      </td>
                      <td className="px-3.5 py-2.5 text-right font-medium text-[#172B4D] tabular-nums whitespace-nowrap">
                        {formatINR(entry.balanceAfter)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-[#DFDDD4] text-sm font-semibold text-[#475569] hover:bg-[#F8F7F2]"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </ModalShell>
  );
}
