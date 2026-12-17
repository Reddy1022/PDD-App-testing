// Shared CodeConnect Dark Navy & Purple Design System
export const COLORS = {
  bg: '#070B18',
  surface: '#0F172A',
  card: '#131C36',
  cardAlt: '#1A2547',
  border: '#27355E',
  primary: '#8B5CF6',
  primaryDark: '#7C3AED',
  primarySoft: 'rgba(139, 92, 246, 0.16)',
  sky: '#38BDF8',
  emerald: '#22C55E',
  emeraldSoft: 'rgba(34, 197, 94, 0.15)',
  amber: '#F59E0B',
  amberSoft: 'rgba(245, 158, 11, 0.15)',
  rose: '#EF4444',
  roseSoft: 'rgba(239, 68, 68, 0.15)',
  text: '#F8FAFC',
  textMuted: '#94A3B8',
  textDim: '#64748B',
  white: '#FFFFFF',
};

export const LANGUAGES = {
  javascript: { id: 'javascript', label: 'JavaScript', ext: '.js', executable: true, badge: '#FACC15' },
  python: { id: 'python', label: 'Python', ext: '.py', executable: true, badge: '#38BDF8' },
  java: { id: 'java', label: 'Java', ext: '.java', executable: true, badge: '#FB923C' },
  c: { id: 'c', label: 'C', ext: '.c', executable: true, badge: '#60A5FA' },
  cpp: { id: 'cpp', label: 'C++', ext: '.cpp', executable: true, badge: '#818CF8' },
  html: { id: 'html', label: 'HTML', ext: '.html', executable: false, badge: '#F87171' },
  css: { id: 'css', label: 'CSS', ext: '.css', executable: false, badge: '#A78BFA' },
};

export const LANGUAGE_LIST = Object.values(LANGUAGES);
