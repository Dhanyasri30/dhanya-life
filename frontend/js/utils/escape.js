/**
 * Security & Formatting Utilities
 */
const HTML_ESCAPES = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;'
};

export function escapeHtml(value) {
  if (value === null || value === undefined) return '';
  return String(value).replace(/[&<>"']/g, (ch) => HTML_ESCAPES[ch]);
}

export function getGreeting(timeZone = 'Asia/Kolkata') {
  try {
    const hourStr = new Intl.DateTimeFormat('en-US', {
      hour: 'numeric',
      hour12: false,
      timeZone
    }).format(new Date());
    const hour = Number(hourStr);
    if (hour < 5) return 'Good late night';
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    if (hour < 21) return 'Good evening';
    return 'Good night';
  } catch {
    return 'Welcome back';
  }
}

export function formatLongDate(date = new Date(), timeZone = 'Asia/Kolkata') {
  try {
    return new Intl.DateTimeFormat('en-IN', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      timeZone
    }).format(date);
  } catch {
    return date.toDateString();
  }
}

export function formatDateTime(isoString, timeZone = 'Asia/Kolkata', timeFormat = '12H') {
  if (!isoString) return '—';
  try {
    return new Intl.DateTimeFormat('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: timeFormat !== '24H',
      timeZone
    }).format(new Date(isoString));
  } catch {
    return String(isoString);
  }
}

export function formatCurrency(amount, symbol = '₹', code = 'INR') {
  const num = Number(amount ?? 0);
  try {
    return new Intl.NumberFormat(code === 'INR' ? 'en-IN' : 'en-US', {
      style: 'currency',
      currency: code,
      maximumFractionDigits: num % 1 === 0 ? 0 : 2
    }).format(num);
  } catch {
    return `${symbol}${num.toFixed(0)}`;
  }
}

export function initials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}
