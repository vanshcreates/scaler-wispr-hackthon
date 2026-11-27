import { createContext, useContext, useEffect, useState } from 'react';
import {
  INITIAL_CUSTOMERS,
  INITIAL_LEDGER_ENTRIES,
  INITIAL_NOTIFICATIONS,
  INITIAL_PRODUCTS,
  INITIAL_SETTINGS,
  INITIAL_TRANSACTIONS,
} from '../data/mockData.js';
import { formatINR } from '../utils/format.js';

const STORAGE_KEY = 'vanikhata_store_v1';

function loadInitialState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (
        Array.isArray(parsed.customers) &&
        Array.isArray(parsed.products) &&
        Array.isArray(parsed.transactions) &&
        Array.isArray(parsed.ledgerEntries)
      ) {
        return {
          customers: parsed.customers,
          products: parsed.products,
          transactions: parsed.transactions,
          ledgerEntries: parsed.ledgerEntries,
          notifications: parsed.notifications ?? INITIAL_NOTIFICATIONS,
          settings: { ...INITIAL_SETTINGS, ...(parsed.settings ?? {}) },
        };
      }
    }
  } catch {
    // Ignore corrupt storage and fall back to mock defaults
  }
  return {
    customers: INITIAL_CUSTOMERS,
    products: INITIAL_PRODUCTS,
    transactions: INITIAL_TRANSACTIONS,
    ledgerEntries: INITIAL_LEDGER_ENTRIES,
    notifications: INITIAL_NOTIFICATIONS,
    settings: INITIAL_SETTINGS,
  };
}

const StoreContext = createContext(null);

