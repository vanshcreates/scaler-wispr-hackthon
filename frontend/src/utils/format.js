export function formatINR(amount, showDecimals = false) {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : 0,
  }).format(safeAmount);
}

export function formatDateShort(iso) {
  const date = new Date(iso);
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatTimeShort(iso) {
  const date = new Date(iso);
  return date.toLocaleTimeString('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

export function formatDateTime(iso) {
  return `${formatDateShort(iso)} · ${formatTimeShort(iso)}`;
}

export function formatRelativeTime(iso) {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days}d ago`;
  return formatDateShort(iso);
}

export function getStockStatus(stock, minStock) {
  if (stock <= 0) return 'Out of Stock';
  if (stock <= minStock) return 'Low Stock';
  return 'In Stock';
}

export function isSameDay(iso, refDate = new Date()) {
  const d = new Date(iso);
  return (
    d.getFullYear() === refDate.getFullYear() &&
    d.getMonth() === refDate.getMonth() &&
    d.getDate() === refDate.getDate()
  );
}

export function getGreetingByLanguage(language) {
  switch (language) {
    case 'Punjabi':
      return {
        greeting: 'Sat Sri Akal, Shopkeeper',
        subtitle: 'Ajj da hisaab-kitaab te dukaan di report',
      };
    case 'Hindi':
      return {
        greeting: 'Namaste, Shopkeeper',
        subtitle: 'Aaj ki bikri, udhaar aur stock ka poora hisaab',
      };
    case 'English':
      return {
        greeting: 'Good Day, Shopkeeper',
        subtitle: 'Daily sales, customer udhaar, and inventory overview',
      };
    case 'Hinglish':
    default:
      return {
        greeting: 'Sat Sri Akal, Shopkeeper',
        subtitle: 'Aaj ka sales, udhaar aur inventory overview',
      };
  }
}
