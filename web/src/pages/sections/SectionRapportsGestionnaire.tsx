import React, { useState, useEffect, useCallback } from 'react';

const API_BASE = 'http://localhost:3001/api';

const s = {
  panel: { background: '#fff', border: '1px solid #ececf3', borderRadius: 12, padding: 22, boxShadow: '0 1px 3px rgba(20,20,40,0.04)' },
  sectionTitle: { fontSize: 15, fontWeight: 600, color: '#1a1f2b', marginBottom: 4, fontFamily: "'Cormorant Garamond', serif" },
  sectionSub: { fontSize: 12.5, color: '#9ca3af', marginBottom: 18 },
};

// ────────────────────────────────────────────────
// Donut chart SVG simple (2 segments : couleur principale + gris clair)
// ────────────────────────────────────────────────
const DonutChart = ({ pourcentage, couleur, label }: { pourcentage: number; couleur: string; label: string }) => {
  const rayon = 70;
  const circonference = 2 * Math.PI * rayon;
  const segmentPlein = (pourcentage / 100) * circonference;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      <svg width="180" height="180" viewBox="0 0 180 180">
        <circle cx="90" cy="90" r={rayon} fill="none" stroke="#f0f1f5" strokeWidth="22" />
        <circle
          cx="90" cy="90" r={rayon} fill="none"
          stroke={couleur} strokeWidth="22"
          strokeDasharray={`${segmentPlein} ${circonference - segmentPlein}`}
          strokeLinecap="round"
          transform="rotate(-90 90 90)"
        />
        <text x="90" y="84" textAnchor="middle" fontSize="30" fontWeight="700" fill="#1a1f2b" fontFamily="'Cormorant Garamond', serif">
          {Math.round(pourcentage)}%
        </text>
        <text x="90" y="106" textAnchor="middle" fontSize="11" fill="#9ca3af">
          {label}
        </text>
      </svg>
    </div>
  );
};

// ────────────────────────────────────────────────
// Bar chart SVG simple avec repère orthonormé (axes X/Y, graduations)
// ────────────────────────────────────────────────
const BarChart = ({ data }: { data: { label: string; valeur: number; couleur: string }[] }) => {
  const largeur = 320, hauteur = 220;
  const marge = { haut: 16, bas: 34, gauche: 34, droite: 10 };
  const maxValeur = Math.max(1, ...data.map(d => d.valeur));
  const zoneH = hauteur - marge.haut - marge.bas;
  const zoneW = largeur - marge.gauche - marge.droite;
  const largeurBarre = zoneW / data.length * 0.5;
  const graduations = 4;

  return (
    <svg width={largeur} height={hauteur} viewBox={`0 0 ${largeur} ${hauteur}`}>
      {/* Graduations horizontales + axe Y */}
      {Array.from({ length: graduations + 1 }).map((_, i) => {
        const valeur = Math.round((maxValeur / graduations) * i);
        const y = marge.haut + zoneH - (zoneH / graduations) * i;
        return (
          <g key={i}>
            <line x1={marge.gauche} y1={y} x2={largeur - marge.droite} y2={y} stroke="#f0f1f5" strokeWidth="1" />
            <text x={marge.gauche - 8} y={y + 4} textAnchor="end" fontSize="9.5" fill="#9ca3af">{valeur}</text>
          </g>
        );
      })}

      {/* Axe X */}
      <line x1={marge.gauche} y1={marge.haut + zoneH} x2={largeur - marge.droite} y2={marge.haut + zoneH} stroke="#d1d5db" strokeWidth="1.5" />
      {/* Axe Y */}
      <line x1={marge.gauche} y1={marge.haut} x2={marge.gauche} y2={marge.haut + zoneH} stroke="#d1d5db" strokeWidth="1.5" />

      {/* Barres */}
      {data.map((d, i) => {
        const hauteurBarre = (d.valeur / maxValeur) * zoneH;
        const centreX = marge.gauche + (zoneW / data.length) * (i + 0.5);
        const x = centreX - largeurBarre / 2;
        const y = marge.haut + zoneH - hauteurBarre;
        return (
          <g key={d.label}>
            <rect x={x} y={y} width={largeurBarre} height={hauteurBarre} rx="4" fill={d.couleur} />
            <text x={centreX} y={y - 6} textAnchor="middle" fontSize="11" fontWeight="700" fill="#1a1f2b">{d.valeur}</text>
            <text x={centreX} y={marge.haut + zoneH + 16} textAnchor="middle" fontSize="10" fill="#6b7280">{d.label}</text>
          </g>
        );
      })}
    </svg>
  );
};

