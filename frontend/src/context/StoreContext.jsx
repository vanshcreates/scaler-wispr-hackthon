import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiRequest } from '../api/client.js';
import { INITIAL_SETTINGS } from '../data/mockData.js';
import { formatINR } from '../utils/format.js';

const StoreContext = createContext(null);

function initialSettings(shopProfile) {
  return {
    ...INITIAL_SETTINGS,
    shopName: shopProfile?.shopName || '',
    ownerName: shopProfile?.name || '',
    phone: shopProfile?.phone || '',
  };
}

export function StoreProvider({ children, shopId, shopProfile }) {
  const [customers, setCustomers] = useState([]);
  const [products, setProducts] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [ledgerEntries, setLedgerEntries] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [settings, setSettings] = useState(() => initialSettings(shopProfile));
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [activeTab, setActiveTab] = useState('dashboard');
  const [language, setLanguageState] = useState(
    shopProfile?.defaultLanguage || INITIAL_SETTINGS.defaultLanguage,
  );
  const [toast, setToast] = useState(null);

  const refreshStore = useCallback(async ({ showLoading = false } = {}) => {
    if (showLoading) {
      setIsLoading(true);
    }
    setLoadError('');

    try {
      const [shop, nextCustomers, nextProducts, nextTransactions, nextLedgerEntries] =
        await Promise.all([
          apiRequest('/api/shop'),
          apiRequest('/api/customers'),
          apiRequest('/api/products'),
          apiRequest('/api/transactions'),
          apiRequest('/api/ledger'),
        ]);
      setSettings({ ...INITIAL_SETTINGS, ...shop });
      setLanguageState(shop.defaultLanguage || INITIAL_SETTINGS.defaultLanguage);
      setCustomers(nextCustomers);
      setProducts(nextProducts);
      setTransactions(nextTransactions);
      setLedgerEntries(nextLedgerEntries);
      setNotifications([]);
      return true;
    } catch (error) {
      setLoadError(error.message || 'Could not load shop data');
      return false;
    } finally {
      if (showLoading) {
        setIsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    refreshStore({ showLoading: true });
  }, [refreshStore, shopId]);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = window.setTimeout(() => setToast(null), 5500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const showToast = (message, canUndo = false) => {
    setToast({ id: String(Date.now()), message, canUndo });
  };

  const refreshAfterMutation = async (successMessage) => {
    const refreshed = await refreshStore();
    showToast(
      refreshed
        ? successMessage
        : `${successMessage}. Saved, but the latest data could not be reloaded.`,
    );
  };

  const recordSaleOrUdhaar = async ({
    customerId,
    items,
    paymentMethod,
    source = 'Manual',
    transcript,
  }) => {
    const transaction = await apiRequest('/api/transactions', {
      method: 'POST',
      body: JSON.stringify({
        customerId: customerId || null,
        items: items.map(({ productId, quantity }) => ({ productId, quantity })),
        paymentMethod,
        source,
        transcript,
      }),
    });
    await refreshAfterMutation(
      `${paymentMethod === 'Udhaar' ? 'Udhaar' : 'Sale'} recorded: ${formatINR(transaction.totalAmount)}`,
    );
    return transaction;
  };

  const recordPayment = async ({ customerId, amount, paymentMode, note }) => {
    const entry = await apiRequest(`/api/customers/${customerId}/payments`, {
      method: 'POST',
      body: JSON.stringify({ amount, paymentMode, note }),
    });
    const customer = customers.find((item) => item.id === customerId);
    await refreshAfterMutation(
      `Received ${formatINR(amount)} (${paymentMode})${customer ? ` from ${customer.name}` : ''}`,
    );
    return entry;
  };

  const addCustomer = async (data) => {
    const customer = await apiRequest('/api/customers', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    await refreshAfterMutation(`Added customer ${customer.name}`);
    return customer;
  };

  const addProduct = async (data) => {
    const product = await apiRequest('/api/products', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    await refreshAfterMutation(`Added product ${product.name}`);
    return product;
  };

  const updateProduct = async (updated) => {
    const fields = { ...updated };
    const id = fields.id;
    delete fields.id;
    delete fields.stock;
    delete fields.totalSold;
    delete fields.createdAt;
    delete fields.updatedAt;
    const product = await apiRequest(`/api/products/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(fields),
    });
    await refreshAfterMutation(`Updated ${product.name}`);
    return product;
  };

  const adjustStock = async (productId, delta, reason, source = 'Manual', transcript) => {
    const result = await apiRequest(`/api/products/${productId}/stock-adjustments`, {
      method: 'POST',
      body: JSON.stringify({ delta, reason, source, transcript }),
    });
    await refreshAfterMutation('Inventory updated');
    return result;
  };

  const confirmVoiceCommand = async (transcript, language, parsedIntent) => {
    const command = await apiRequest('/api/voice-commands', {
      method: 'POST',
      body: JSON.stringify({ transcript, language, parsedIntent }),
    });
    const result = await apiRequest(`/api/voice-commands/${command.id}/confirm`, {
      method: 'POST',
    });
    await refreshAfterMutation('Voice command saved');
    return result.outcome;
  };

  const updateSettings = async (partial) => {
    const editableSettings = {
      shopName: partial.shopName,
      ownerName: partial.ownerName,
      phone: partial.phone,
      address: partial.address,
      gstin: partial.gstin,
      defaultLanguage: partial.defaultLanguage,
      voiceFeedback: partial.voiceFeedback,
      autoConfirmBelow: partial.autoConfirmBelow,
      reminderTemplate: partial.reminderTemplate,
    };
    const fields = Object.fromEntries(
      Object.entries(editableSettings).filter(([, value]) => value !== undefined),
    );
    const shop = await apiRequest('/api/shop', {
      method: 'PATCH',
      body: JSON.stringify(fields),
    });
    setSettings({ ...INITIAL_SETTINGS, ...shop });
    if (shop.defaultLanguage) {
      setLanguageState(shop.defaultLanguage);
    }
    showToast('Shop settings saved');
    return shop;
  };

  const setLanguage = async (nextLanguage) => {
    try {
      await updateSettings({ defaultLanguage: nextLanguage });
    } catch (error) {
      showToast(error.message || 'Could not update language');
    }
  };

  const markAllNotificationsRead = () => {
    setNotifications((current) => current.map((item) => ({ ...item, read: true })));
  };

  const markNotificationRead = (id) => {
    setNotifications((current) =>
      current.map((item) => (item.id === id ? { ...item, read: true } : item)),
    );
  };

  const resetDemoData = async () => {
    const refreshed = await refreshStore();
    showToast(refreshed ? 'Data refreshed from the server' : 'Could not refresh server data');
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
        reportError: (message) => showToast(message),
        canUndo: false,
        undoLastAction: () => showToast('Undo is not available for saved server data'),
        recordSaleOrUdhaar,
        recordPayment,
        addCustomer,
        addProduct,
        updateProduct,
        adjustStock,
        confirmVoiceCommand,
        markAllNotificationsRead,
        markNotificationRead,
        updateSettings,
        resetDemoData,
        isLoading,
        loadError,
        refreshStore,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const context = useContext(StoreContext);
  if (!context) {
    throw new Error('useStore must be used inside StoreProvider');
  }
  return context;
}
