/**
 * DHANYA Shared Brand Configuration & Navigation Registry
 */
export const BRAND = {
  name: 'DHANYA',
  tagline: 'My Life. My Journey. My Space.',
  shortTagline: 'MY LIFE. MY JOURNEY.',
  description: 'DHANYA — My Life. My Journey. My Space. Your personal digital space for daily life, goals, learning, health, savings, and memories.',
  logo: '/assets/icons/logo.svg'
};

// Backend API Base URL:
// - Locally (localhost / 127.0.0.1), leave empty so frontend/server.js proxies /api/* to Spring Boot.
// - In production (e.g., Vercel), set window.DHANYA_API_BASE (or window.MODE365_API_BASE) in index/login/register.html
//   to your publicly deployed Spring Boot URL (e.g., https://dhanya-api.onrender.com), OR configure a /api/* rewrite in vercel.json.
const _rawApiBase = (typeof window !== 'undefined' && (window.DHANYA_API_BASE || window.MODE365_API_BASE)) || '';
export const API_BASE_URL = String(_rawApiBase).trim().replace(/\/+$/, '');
export const IS_LOCAL_HOST = typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');

export const NAV_GROUPS = [
  {
    id: 'main',
    label: 'MAIN',
    items: [
      { id: 'dashboard', path: '/dashboard', label: 'Dashboard', icon: 'layoutDashboard', live: true, phase: 1 },
      { id: 'my-day', path: '/my-day', label: 'My Day', icon: 'sun', live: true, phase: 2 },
      { id: 'calendar', path: '/calendar', label: 'Calendar', icon: 'calendar', live: true, phase: 6 }
    ]
  },
  {
    id: 'productivity',
    label: 'PRODUCTIVITY',
    items: [
      { id: 'routine', path: '/routine', label: 'Daily Routine', icon: 'clock', live: true, phase: 2 },
      { id: 'tasks', path: '/tasks', label: 'Task Manager', icon: 'checkSquare', live: true, phase: 2 },
      { id: 'goals-habits', path: '/goals-habits', label: 'Goals & Habits', icon: 'target', live: true, phase: 6 },
      { id: 'journal', path: '/journal', label: 'Journal', icon: 'bookOpen', live: true, phase: 6 }
    ]
  },
  {
    id: 'memories',
    label: 'MEMORIES',
    items: [
      { id: 'memories', path: '/memories', label: 'Memories & Moments', icon: 'camera', live: true, phase: 6 }
    ]
  },
  {
    id: 'learning',
    label: 'LEARNING',
    items: [
      { id: 'java-studio', path: '/java-studio', label: 'Java Learning Studio', icon: 'coffee', live: true, phase: 3 },
      { id: 'coding-practice', path: '/coding-practice', label: 'Coding Practice', icon: 'code', live: true, phase: 3 },
      { id: 'learning-roadmap', path: '/learning-roadmap', label: 'Learning Roadmap', icon: 'map', live: true, phase: 3 }
    ]
  },
  {
    id: 'wellness',
    label: 'WELLNESS',
    items: [
      { id: 'health', path: '/health', label: 'Health & Fitness', icon: 'heartPulse', live: true, phase: 4 },
      { id: 'water', path: '/water', label: 'Water Tracker', icon: 'droplet', live: true, phase: 4 },
      { id: 'sleep', path: '/sleep', label: 'Sleep Tracker', icon: 'moon', live: true, phase: 4 },
      { id: 'weight', path: '/weight', label: 'Weight Tracker', icon: 'scale', live: true, phase: 4 }
    ]
  },
  {
    id: 'finance',
    label: 'FINANCE',
    items: [
      { id: 'finance', path: '/finance', label: 'Finance Manager', icon: 'wallet', live: true, phase: 5 },
      { id: 'savings', path: '/savings', label: 'Savings Tracker', icon: 'piggyBank', live: true, phase: 5 }
    ]
  },
  {
    id: 'gamification',
    label: 'GAMIFICATION',
    items: [
      { id: 'motivation', path: '/motivation', label: 'Motivation Center', icon: 'sparkles', live: true, phase: 7 },
      { id: 'streaks', path: '/streaks', label: 'Streaks & Rewards', icon: 'flame', live: true, phase: 7 },
      { id: 'rewards', path: '/rewards', label: 'Stars & XP', icon: 'star', live: true, phase: 7 },
      { id: 'achievements', path: '/achievements', label: 'Achievements', icon: 'trophy', live: true, phase: 7 },
      { id: 'growth-tree', path: '/growth-tree', label: 'Growth Tree', icon: 'treePine', live: true, phase: 9 }
    ]
  },
  {
    id: 'insights',
    label: 'INSIGHTS',
    items: [
      { id: 'analytics', path: '/analytics', label: 'Analytics & Reports', icon: 'barChart', live: true, phase: 8 }
    ]
  },
  {
    id: 'system',
    label: 'SYSTEM',
    items: [
      { id: 'settings', path: '/settings', label: 'Settings', icon: 'settings', live: true, phase: 1 },
      { id: 'profile', path: '/profile', label: 'Profile', icon: 'user', live: true, phase: 1 },
      { id: 'theme-settings', path: '/theme-settings', label: 'Theme Studio', icon: 'palette', live: true, phase: 1 },
      { id: 'backup-export', path: '/backup-export', label: 'Backup & Export', icon: 'download', live: true, phase: 1 },
      { id: 'trash', path: '/trash', label: 'Recently Deleted', icon: 'trash', live: true, phase: 1 }
    ]
  }
];

export const ALL_ROUTES = NAV_GROUPS.flatMap((group) =>
  group.items.map((item) => ({ ...item, groupId: group.id, groupLabel: group.label }))
);

export const PHASE_ROADMAP = [
  { num: 1, title: 'Foundation', desc: 'Auth, DB, SPA shell, navigation & theme persistence', status: 'complete' },
  { num: 2, title: 'Productivity', desc: 'Dashboard, My Day, Daily Routine & Task Manager', status: 'complete' },
  { num: 3, title: 'Learning', desc: 'Java Studio, 30-topic roadmap & Coding Practice', status: 'complete' },
  { num: 4, title: 'Health', desc: 'Water, Fitness, Sleep, Weight, Nutrition & Mood', status: 'complete' },
  { num: 5, title: 'Finance', desc: 'Finance Manager & flexible ₹ Savings Tracker', status: 'complete' },
  { num: 6, title: 'Personal Growth', desc: 'Calendar, Goals & Habits, Daily Journal', status: 'complete' },
  { num: 7, title: 'Gamification', desc: 'Motivation, Streaks, Stars & XP, Achievements', status: 'complete' },
  { num: 8, title: 'Analytics', desc: 'Reports & charts across every life domain', status: 'complete' },
  { num: 9, title: '3D & PWA', desc: 'Interactive 3D Growth Tree & offline shell', status: 'complete' },
  { num: 10, title: 'Testing & Launch', desc: 'Final verification, packaging & docs', status: 'complete' }
];