const ChartCard = ({ titre, sousTitre, children }: { titre: string; sousTitre: string; children: React.ReactNode }) => (
  <div style={s.panel}>
    <div style={s.sectionTitle}>{titre}</div>
    <div style={s.sectionSub}>{sousTitre}</div>
    <div style={{ display: 'flex', justifyContent: 'center' }}>{children}</div>
  </div>
);

const Legende = ({ items }: { items: { label: string; couleur: string; valeur: number }[] }) => (
  <div style={{ display: 'flex', gap: 18, justifyContent: 'center', marginTop: 12, flexWrap: 'wrap' }}>
    {items.map(it => (
      <div key={it.label} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: '#6b7280' }}>
        <span style={{ width: 10, height: 10, borderRadius: 3, background: it.couleur, display: 'inline-block' }} />
        {it.label} <strong style={{ color: '#1a1f2b' }}>({it.valeur})</strong>
      </div>
    ))}
  </div>
);

export default function SectionRapportsGestionnaire() {
  const [utilisateurs, setUtilisateurs] = useState<{ total: number; actifs: number; inactifs: number } | null>(null);
  const [paiements, setPaiements] = useState<{ total: number; aJour: number; enRetard: number } | null>(null);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState<string | null>(null);

  const charger = useCallback(async () => {
    setChargement(true);
    setErreur(null);
    try {
      const [resU, resP] = await Promise.all([
        fetch(`${API_BASE}/gestionnaire/rapports/utilisateurs-actifs`, { credentials: 'include' }),
        fetch(`${API_BASE}/gestionnaire/rapports/paiements`, { credentials: 'include' }),
      ]);
      if (!resU.ok || !resP.ok) throw new Error('Erreur chargement rapports');
      setUtilisateurs(await resU.json());
      setPaiements(await resP.json());
    } catch (err) {
      console.error('Erreur chargement rapports:', err);
      setErreur("Impossible de charger les rapports.");
    } finally {
      setChargement(false);
    }
  }, []);

  useEffect(() => { charger(); }, [charger]);

  if (chargement) return <div style={s.panel}><div style={{ padding: 40, textAlign: 'center', color: '#9ca3af' }}>Chargement des rapports...</div></div>;
  if (erreur) return <div style={s.panel}><div style={{ padding: 30, textAlign: 'center', color: '#dc2626' }}>{erreur}</div></div>;
  if (!utilisateurs || !paiements) return null;

  const pctActifs = utilisateurs.total > 0 ? (utilisateurs.actifs / utilisateurs.total) * 100 : 0;
  const pctAJour = paiements.total > 0 ? (paiements.aJour / paiements.total) * 100 : 0;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* ─── Locataires actifs ─── */}
      <div>
        <h3 style={{ margin: '0 0 14px 0', color: '#1a1f2b', fontFamily: "'Cormorant Garamond', serif", fontWeight: 600, fontSize: 17 }}>
          Locataires actifs (ayant un contrat)
        </h3>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
          <ChartCard titre="Répartition" sousTitre="Part des locataires ayant au moins un contrat validé">
            <div>
              <DonutChart pourcentage={pctActifs} couleur="#3B5BDB" label="actifs" />
              <Legende items={[
                { label: 'Actifs', couleur: '#3B5BDB', valeur: utilisateurs.actifs },
                { label: 'Sans contrat', couleur: '#f0f1f5', valeur: utilisateurs.inactifs },
              ]} />
            </div>
          </ChartCard>
          <ChartCard titre="Comparaison" sousTitre="Nombre de locataires par catégorie">
            <BarChart data={[
              { label: 'Actifs', valeur: utilisateurs.actifs, couleur: '#3B5BDB' },
              { label: 'Sans contrat', valeur: utilisateurs.inactifs, couleur: '#d1d5db' },
            ]} />
          </ChartCard>
        </div>
      </div>

      {/* ─── État des paiements ─── */}
      <div>
        <h3 style={{ margin: '0 0 14px 0', color: '#1a1f2b', fontFamily: "'Cormorant Garamond', serif", fontWeight: 600, fontSize: 17 }}>
          État des paiements (contrats actifs)
        </h3>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
          <ChartCard titre="Répartition" sousTitre="Part des locataires à jour de paiement">
            <div>
              <DonutChart pourcentage={pctAJour} couleur="#16a34a" label="à jour" />
              <Legende items={[
                { label: 'À jour', couleur: '#16a34a', valeur: paiements.aJour },
                { label: 'En retard', couleur: '#dc2626', valeur: paiements.enRetard },
              ]} />
            </div>
          </ChartCard>
          <ChartCard titre="Comparaison" sousTitre="Nombre de locataires par catégorie">
            <BarChart data={[
              { label: 'À jour', valeur: paiements.aJour, couleur: '#16a34a' },
              { label: 'En retard', valeur: paiements.enRetard, couleur: '#dc2626' },
            ]} />
          </ChartCard>
        </div>
      </div>
    </div>
  );
}