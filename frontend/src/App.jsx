/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { MotionConfig } from 'motion/react';
import { useState } from 'react';
import { AuthScreen } from './components/AuthScreen.jsx';
import { Layout } from './components/Layout.jsx';
import {
  AddCustomerModal,
  AdjustStockModal,
  CustomerDrawer,
  ProductModal,
  ReceiptDrawer,
  ReceivePaymentModal,
  RecordSaleModal,
  SendReminderModal,
  StatementModal,
} from './components/Modals.jsx';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import { StoreProvider, useStore } from './context/StoreContext.jsx';
import { CustomersView } from './views/CustomersView.jsx';
import { DashboardView } from './views/DashboardView.jsx';
import { InventoryView } from './views/InventoryView.jsx';
import { ReportsView } from './views/ReportsView.jsx';
import { SettingsView } from './views/SettingsView.jsx';
import { TransactionsView } from './views/TransactionsView.jsx';
import { UdhaarLedgerView } from './views/UdhaarLedgerView.jsx';
import { VoiceAssistantView } from './views/VoiceAssistantView.jsx';

function VaniKhataAppShell({ user }) {
  const { logout, authError } = useAuth();
  const { activeTab, customers, isLoading, loadError, refreshStore } = useStore();

  const [saleModalOpen, setSaleModalOpen] = useState(false);
  const [saleDefaultMode, setSaleDefaultMode] = useState('Cash');

  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [paymentCustomerId, setPaymentCustomerId] = useState(undefined);

  const [addCustomerOpen, setAddCustomerOpen] = useState(false);

  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);

  const [stockModalOpen, setStockModalOpen] = useState(false);
  const [stockProduct, setStockProduct] = useState(null);

  const [receiptTx, setReceiptTx] = useState(null);
  const [drawerCustomerId, setDrawerCustomerId] = useState(null);
  const [reminderCustomerId, setReminderCustomerId] = useState(null);
  const [statementCustomerId, setStatementCustomerId] = useState(null);

  const drawerCustomer =
    customers.find((c) => c.id === drawerCustomerId) ?? null;
  const reminderCustomer =
    customers.find((c) => c.id === reminderCustomerId) ?? null;
  const statementCustomer =
    customers.find((c) => c.id === statementCustomerId) ?? null;

  const openSaleModal = (mode) => {
    setSaleDefaultMode(mode);
    setSaleModalOpen(true);
  };

  const openPaymentModal = (customerId) => {
    setPaymentCustomerId(customerId);
    setPaymentModalOpen(true);
  };

  const openStockModal = (product) => {
    setStockProduct(product ?? null);
    setStockModalOpen(true);
  };

  if (isLoading) {
    return (
      <main className="min-h-screen bg-[#F8F7F2] flex items-center justify-center">
        <p role="status" className="text-sm font-semibold text-[#64748B]">
          Loading your shop data…
        </p>
      </main>
    );
  }

  return (
    <Layout user={user} onLogout={logout} authError={authError}>
      {loadError && (
        <div
          role="alert"
          className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          <span>{loadError}</span>
          <button
            type="button"
            onClick={() => refreshStore()}
            className="font-bold underline"
          >
            Retry
          </button>
        </div>
      )}
      {activeTab === 'dashboard' && (
        <DashboardView
          onOpenSaleModal={openSaleModal}
          onOpenPaymentModal={openPaymentModal}
          onOpenStockModal={openStockModal}
          onOpenReceipt={setReceiptTx}
          onSelectCustomer={(c) => setDrawerCustomerId(c.id)}
        />
      )}

      {activeTab === 'voice' && <VoiceAssistantView />}

      {activeTab === 'udhaar' && (
        <UdhaarLedgerView
          onOpenPaymentModal={openPaymentModal}
          onOpenSaleModal={() => openSaleModal('Udhaar')}
          onSendReminder={(c) => setReminderCustomerId(c.id)}
          onOpenStatement={(c) => setStatementCustomerId(c.id)}
        />
      )}

      {activeTab === 'customers' && (
        <CustomersView
          onAddCustomer={() => setAddCustomerOpen(true)}
          onSelectCustomer={(c) => setDrawerCustomerId(c.id)}
          onReceivePayment={openPaymentModal}
        />
      )}

      {activeTab === 'inventory' && (
        <InventoryView
          onAddProduct={() => {
            setEditingProduct(null);
            setProductModalOpen(true);
          }}
          onEditProduct={(prod) => {
            setEditingProduct(prod);
            setProductModalOpen(true);
          }}
          onOpenStockModal={openStockModal}
        />
      )}

      {activeTab === 'transactions' && (
        <TransactionsView
          onOpenReceipt={setReceiptTx}
          onOpenSaleModal={() => openSaleModal('Cash')}
        />
      )}

      {activeTab === 'reports' && <ReportsView />}

      {activeTab === 'settings' && <SettingsView />}

      <RecordSaleModal
        open={saleModalOpen}
        onClose={() => setSaleModalOpen(false)}
        defaultMode={saleDefaultMode}
      />

      <ReceivePaymentModal
        open={paymentModalOpen}
        onClose={() => setPaymentModalOpen(false)}
        preselectedCustomerId={paymentCustomerId}
      />

      <AddCustomerModal
        open={addCustomerOpen}
        onClose={() => setAddCustomerOpen(false)}
      />

      <ProductModal
        open={productModalOpen}
        onClose={() => setProductModalOpen(false)}
        editingProduct={editingProduct}
      />

      <AdjustStockModal
        open={stockModalOpen}
        onClose={() => setStockModalOpen(false)}
        preselectedProduct={stockProduct}
      />

      <ReceiptDrawer
        transaction={receiptTx}
        onClose={() => setReceiptTx(null)}
      />

      <CustomerDrawer
        customer={drawerCustomer}
        onClose={() => setDrawerCustomerId(null)}
        onReceivePayment={(cid) => {
          setDrawerCustomerId(null);
          openPaymentModal(cid);
        }}
        onSendReminder={(c) => {
          setDrawerCustomerId(null);
          setReminderCustomerId(c.id);
        }}
      />

      <SendReminderModal
        customer={reminderCustomer}
        onClose={() => setReminderCustomerId(null)}
      />

      <StatementModal
        customer={statementCustomer}
        onClose={() => setStatementCustomerId(null)}
      />
    </Layout>
  );
}

function AuthenticatedApp() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <main className="min-h-screen bg-[#F8F7F2] flex items-center justify-center">
        <p role="status" className="text-sm font-semibold text-[#64748B]">
          Checking your account…
        </p>
      </main>
    );
  }
  if (!user) {
    return <AuthScreen />;
  }

  return (
    <StoreProvider
      key={user.shopId}
      shopId={user.shopId}
      shopProfile={user}
    >
      <VaniKhataAppShell user={user} />
    </StoreProvider>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <AuthProvider>
        <AuthenticatedApp />
      </AuthProvider>
    </MotionConfig>
  );
}
