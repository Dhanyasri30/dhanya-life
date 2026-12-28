/**
 * DHANYA Advanced Theme Manager
 * 15 Coordinated Ready-Made Themes + 8 Interface Styles + 8-Color Custom Creator + DB Persistence
 */
export const READY_THEMES = {
  'ocean-blue': {
    label: 'Ocean Blue', desc: 'Blue & cyan', accent: '#3B82F6', secondary: '#06B6D4', button: '#2563EB',
    dark:  { bg: '#08101E', sidebar: '#0B1528', card: '#101E36', border: '#1E3A5F', text: '#F0F7FF' },
    light: { bg: '#F0F7FF', sidebar: '#FFFFFF', card: '#FFFFFF', border: '#BFDBFE', text: '#0F172A' }
  },
  'midnight-purple': {
    label: 'Midnight Purple', desc: 'Violet & deep purple', accent: '#8B5CF6', secondary: '#C084FC', button: '#7C3AED',
    dark:  { bg: '#0D081C', sidebar: '#130C29', card: '#1B1238', border: '#31205E', text: '#F5F3FF' },
    light: { bg: '#F5F3FF', sidebar: '#FFFFFF', card: '#FFFFFF', border: '#DDD6FE', text: '#1E1B4B' }
  },
  'emerald-forest': {
    label: 'Emerald Forest', desc: 'Green & dark emerald', accent: '#10B981', secondary: '#14B8A6', button: '#059669',
    dark:  { bg: '#071411', sidebar: '#0B1D19', card: '#102923', border: '#1B4339', text: '#ECFDF5' },
    light: { bg: '#ECFDF5', sidebar: '#FFFFFF', card: '#FFFFFF', border: '#A7F3D0', text: '#064E3B' }
  },
  'sunset-orange': {
    label: 'Sunset Orange', desc: 'Orange & warm amber', accent: '#F97316', secondary: '#F59E0B', button: '#EA580C',
    dark:  { bg: '#160D08', sidebar: '#1E120B', card: '#2A1910', border: '#4A2B18', text: '#FFF7ED' },
    light: { bg: '#FFF7ED', sidebar: '#FFFFFF', card: '#FFFFFF', border: '#FED7AA', text: '#431407' }
  },
  'rose-pink': {
    label: 'Rose Pink', desc: 'Pink & magenta', accent: '#EC4899', secondary: '#F43F5E', button: '#DB2777',
    dark:  { bg: '#170A12', sidebar: '#200E19', card: '#2B1322', border: '#4E223D', text: '#FDF2F8' },
    light: { bg: '#FDF2F8', sidebar: '#FFFFFF', card: '#FFFFFF', border: '#FBCFE8', text: '#500724' }
  },
  'arctic-cyan': {
    label: 'Arctic Cyan', desc: 'Cyan & ice blue', accent: '#06B6D4', secondary: '#38BDF8', button: '#0891B2',
    dark:  { bg: '#07131A', sidebar: '#0A1B24', card: '#0F2531', border: '#1C4154', text: '#ECFEFF' },
    light: { bg: '#ECFEFF', sidebar: '#FFFFFF', card: '#FFFFFF', border: '#A5F3FC', text: '#083344' }
  },
  'royal-indigo': {
    label: 'Royal Indigo', desc: 'Indigo & violet', accent: '#6366F1', secondary: '#A855F7', button: '#4F46E5',
    dark:  { bg: '#0B0D1D', sidebar: '#10132A', card: '#171B3A', border: '#2A3163', text: '#EEF2FF' },
    light: { bg: '#EEF2FF', sidebar: '#FFFFFF', card: '#FFFFFF', border: '#C7D2FE', text: '#1E1B4B' }
  },
  'crimson-red': {
    label: 'Crimson Red', desc: 'Red & dark charcoal', accent: '#EF4444', secondary: '#F87171', button: '#DC2626',
    dark:  { bg: '#140A0B', sidebar: '#1B0E10', card: '#261417', border: '#492227', text: '#FEF2F2' },
    light: { bg: '#FEF2F2', sidebar: '#FFFFFF', card: '#FFFFFF', border: '#FECACA', text: '#450A0A' }
  },
  'golden-luxury': {
    label: 'Golden Luxury', desc: 'Gold & black', accent: '#EAB308', secondary: '#F59E0B', button: '#CA8A04',
    dark:  { bg: '#0A0907', sidebar: '#12100B', card: '#1A1710', border: '#3D341C', text: '#FEFCE8' },
    light: { bg: '#FEFCE8', sidebar: '#FFFFFF', card: '#FFFFFF', border: '#FDE68A', text: '#422006' }
  },
  'lavender-dream': {
    label: 'Lavender Dream', desc: 'Lavender & soft purple', accent: '#A78BFA', secondary: '#E879F9', button: '#8B5CF6',
    dark:  { bg: '#110D1C', sidebar: '#171226', card: '#201A36', border: '#382D5C', text: '#F5F3FF' },
    light: { bg: '#F6F4FF', sidebar: '#FFFFFF', card: '#FFFFFF', border: '#DDD6FE', text: '#2E1065' }
  },
  'mint-fresh': {
    label: 'Mint Fresh', desc: 'Mint & teal', accent: '#2DD4BF', secondary: '#34D399', button: '#0D9488',
    dark:  { bg: '#071413', sidebar: '#0A1D1B', card: '#102926', border: '#1B4742', text: '#F0FDFA' },
    light: { bg: '#F0FDFA', sidebar: '#FFFFFF', card: '#FFFFFF', border: '#99F6E4', text: '#134E4A' }
  },
  'solar-yellow': {
    label: 'Solar Yellow', desc: 'Yellow & orange', accent: '#FACC15', secondary: '#FB923C', button: '#EAB308',
    dark:  { bg: '#141107', sidebar: '#1D180A', card: '#28210E', border: '#4A3D17', text: '#FEFCE8' },
    light: { bg: '#FEFCE8', sidebar: '#FFFFFF', card: '#FFFFFF', border: '#FEF08A', text: '#422006' }
  },
  'monochrome': {
    label: 'Monochrome', desc: 'Black, white & grey', accent: '#94A3B8', secondary: '#CBD5E1', button: '#475569',
    dark:  { bg: '#09090B', sidebar: '#111113', card: '#18181B', border: '#27272A', text: '#FAFAFA' },
    light: { bg: '#F8FAFC', sidebar: '#FFFFFF', card: '#FFFFFF', border: '#CBD5E1', text: '#09090B' }
  },
  'neon-cyber': {
    label: 'Neon Cyber', desc: 'Neon blue, pink & purple', accent: '#00D4FF', secondary: '#FF2E97', button: '#7C3AED',
    dark:  { bg: '#070714', sidebar: '#0C0C22', card: '#131333', border: '#2C2366', text: '#F0F9FF' },
    light: { bg: '#F0F4FF', sidebar: '#FFFFFF', card: '#FFFFFF', border: '#C7D2FE', text: '#0F0A2C' }
  },
  'graphite': {
    label: 'Graphite', desc: 'Charcoal & silver', accent: '#64748B', secondary: '#94A3B8', button: '#475569',
    dark:  { bg: '#0F1115', sidebar: '#15181E', card: '#1C2028', border: '#2E3440', text: '#E5E9F0' },
    light: { bg: '#F1F3F5', sidebar: '#FFFFFF', card: '#FFFFFF', border: '#CED4DA', text: '#1F242D' }
  }
};

