import type React from 'react';

export type ThemeName = 'sombre' | 'clair';

const palettes: Record<ThemeName, Record<string, string>> = {
  sombre: {
    bgShell: '#0b1220',
    bgSidebar: '#080e1a',
    bgSurface: 'rgba(255,255,255,0.04)',
    bgSurfaceStrong: 'rgba(255,255,255,0.06)',
    bgSurfaceSolid: '#111',
    border: 'rgba(255,255,255,0.08)',
    borderSubtle: 'rgba(255,255,255,0.06)',
    textPrimary: '#ffffff',
    textSecondary: 'rgba(255,255,255,0.6)',
    textMuted: 'rgba(255,255,255,0.35)',
    textFaint: 'rgba(255,255,255,0.22)',
    inputBorder: '#333',
  },
  // Palette claire : ivoire chaud + gris anthracite, pensée pour rester
  // cohérente avec le gold/vert/rouge déjà utilisés partout ailleurs.
  clair: {
    bgShell: '#f9f7f7',
    bgSidebar: '#cac1c1',
    bgSurface: 'rgba(2, 5, 10, 0.03)',
    bgSurfaceStrong: 'rgba(11,18,32,0.05)',
    bgSurfaceSolid: '#0a0a01',
    border: 'rgba(11,18,32,0.1)',
    borderSubtle: 'rgba(11,18,32,0.07)',
    textPrimary: '#1a1a1a',
    textSecondary: 'rgba(20,20,25,0.65)',
    textMuted: 'rgba(20,20,25,0.4)',
    textFaint: 'rgba(1, 1, 12, 0.3)',
    inputBorder: '#0d0d0c',
  },
};

// Couleurs d'accent : identiques dans les deux thèmes, c'est ce qui garde
// l'identité visuelle Hom cohérente qu'on soit en clair ou en sombre.
const ACCENT_GOLD = '#D4A017';
const ACCENT_GREEN = '#5DCAA5';
const ACCENT_RED = '#e07070';
const ACCENT_RED_SOFT = '#F09595';