export function StoreProvider({ children }) {
  const [initial] = useState(() => loadInitialState());
  const [customers, setCustomers] = useState(initial.customers);
  const [products, setProducts] = useState(initial.products);
  const [transactions, setTransactions] = useState(initial.transactions);
  const [ledgerEntries, setLedgerEntries] = useState(initial.ledgerEntries);
  const [notifications, setNotifications] = useState(initial.notifications);
  const [settings, setSettings] = useState(initial.settings);

  const [activeTab, setActiveTab] = useState('dashboard');
  const [language, setLanguageState] = useState(initial.settings.defaultLanguage);
  const [undoStack, setUndoStack] = useState([]);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    try {
      const payload = {
        customers,
        products,
        transactions,
        ledgerEntries,
        notifications,
        settings,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, [customers, products, transactions, ledgerEntries, notifications, settings]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => {
      setToast(null);
    }, 5500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const showToast = (message, canUndo = false) => {
    setToast({ id: String(Date.now()), message, canUndo });
  };

  const pushUndoSnapshot = (label) => {
    setUndoStack((prev) => [
      {
        label,
        snapshot: {
          customers: JSON.parse(JSON.stringify(customers)),
          products: JSON.parse(JSON.stringify(products)),
          transactions: JSON.parse(JSON.stringify(transactions)),
          ledgerEntries: JSON.parse(JSON.stringify(ledgerEntries)),
        },
      },
      ...prev.slice(0, 9),
    ]);
  };

  const undoLastAction = () => {
    if (undoStack.length === 0) return;
    const [latest, ...rest] = undoStack;
    setCustomers(latest.snapshot.customers);
    setProducts(latest.snapshot.products);
    setTransactions(latest.snapshot.transactions);
    setLedgerEntries(latest.snapshot.ledgerEntries);
    setUndoStack(rest);
    setToast({ id: String(Date.now()), message: `Undid: ${latest.label}`, canUndo: false });
  };

  const setLanguage = (lang) => {
    setLanguageState(lang);
    setSettings((prev) => ({ ...prev, defaultLanguage: lang }));
  };

  const recordSaleOrUdhaar = ({
    customerId,
    customerName,
    items,
    paymentMethod,
    source,
    transcript,
  }) => {
    const totalAmount = items.reduce((sum, item) => sum + item.total, 0);
    pushUndoSnapshot(`${paymentMethod} ${formatINR(totalAmount)} (${customerName})`);

    const nowIso = new Date().toISOString();
    const nextNum = 1049 + transactions.length - INITIAL_TRANSACTIONS.length;
    const txId = `VK-${nextNum}`;

    const newTx = {
      id: txId,
      customerId,
      customerName,
      items,
      totalAmount,
      paymentMethod,
      status: paymentMethod === 'Udhaar' ? 'Pending Udhaar' : 'Completed',
      createdAt: nowIso,
      source,
      transcript,
    };

    setTransactions((prev) => [newTx, ...prev]);

    setProducts((prev) =>
      prev.map((prod) => {
        const matched = items.find((i) => i.productId === prod.id);
        if (!matched) return prod;
        return {
          ...prod,
          stock: Math.max(0, Number((prod.stock - matched.quantity).toFixed(2))),
          totalSold: prod.totalSold + matched.quantity,
        };
      })
    );

    if (customerId) {
      let updatedBalance = 0;
      setCustomers((prev) =>
        prev.map((c) => {
          if (c.id !== customerId) return c;
          updatedBalance =
            paymentMethod === 'Udhaar'
              ? c.outstandingBalance + totalAmount
              : c.outstandingBalance;
          return {
            ...c,
            outstandingBalance: updatedBalance,
            lastTransactionAt: nowIso,
            totalLifetimeSpend: c.totalLifetimeSpend + totalAmount,
          };
        })
      );

      if (paymentMethod === 'Udhaar') {
        const itemSummary = items
          .map((i) => `${i.quantity}${i.unit === 'packet' ? 'pkt' : i.unit} ${i.name.split(' ')[0]}`)
          .join(', ');
        const currentCust = customers.find((c) => c.id === customerId);
        const balanceAfter = (currentCust?.outstandingBalance ?? 0) + totalAmount;
        const entry = {
          id: `led-${Date.now()}`,
          customerId,
          type: 'udhaar',
          amount: totalAmount,
          description: itemSummary,
          transactionId: txId,
          createdAt: nowIso,
          balanceAfter,
        };
        setLedgerEntries((prev) => [...prev, entry]);
      }
    }

    showToast(
      `${paymentMethod === 'Udhaar' ? 'Udhaar' : 'Sale'} recorded: ${formatINR(totalAmount)} · ${customerName}`,
      true
    );
    return newTx;
  };

  const recordPayment = ({ customerId, amount, paymentMode, note }) => {
    const cust = customers.find((c) => c.id === customerId);
    if (!cust || amount <= 0) return;

    pushUndoSnapshot(`Payment ${formatINR(amount)} from ${cust.name}`);
    const nowIso = new Date().toISOString();
    const balanceAfter = Math.max(0, cust.outstandingBalance - amount);

    setCustomers((prev) =>
      prev.map((c) =>
        c.id === customerId
          ? { ...c, outstandingBalance: balanceAfter, lastTransactionAt: nowIso }
          : c
      )
    );

    const entry = {
      id: `led-${Date.now()}`,
      customerId,
      type: 'payment',
      amount,
      paymentMode,
      description: note?.trim() || `Payment received via ${paymentMode}`,
      createdAt: nowIso,
      balanceAfter,
    };
    setLedgerEntries((prev) => [...prev, entry]);

    if (balanceAfter === 0) {
      setTransactions((prev) =>
        prev.map((tx) =>
          tx.customerId === customerId && tx.status === 'Pending Udhaar'
            ? { ...tx, status: 'Settled' }
            : tx
        )
      );
    }

    showToast(`Received ${formatINR(amount)} (${paymentMode}) from ${cust.name}`, true);
  };

  const addCustomer = (data) => {
    const newCust = {
      ...data,
      id: `cust-${Date.now()}`,
      lastTransactionAt: new Date().toISOString(),
      totalLifetimeSpend: 0,
    };
    setCustomers((prev) => [newCust, ...prev]);
    showToast(`Added customer ${newCust.name}`);
    return newCust;
  };

  const addProduct = (data) => {
    const newProd = {
      ...data,
      id: `prod-${Date.now()}`,
      totalSold: 0,
    };
    setProducts((prev) => [newProd, ...prev]);
    showToast(`Added product ${newProd.name}`);
    return newProd;
  };

  const updateProduct = (updated) => {
    setProducts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
    showToast(`Updated ${updated.name}`);
  };

  const adjustStock = (productId, delta, reason) => {
    const prod = products.find((p) => p.id === productId);
    if (!prod) return;
    pushUndoSnapshot(`Stock adjust ${prod.name}`);
    setProducts((prev) =>
      prev.map((p) =>
        p.id === productId ? { ...p, stock: Math.max(0, Number((p.stock + delta).toFixed(2))) } : p
      )
    );
    showToast(
      `${delta >= 0 ? 'Added' : 'Removed'} ${Math.abs(delta)} ${prod.unit} ${prod.name}${reason ? ` (${reason})` : ''}`,
      true
    );
  };

  const markAllNotificationsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const markNotificationRead = (id) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  };

  const updateSettings = (partial) => {
    setSettings((prev) => ({ ...prev, ...partial }));
    if (partial.defaultLanguage) {
      setLanguageState(partial.defaultLanguage);
    }
    showToast('Shop settings saved');
  };

  const resetDemoData = () => {
    localStorage.removeItem(STORAGE_KEY);
    setCustomers(INITIAL_CUSTOMERS);
    setProducts(INITIAL_PRODUCTS);
    setTransactions(INITIAL_TRANSACTIONS);
    setLedgerEntries(INITIAL_LEDGER_ENTRIES);
    setNotifications(INITIAL_NOTIFICATIONS);
    setSettings(INITIAL_SETTINGS);
    setLanguageState(INITIAL_SETTINGS.defaultLanguage);
    setUndoStack([]);
    showToast('Demo data restored to defaults');
  };

  return (
    <StoreContext.Provider
      value={{
        customers,
        products,
        transactions,
        ledgerEntries,
        notifications,
        settings,
        activeTab,
        setActiveTab,
        language,
        setLanguage,
        toast,
        dismissToast: () => setToast(null),
        canUndo: undoStack.length > 0,
        undoLastAction,
        recordSaleOrUdhaar,
        recordPayment,
        addCustomer,
        addProduct,
        updateProduct,
        adjustStock,
        markAllNotificationsRead,
        markNotificationRead,
        updateSettings,
        resetDemoData,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