export const INTERFACE_STYLES = [
  { id: 'minimal', label: 'Minimal', desc: 'Clean & calm' },
  { id: 'glassmorphism', label: 'Glassmorphism', desc: 'Translucent panels' },
  { id: 'soft-ui', label: 'Soft UI', desc: 'Soft raised depth' },
  { id: 'gradient', label: 'Gradient', desc: 'Rich color wash' },
  { id: 'modern-flat', label: 'Modern Flat', desc: 'Crisp zero shadow' },
  { id: 'premium-dark', label: 'Premium Dark', desc: 'High-contrast luxe' },
  { id: 'frosted-glass', label: 'Frosted Glass', desc: 'Heavy blur layers' },
  { id: 'neon-futuristic', label: 'Neon Futuristic', desc: 'Subtle cyber glow' }
];

// Kept for backward compatibility with older modules/imports
export const ACCENT_PALETTES = {
  'electric-blue': { label: 'Electric Blue', hex: '#3B82F6', hover: '#2563EB', secondary: '#06B6D4' },
  'violet':        { label: 'Violet',        hex: '#8B5CF6', hover: '#7C3AED', secondary: '#EC4899' },
  'emerald':       { label: 'Emerald',       hex: '#10B981', hover: '#059669', secondary: '#14B8A6' },
  'cyan':          { label: 'Cyan',          hex: '#06B6D4', hover: '#0891B2', secondary: '#3B82F6' },
  'rose':          { label: 'Rose',          hex: '#F43F5E', hover: '#E11D48', secondary: '#F97316' },
  'amber':         { label: 'Amber',         hex: '#F59E0B', hover: '#D97706', secondary: '#EF4444' },
  'monochrome':    { label: 'Monochrome',    hex: '#64748B', hover: '#475569', secondary: '#94A3B8' }
};