export const creerStyles = (theme: ThemeName): Record<string, React.CSSProperties> => {
  const p = palettes[theme];

  return {
    shell: { display: 'flex', minHeight: '100vh', background: p.bgShell, fontFamily: "'Jost', sans-serif", width: '100%', color: p.textPrimary },
    sidebar: { width: 210, flexShrink: 0, background: p.bgSidebar, borderRight: `1px solid ${p.border}`, display: 'flex', flexDirection: 'column', padding: '28px 0 20px', height: '100vh', position: 'sticky', top: 0 },
    logo: { fontFamily: "'Cormorant Garamond', serif", fontSize: 20, fontWeight: 600, color: p.textPrimary, letterSpacing: 3, textTransform: 'uppercase', padding: '0 22px 24px', borderBottom: `1px solid ${p.borderSubtle}`, marginBottom: 12 },
    sSection: { fontSize: 9, letterSpacing: 2, textTransform: 'uppercase', color: p.textFaint, padding: '10px 22px 6px' },
    navItem: { display: 'flex', alignItems: 'center', gap: 10, padding: '9px 22px', cursor: 'pointer', color: p.textMuted, fontSize: 12.5, borderLeft: '2px solid transparent', transition: 'all 0.2s' },
    navItemActive: { color: ACCENT_GOLD, background: 'rgba(212,160,23,0.07)', borderLeft: `2px solid ${ACCENT_GOLD}` },
    sBottom: { marginTop: 'auto', padding: '16px 22px 0', borderTop: `1px solid ${p.borderSubtle}` },
    sUser: { display: 'flex', alignItems: 'center', gap: 10 },
    sAvatar: { width: 32, height: 32, borderRadius: '50%', background: 'rgba(212,160,23,0.2)', border: '1px solid rgba(212,160,23,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: ACCENT_GOLD, fontSize: 12, fontWeight: 600 },
    main: { flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 },
    topbar: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '18px 26px', borderBottom: `1px solid ${p.borderSubtle}`, background: p.bgShell, position: 'sticky', top: 0, zIndex: 10 },
    pageTitle: { fontFamily: "'Cormorant Garamond', serif", fontSize: 21, fontWeight: 600, color: p.textPrimary, margin: 0 },
    notifBtn: { display: 'flex', alignItems: 'center', gap: 8, background: 'rgba(212,160,23,0.08)', border: '1px solid rgba(212,160,23,0.25)', color: ACCENT_GOLD, padding: '8px 16px', borderRadius: 8, cursor: 'pointer', fontSize: 12.5, fontFamily: "'Jost', sans-serif", position: 'relative' },
    notifDot: { position: 'absolute', top: 6, right: 10, width: 6, height: 6, borderRadius: '50%', background: ACCENT_RED },
    content: { flex: 1, padding: '22px 26px', overflowY: 'auto' },
    emptyBanner: { border: '1px dashed rgba(212,160,23,0.3)', borderRadius: 12, padding: '24px 22px', marginBottom: 22, display: 'flex', alignItems: 'center', gap: 18, background: 'rgba(212,160,23,0.04)' },
    emptyBannerIcon: { width: 44, height: 44, borderRadius: 10, background: 'rgba(212,160,23,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center' },
    statsRow: { display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0,1fr))', gap: 14, marginBottom: 14 },
    statCard: { background: p.bgSurface, border: `1px solid ${p.border}`, borderRadius: 12, padding: '16px 18px' },
    statLabel: { fontSize: 10, letterSpacing: 1.5, textTransform: 'uppercase', color: p.textMuted, marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 },
    statVal: { fontFamily: "'Cormorant Garamond', serif", fontSize: 22, fontWeight: 600, color: p.textPrimary },
    statSub: { fontSize: 11, color: p.textMuted, marginTop: 4 },
    panel: { background: p.bgSurface, border: `1px solid ${p.border}`, borderRadius: 12, padding: 18 },
    panelTitle: { fontSize: 11, letterSpacing: 1.5, textTransform: 'uppercase', color: p.textSecondary, fontWeight: 500, marginBottom: 14 },
    catalogueCard: { background: p.bgSurface, border: `1px solid ${p.borderSubtle}`, padding: 16, borderRadius: 12, display: 'flex', flexDirection: 'column', gap: 8 },
    typeTag: { fontSize: 9, textTransform: 'uppercase', letterSpacing: 1, color: ACCENT_GOLD, background: 'rgba(212,160,23,0.1)', padding: '2px 8px', borderRadius: 4, fontWeight: 500 },
    dispoBadge: { fontSize: 9, padding: '2px 8px', borderRadius: 50, fontWeight: 500 },
    bienTitle: { fontSize: 14, fontWeight: 500, color: p.textPrimary, marginTop: 4 },
    bienAddress: { fontSize: 11, color: p.textMuted, display: 'flex', alignItems: 'center', gap: 4 },
    bienDesc: { fontSize: 12, color: p.textSecondary, lineHeight: 1.5, minHeight: 36, margin: '4px 0' },
    bienPrice: { fontSize: 15, fontWeight: 600, color: p.textPrimary, fontFamily: "'Cormorant Garamond', serif" },
    btnOutlineSmall: { background: 'transparent', border: `1px solid ${ACCENT_GOLD}`, color: ACCENT_GOLD, padding: '6px 12px', borderRadius: 6, fontSize: 11, cursor: 'pointer', fontFamily: "'Jost', sans-serif", transition: 'all 0.2s' },
    btnDisabled: { background: p.bgSurface, border: `1px solid ${p.borderSubtle}`, color: p.textFaint, cursor: 'not-allowed' },

    // Tokens supplémentaires (utilisés notamment par OngletKyc côté propriétaire,
    // repris ici pour que tout partage la même palette thémée)
    input: { padding: '10px', borderRadius: '6px', border: `1px solid ${p.inputBorder}`, background: p.bgSurfaceSolid, color: p.textPrimary },
    candCard: { padding: '15px', background: p.bgSurfaceSolid, borderRadius: '8px', border: `1px solid ${p.border}` },
    badge: { padding: '4px 8px', borderRadius: '4px', fontSize: '12px' },
    btnReject: { background: ACCENT_RED_SOFT, border: 'none', padding: '8px 12px', borderRadius: '4px', cursor: 'pointer' },
    btnApprove: { background: ACCENT_GREEN, border: 'none', padding: '8px 12px', borderRadius: '4px', cursor: 'pointer' },
    emptyState: { padding: '20px', textAlign: 'center', color: p.textMuted },
  };
};
