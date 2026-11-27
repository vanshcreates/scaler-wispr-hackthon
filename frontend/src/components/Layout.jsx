import {
  BarChart3,
  Bell,
  BookOpen,
  Check,
  Globe,
  LayoutDashboard,
  LogOut,
  Menu,
  Mic,
  Package,
  PanelRightClose,
  PanelRightOpen,
  Receipt,
  RotateCcw,
  Settings,
  Users,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { useStore } from '../context/StoreContext.jsx';
import { VOICE_PRESETS } from '../data/mockData.js';
import { formatINR, formatRelativeTime } from '../utils/format.js';
import { parseVoiceCommand } from '../utils/voiceParser.js';
import { VoiceOrb } from './VoiceOrb.jsx';

const SHOPKEEPER_AVATAR_PATH = '/src/assets/images/shopkeeper_avatar_1795777720580.jpg';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'voice', label: 'Voice Assistant', icon: Mic },
  { id: 'udhaar', label: 'Udhaar Ledger', icon: BookOpen },
  { id: 'customers', label: 'Customers', icon: Users },
  { id: 'inventory', label: 'Inventory', icon: Package },
  { id: 'transactions', label: 'Sales & Transactions', icon: Receipt },
  { id: 'reports', label: 'Reports', icon: BarChart3 },
  { id: 'settings', label: 'Settings', icon: Settings },
];

const LANGUAGES = ['Hinglish', 'Hindi', 'Punjabi', 'English'];