export const DEFAULT_THEME = {
  appearanceMode: 'DARK',
  selectedTheme: 'ocean-blue',
  accentPalette: 'electric-blue',
  customAccentHex: '#3B82F6',
  sidebarStyle: 'default',
  backgroundStyle: 'subtle-mesh',
  cardStyle: 'elevated',
  borderStyle: 'subtle',
  interfaceStyle: 'minimal',
  interfaceDensity: 'comfortable',
  sidebarCollapsed: false,
  reducedMotion: false,
  customThemeConfig: null,
  defaultThemeId: null
};

const STORAGE_KEY = 'mode365_theme';
let mediaListenerBound = false;

export function getCachedTheme() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_THEME };
    return { ...DEFAULT_THEME, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_THEME };
  }
}

export function saveCachedTheme(theme) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...DEFAULT_THEME, ...theme }));
  } catch {}
}

export function parseCustomConfig(raw) {
  if (!raw) return null;
  if (typeof raw === 'object') return raw;
  try { return JSON.parse(raw); } catch { return null; }
}

export function hexToRgb(hex) {
  const clean = String(hex || '#3B82F6').replace('#', '');
  if (!/^[0-9A-Fa-f]{6}$/.test(clean)) return { r: 59, g: 130, b: 246 };
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16)
  };
}

function channelLuminance(c) {
  const s = c / 255;
  return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
}

export function relativeLuminance(hex) {
  const { r, g, b } = hexToRgb(hex);
  return 0.2126 * channelLuminance(r) + 0.7152 * channelLuminance(g) + 0.0722 * channelLuminance(b);
}

