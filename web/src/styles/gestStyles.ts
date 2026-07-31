import type React from 'react';

export const gestColors = {
  bg: '#f5f6fa',
  panelBg: '#fff',
  border: '#ececf3',
  text: '#1a1f2b',
  textMuted: '#6b7280',
  textFaint: '#9ca3af',
  gold: '#D4A017',
  blue: '#3B5BDB',
  green: '#16a34a',
  amber: '#d97706',
  red: '#dc2626',
  purple: '#7C3AED',
  teal: '#0EA5A0',
};

export const gestStyles: Record<string, React.CSSProperties> = {
  panel: { background: gestColors.panelBg, border: `1px solid ${gestColors.border}`, borderRadius: 12, padding: 20, boxShadow: '0 1px 3px rgba(20,20,40,0.04)' },
  panelTitle: { color: gestColors.text, marginBottom: 16, fontSize: 15, fontWeight: 600, fontFamily: "'Cormorant Garamond', serif" },
  input: { background: '#fff', border: `1px solid ${gestColors.border}`, color: gestColors.text, padding: '9px 12px', borderRadius: 7, fontSize: 12.5, outline: 'none', fontFamily: "'Jost', sans-serif" },
  select: { background: '#fff', border: `1px solid ${gestColors.border}`, color: gestColors.text, padding: '9px 12px', borderRadius: 7, fontSize: 12.5, cursor: 'pointer', outline: 'none', fontFamily: "'Jost', sans-serif" },
  row: { background: '#fff', border: `1px solid ${gestColors.border}`, borderRadius: 12, padding: '16px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, boxShadow: '0 1px 3px rgba(20,20,40,0.04)' },
  statsRow: { display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0,1fr))', gap: 14, marginBottom: 18 },
  statCard: { background: '#fff', border: `1px solid ${gestColors.border}`, borderRadius: 12, padding: '16px 18px', boxShadow: '0 1px 3px rgba(20,20,40,0.04)' },
  statLabel: { fontSize: 11, textTransform: 'uppercase', letterSpacing: 0.5, color: gestColors.textFaint, marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6, fontWeight: 500 },
  statVal: { fontFamily: "'Cormorant Garamond', serif", fontSize: 24, fontWeight: 700, color: gestColors.text },
};

export const badgeStatut = (statut: string) => {
  const map: Record<string, { bg: string; color: string; label: string }> = {
    VALIDE: { bg: 'rgba(22,163,74,0.12)', color: gestColors.green, label: 'Validé' },
    'VALIDÉ': { bg: 'rgba(22,163,74,0.12)', color: gestColors.green, label: 'Validé' },
    EN_ATTENTE: { bg: 'rgba(217,119,6,0.12)', color: gestColors.amber, label: 'En attente' },
    OUVERTE: { bg: 'rgba(220,38,38,0.12)', color: gestColors.red, label: 'Ouverte' },
    EN_COURS: { bg: 'rgba(217,119,6,0.12)', color: gestColors.amber, label: 'En cours' },
    RESOLUE: { bg: 'rgba(22,163,74,0.12)', color: gestColors.green, label: 'Résolue' },
    REFUSE: { bg: 'rgba(220,38,38,0.12)', color: gestColors.red, label: 'Refusé' },
  };
  return map[statut] || { bg: 'rgba(107,114,128,0.12)', color: gestColors.textMuted, label: statut };
};

export const formaterDateFr = (dateString?: string | null) => {
  if (!dateString) return '...';
  return new Date(dateString).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
};