export function Layout({ children, user, onLogout, authError }) {
  const {
    activeTab,
    setActiveTab,
    language,
    setLanguage,
    settings,
    notifications,
    markAllNotificationsRead,
    markNotificationRead,
    toast,
    dismissToast,
    canUndo,
    undoLastAction,
    customers,
    products,
    confirmVoiceCommand,
  } = useStore();

  const [notifOpen, setNotifOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [rightPanelOpen, setRightPanelOpen] = useState(false);
  const [avatarError, setAvatarError] = useState(false);

  const [quickListening, setQuickListening] = useState(false);
  const [quickTranscript, setQuickTranscript] = useState('');
  const [quickIntent, setQuickIntent] = useState(null);
  const [quickSaving, setQuickSaving] = useState(false);
  const [quickStatusText, setQuickStatusText] = useState(
    'Tap mic or a quick command to record without leaving this page.'
  );

  const notifRef = useRef(null);

  useEffect(() => {
    const onClickOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const runQuickVoice = (phrase) => {
    const preset =
      phrase ||
      (VOICE_PRESETS.find((p) => p.language === language) ?? VOICE_PRESETS[0])
        .transcript;

    setQuickListening(true);
    setQuickIntent(null);
    setQuickTranscript('');
    setQuickStatusText('Listening...');

    window.setTimeout(() => {
      setQuickTranscript(preset);
      setQuickListening(false);
      const res = parseVoiceCommand(preset, customers, products, language);
      if (res.ok) {
        setQuickIntent(res.intent);
        setQuickStatusText(res.intent.assistantReply);
      } else {
        setQuickStatusText(res.errorMessage);
      }
    }, 900);
  };

  const confirmQuickIntent = async () => {
    if (!quickIntent) return;
    setQuickSaving(true);
    setQuickStatusText('Saving voice command…');
    try {
      await confirmVoiceCommand(quickTranscript, language, quickIntent);
      setQuickIntent(null);
      setQuickTranscript('');
      setQuickStatusText('Saved! Ready for next command.');
    } catch (error) {
      setQuickStatusText(error.message || 'Could not save this voice command.');
    } finally {
      setQuickSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F7F2] text-[#172B4D] flex">
      {/* Desktop Fixed Left Sidebar */}
      <aside className="no-print hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 lg:left-0 bg-white border-r border-[#E6E4DC] z-30">
        <div className="h-16 px-6 flex items-center border-b border-[#ECEAE2]">
          <button
            type="button"
            onClick={() => setActiveTab('dashboard')}
            className="flex items-center gap-2.5 text-left"
          >
            <div className="w-9 h-9 rounded-xl bg-[#172B4D] flex items-center justify-center p-1.5 shrink-0">
              <img
                src="/assets/vanikhata-logo_6d23ae24.svg"
                alt="VaniKhata logo"
                className="w-full h-full object-contain pointer-events-none"
              />
            </div>
            <span className="text-lg font-extrabold tracking-tight text-[#172B4D] whitespace-nowrap">
              VaniKhata
            </span>
          </button>
        </div>

        <nav className="flex-1 px-3 py-5 space-y-1 overflow-y-auto" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`relative w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? 'text-white'
                    : 'text-[#475569] hover:text-[#172B4D] hover:bg-[#F8F7F2]'
                }`}
              >
                {active && (
                  <motion.div
                    layoutId="sidebarActiveBg"
                    transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                    className="absolute inset-0 rounded-xl bg-[#172B4D]"
                  />
                )}
                <span className="relative z-10 flex items-center gap-3">
                  <Icon size={18} />
                  <span>{item.label}</span>
                </span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#ECEAE2]">
          <div className="flex items-center gap-3">
            {!avatarError ? (
              <img
                src={SHOPKEEPER_AVATAR_PATH}
                alt={settings.ownerName}
                referrerPolicy="no-referrer"
                onError={() => setAvatarError(true)}
                className="w-10 h-10 rounded-full object-cover border border-[#E6E4DC] shrink-0"
              />
            ) : (
              <div className="w-10 h-10 rounded-full bg-[#172B4D] text-white flex items-center justify-center text-xs font-bold shrink-0">
                HS
              </div>
            )}
            <div className="min-w-0">
              <div className="text-sm font-bold text-[#172B4D] truncate">
                {settings.ownerName}
              </div>
              <div className="text-xs text-[#64748B] truncate">
                {settings.shopName}
              </div>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        <header className="no-print sticky top-0 z-20 h-14 sm:h-16 bg-white/95 backdrop-blur-xs border-b border-[#E6E4DC] px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
              className="lg:hidden p-2 -ml-2 rounded-xl text-[#172B4D] hover:bg-[#F8F7F2]"
            >
              <Menu size={20} />
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('dashboard')}
              className="lg:hidden flex items-center gap-2 text-left"
            >
              <span className="w-8 h-8 rounded-lg bg-[#172B4D] p-1 flex items-center justify-center shrink-0">
                <img
                  src="/assets/aistudio/vanikhata-logo_6d23ae24.svg"
                  alt=""
                  className="w-full h-full object-contain pointer-events-none"
                />
              </span>
              <span className="font-extrabold text-base text-[#172B4D] whitespace-nowrap">
                VaniKhata
              </span>
            </button>
            <div className="hidden lg:block min-w-0">
              <div className="text-sm font-bold text-[#172B4D] truncate">
                {settings.shopName}
              </div>
              <div className="text-xs text-[#64748B] truncate">
                {settings.address}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <div className="flex items-center gap-1.5 rounded-xl border border-[#DFDDD4] bg-[#F8F7F2] px-2.5 py-1.5">
              <Globe size={14} className="text-[#64748B] shrink-0" />
              <select
                aria-label="Select language"
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="bg-transparent text-xs font-semibold text-[#172B4D] focus:outline-none"
              >
                {LANGUAGES.map((lang) => (
                  <option key={lang} value={lang}>
                    {lang}
                  </option>
                ))}
              </select>
            </div>

            <div className="relative" ref={notifRef}>
              <button
                type="button"
                onClick={() => setNotifOpen((o) => !o)}
                aria-label="Notifications"
                className="relative p-2 rounded-xl border border-[#DFDDD4] bg-white text-[#172B4D] hover:bg-[#F8F7F2] transition-colors"
              >
                <Bell size={17} />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#EF4444] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                    {unreadCount}
                  </span>
                )}
              </button>

              <AnimatePresence>
                {notifOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 6, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.98 }}
                    transition={{ duration: 0.16 }}
                    className="absolute right-0 mt-2 w-80 sm:w-96 bg-white border border-[#E6E4DC] rounded-2xl shadow-xl overflow-hidden z-40"
                  >
                    <div className="px-4 py-3 border-b border-[#ECEAE2] flex items-center justify-between">
                      <span className="text-sm font-bold text-[#172B4D]">
                        Shop Alerts
                      </span>
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={markAllNotificationsRead}
                          className="text-xs font-semibold text-[#16A34A] hover:underline"
                        >
                          Mark all read
                        </button>
                      )}
                    </div>
                    <div className="divide-y divide-[#ECEAE2] max-h-80 overflow-y-auto">
                      {notifications.map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => {
                            markNotificationRead(n.id);
                            if (n.targetTab) setActiveTab(n.targetTab);
                            setNotifOpen(false);
                          }}
                          className={`w-full text-left px-4 py-3 hover:bg-[#F8F7F2] transition-colors ${
                            !n.read ? 'bg-[#F8F7F2]/60' : ''
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className="text-xs font-bold text-[#172B4D]">
                              {n.title}
                            </span>
                            <span className="text-[11px] text-[#64748B] shrink-0">
                              {formatRelativeTime(n.createdAt)}
                            </span>
                          </div>
                          <p className="text-xs text-[#475569] mt-0.5">
                            {n.detail}
                          </p>
                        </button>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {activeTab !== 'voice' && (
              <button
                type="button"
                onClick={() => setRightPanelOpen((v) => !v)}
                aria-label="Toggle quick voice panel"
                className="hidden xl:inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-[#DFDDD4] bg-white text-xs font-semibold text-[#172B4D] hover:bg-[#F8F7F2] transition-colors whitespace-nowrap"
              >
                {rightPanelOpen ? (
                  <PanelRightClose size={16} />
                ) : (
                  <PanelRightOpen size={16} />
                )}
                <span>Quick Voice</span>
              </button>
            )}
            {authError && (
              <span role="alert" className="hidden md:block max-w-48 truncate text-xs text-red-600">
                {authError}
              </span>
            )}
            <span className="hidden sm:block max-w-32 truncate text-xs font-semibold text-[#475569]">
              {user?.name}
            </span>
            <button
              type="button"
              onClick={onLogout}
              aria-label="Sign out"
              title="Sign out"
              className="p-2 rounded-xl border border-[#DFDDD4] bg-white text-[#172B4D] hover:bg-[#F8F7F2] transition-colors"
            >
              <LogOut size={16} />
            </button>
          </div>
        </header>

        <div className="flex-1 flex min-w-0">
          <main className="flex-1 min-w-0 p-4 sm:p-6 pb-24 lg:pb-8 max-w-[1360px] w-full mx-auto">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              >
                {children}
              </motion.div>
            </AnimatePresence>
          </main>

          <AnimatePresence>
            {rightPanelOpen && activeTab !== 'voice' && (
              <motion.aside
                initial={{ width: 0, opacity: 0 }}
                animate={{ width: 320, opacity: 1 }}
                exit={{ width: 0, opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="no-print hidden xl:flex flex-col border-l border-[#E6E4DC] bg-white shrink-0 overflow-hidden"
              >
                <div className="w-80 p-5 flex flex-col h-full">
                  <div className="flex items-center justify-between pb-4 border-b border-[#ECEAE2]">
                    <div>
                      <h3 className="text-sm font-bold text-[#172B4D]">
                        Quick Voice Panel
                      </h3>
                      <p className="text-[11px] text-[#64748B]">
                        Mode: {language}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setRightPanelOpen(false)}
                      className="p-1 rounded-lg text-[#64748B] hover:text-[#172B4D]"
                    >
                      <X size={16} />
                    </button>
                  </div>

                  <div className="py-6 flex flex-col items-center">
                    <VoiceOrb
                      compact
                      state={quickListening ? 'listening' : quickIntent ? 'confirm' : 'ready'}
                      onToggleMic={() => runQuickVoice()}
                    />
                  </div>

                  <div className="rounded-xl bg-[#F8F7F2] border border-[#ECEAE2] p-3.5 text-xs space-y-2">
                    {quickTranscript && (
                      <div className="font-semibold text-[#172B4D]">
                        &ldquo;{quickTranscript}&rdquo;
                      </div>
                    )}
                    <div className="text-[#475569]">{quickStatusText}</div>
                  </div>

                  {quickIntent && (
                    <div className="mt-4 rounded-xl border border-[#16A34A]/40 bg-[#DCFCE7]/35 p-3.5 space-y-2 text-xs">
                      <div className="font-bold text-[#172B4D]">
                        {quickIntent.kind === 'sale'
                          ? `${quickIntent.customerName} · ${formatINR(quickIntent.totalAmount)} (${quickIntent.paymentMethod})`
                          : quickIntent.kind === 'payment'
                            ? `${quickIntent.customerName} paid ${formatINR(quickIntent.amount)}`
                            : `Restock ${quickIntent.quantity} ${quickIntent.unit} ${quickIntent.productName}`}
                      </div>
                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={confirmQuickIntent}
                          disabled={quickSaving}
                          className="flex-1 py-2 rounded-lg bg-[#16A34A] text-white font-semibold hover:bg-[#15803D] disabled:opacity-60 inline-flex items-center justify-center gap-1"
                        >
                          <Check size={14} /> {quickSaving ? 'Saving…' : 'Confirm'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setQuickIntent(null)}
                          disabled={quickSaving}
                          className="px-3 py-2 rounded-lg border border-[#DFDDD4] bg-white text-[#475569] font-semibold"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="mt-auto pt-4 border-t border-[#ECEAE2]">
                    <button
                      type="button"
                      onClick={() => {
                        setRightPanelOpen(false);
                        setActiveTab('voice');
                      }}
                      className="w-full py-2.5 rounded-xl bg-[#172B4D] text-white text-xs font-semibold hover:bg-[#1E3A66]"
                    >
                      Open Full Voice Studio
                    </button>
                  </div>
                </div>
              </motion.aside>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileMenuOpen(false)}
              className="fixed inset-0 bg-[#172B4D]/40"
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-10 w-72 bg-white h-full border-r border-[#E6E4DC] flex flex-col"
            >
              <div className="h-14 px-5 flex items-center justify-between border-b border-[#ECEAE2]">
                <div className="flex items-center gap-2.5">
                  <span className="w-8 h-8 rounded-lg bg-[#172B4D] p-1 flex items-center justify-center shrink-0">
                    <img
                      src="/assets/aistudio/vanikhata-logo_6d23ae24.svg"
                      alt=""
                      className="w-full h-full object-contain pointer-events-none"
                    />
                  </span>
                  <span className="font-extrabold text-base text-[#172B4D]">
                    VaniKhata
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close navigation menu"
                  className="p-1.5 rounded-lg text-[#64748B]"
                >
                  <X size={18} />
                </button>
              </div>
              <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setActiveTab(item.id);
                        setMobileMenuOpen(false);
                      }}
                      className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold ${
                        active
                          ? 'bg-[#172B4D] text-white'
                          : 'text-[#475569] hover:bg-[#F8F7F2]'
                      }`}
                    >
                      <Icon size={18} />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Mobile Floating Microphone Button */}
      {activeTab !== 'voice' && (
        <button
          type="button"
          onClick={() => setActiveTab('voice')}
          aria-label="Open Voice Assistant"
          className="no-print lg:hidden fixed right-4 bottom-16 z-30 w-12 h-12 rounded-full bg-[#16A34A] text-white shadow-lg flex items-center justify-center hover:bg-[#15803D] active:scale-95 transition-transform"
        >
          <Mic size={20} />
        </button>
      )}

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="no-print lg:hidden fixed bottom-0 inset-x-0 z-20 h-14 bg-white border-t border-[#E6E4DC] grid grid-cols-5"
      >
        {[
          { id: 'dashboard', label: 'Home', icon: LayoutDashboard },
          { id: 'udhaar', label: 'Udhaar', icon: BookOpen },
          { id: 'voice', label: 'Voice', icon: Mic },
          { id: 'inventory', label: 'Stock', icon: Package },
          { id: 'transactions', label: 'Bills', icon: Receipt },
        ].map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold ${
                active ? 'text-[#172B4D]' : 'text-[#64748B]'
              }`}
            >
              <Icon size={17} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Undo / Action Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            className="no-print fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-50 bg-[#172B4D] text-white px-4 py-3 rounded-xl shadow-xl flex items-center gap-3 max-w-[92vw]"
          >
            <span className="text-xs sm:text-sm font-medium truncate">
              {toast.message}
            </span>
            {toast.canUndo && canUndo && (
              <button
                type="button"
                onClick={undoLastAction}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-xs font-bold text-white shrink-0"
              >
                <RotateCcw size={12} />
                Undo
              </button>
            )}
            <button
              type="button"
              onClick={dismissToast}
              aria-label="Dismiss notification"
              className="text-white/70 hover:text-white shrink-0"
            >
              <X size={15} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