export function contrastRatio(hexA, hexB) {
  const l1 = relativeLuminance(hexA);
  const l2 = relativeLuminance(hexB);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

export function pickAccessibleText(bgHex) {
  return contrastRatio(bgHex, '#FFFFFF') >= contrastRatio(bgHex, '#0F172A') ? '#FFFFFF' : '#0F172A';
}

function darkenHex(hex, amount = 0.14) {
  const { r, g, b } = hexToRgb(hex);
  const adj = (v) => Math.max(0, Math.min(255, Math.round(v * (1 - amount))));
  const toH = (v) => adj(v).toString(16).padStart(2, '0');
  return `#${toH(r)}${toH(g)}${toH(b)}`;
}

export function resolveAppearanceMode(mode) {
  if (mode === 'SYSTEM') {
    return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
  }
  return mode === 'LIGHT' ? 'light' : 'dark';
}

export function getResolvedPaletteColors(themeInput) {
  const theme = { ...DEFAULT_THEME, ...(themeInput || {}) };
  const mode = resolveAppearanceMode(theme.appearanceMode);
  const preset = READY_THEMES[theme.selectedTheme] || READY_THEMES['ocean-blue'];
  const base = preset[mode] || preset.dark;
  const custom = theme.selectedTheme === 'custom' ? parseCustomConfig(theme.customThemeConfig) : null;

  const isHex = (v) => typeof v === 'string' && /^#[0-9A-Fa-f]{6}$/.test(v);
  return {
    background: custom && isHex(custom.background) ? custom.background : base.bg,
    sidebar: custom && isHex(custom.sidebar) ? custom.sidebar : base.sidebar,
    card: custom && isHex(custom.card) ? custom.card : base.card,
    border: custom && isHex(custom.border) ? custom.border : base.border,
    text: custom && isHex(custom.text) ? custom.text : base.text,
    primaryAccent: custom && isHex(custom.primaryAccent) ? custom.primaryAccent : (theme.accentPalette === 'custom' && isHex(theme.customAccentHex) ? theme.customAccentHex : preset.accent),
    secondaryAccent: custom && isHex(custom.secondaryAccent) ? custom.secondaryAccent : preset.secondary,
    button: custom && isHex(custom.button) ? custom.button : (theme.accentPalette === 'custom' && isHex(theme.customAccentHex) ? theme.customAccentHex : preset.button)
  };
}

export function applyTheme(themeInput) {
  const theme = { ...DEFAULT_THEME, ...(themeInput || {}) };
  const root = document.documentElement;
  const resolved = resolveAppearanceMode(theme.appearanceMode);
  const colors = getResolvedPaletteColors(theme);

  root.setAttribute('data-theme', resolved);
  root.setAttribute('data-sidebar', theme.sidebarStyle || 'default');
  root.setAttribute('data-bg', theme.backgroundStyle || 'subtle-mesh');
  root.setAttribute('data-card', theme.cardStyle || 'elevated');
  root.setAttribute('data-border', theme.borderStyle || 'subtle');
  root.setAttribute('data-density', theme.interfaceDensity || 'comfortable');
  root.setAttribute('data-ui-style', theme.interfaceStyle || 'minimal');
  root.setAttribute('data-reduced-motion', theme.reducedMotion ? 'true' : 'false');

  const rgb = hexToRgb(colors.primaryAccent);
  const secRgb = hexToRgb(colors.secondaryAccent);
  const cardRgb = hexToRgb(colors.card);
  const sbRgb = hexToRgb(colors.sidebar);

  root.style.setProperty('--bg-app', colors.background);
  root.style.setProperty('--bg-sidebar', colors.sidebar);
  root.style.setProperty('--bg-surface', colors.card);
  root.style.setProperty('--bg-surface-elevated', colors.card);
  root.style.setProperty('--bg-glass', `rgba(${cardRgb.r}, ${cardRgb.g}, ${cardRgb.b}, ${resolved === 'dark' ? '0.68' : '0.76'})`);
  root.style.setProperty('--bg-sidebar-glass', `rgba(${sbRgb.r}, ${sbRgb.g}, ${sbRgb.b}, ${resolved === 'dark' ? '0.76' : '0.82'})`);
  root.style.setProperty('--border-default', colors.border);
  root.style.setProperty('--border-subtle', colors.border);
  root.style.setProperty('--text-primary', colors.text);
  root.style.setProperty('--accent', colors.primaryAccent);
  root.style.setProperty('--accent-hover', darkenHex(colors.primaryAccent, 0.14));
  root.style.setProperty('--accent-secondary', colors.secondaryAccent);
  root.style.setProperty('--accent-button', colors.button);
  root.style.setProperty('--accent-rgb', `${rgb.r}, ${rgb.g}, ${rgb.b}`);
  root.style.setProperty('--accent-secondary-rgb', `${secRgb.r}, ${secRgb.g}, ${secRgb.b}`);
  root.style.setProperty('--accent-contrast', pickAccessibleText(colors.primaryAccent));
  root.style.setProperty('--accent-button-contrast', pickAccessibleText(colors.button));
  root.style.setProperty('--accent-soft', `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.14)`);
  root.style.setProperty('--accent-border', `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.34)`);

  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) metaTheme.setAttribute('content', colors.primaryAccent);

  if (!mediaListenerBound) {
    mediaListenerBound = true;
    const mq = window.matchMedia('(prefers-color-scheme: light)');
    mq.addEventListener('change', () => {
      const current = getCachedTheme();
      if (current.appearanceMode === 'SYSTEM') applyTheme(current);
    });
  }

  return theme;
}

export function toggleQuickMode() {
  const current = getCachedTheme();
  const isDark = resolveAppearanceMode(current.appearanceMode) === 'dark';
  const next = { ...current, appearanceMode: isDark ? 'LIGHT' : 'DARK' };
  saveCachedTheme(next);
  applyTheme(next);
  return next;
}
