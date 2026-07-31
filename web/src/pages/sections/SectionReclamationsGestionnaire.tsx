import React, { useState, useEffect, useCallback } from 'react';

const API_BASE = 'http://localhost:3001/api';

interface ReclamationGlobale {
  id: number;
  titre: string;
  message: string;
  statut: 'OUVERTE' | 'EN_COURS' | 'RESOLUE';
  reponse_proprietaire?: string | null;
  date_creation: string;
  date_reponse?: string | null;
  nom_bien: string;
  nom_proprietaire: string;
  prenom_proprietaire: string;
  nom_locataire: string;
  prenom_locataire: string;
}

const s = {
  panel: { background: '#fff', border: '1px solid #ececf3', borderRadius: 12, padding: 20, boxShadow: '0 1px 3px rgba(20,20,40,0.04)' },
  input: { background: '#fff', border: '1px solid #ececf3', color: '#1a1f2b', padding: '9px 12px', borderRadius: 7, fontSize: 12.5, outline: 'none' },
  statCard: { background: '#fff', border: '1px solid #ececf3', borderRadius: 12, padding: '14px 16px', boxShadow: '0 1px 3px rgba(20,20,40,0.04)' },
  statLabel: { fontSize: 10.5, textTransform: 'uppercase' as const, letterSpacing: 0.5, color: '#9ca3af', marginBottom: 6, fontWeight: 500 },
  statVal: { fontFamily: "'Cormorant Garamond', serif", fontSize: 22, fontWeight: 700, color: '#1a1f2b' },
};

const BADGE: Record<ReclamationGlobale['statut'], { label: string; bg: string; color: string }> = {
  OUVERTE: { label: 'Ouverte', bg: '#fee2e2', color: '#dc2626' },
  EN_COURS: { label: 'En cours', bg: '#fef3c7', color: '#d97706' },
  RESOLUE: { label: 'Résolue', bg: '#dcfce7', color: '#16a34a' },
};

const formaterDateFr = (d?: string | null) => d ? new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }) : '...';

export default function SectionReclamationsGestionnaire() {
  const [reclamations, setReclamations] = useState<ReclamationGlobale[]>([]);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState<string | null>(null);
  const [filtreStatut, setFiltreStatut] = useState<'TOUS' | ReclamationGlobale['statut']>('TOUS');
  const [ouverte, setOuverte] = useState<number | null>(null);

  const charger = useCallback(async () => {
    setChargement(true);
    setErreur(null);
    try {
      const res = await fetch(`${API_BASE}/gestionnaire/reclamations`, { credentials: 'include' });
      if (!res.ok) throw new Error(`Erreur ${res.status}`);
      setReclamations(await res.json());
    } catch (err) {
      console.error('Erreur chargement réclamations:', err);
      setErreur("Impossible de charger les réclamations.");
    } finally {
      setChargement(false);
    }
  }, []);

  useEffect(() => { charger(); }, [charger]);

  const compte = (statut: ReclamationGlobale['statut']) => reclamations.filter(r => r.statut === statut).length;
  const filtrees = filtreStatut === 'TOUS' ? reclamations : reclamations.filter(r => r.statut === filtreStatut);

  if (chargement) return <div style={s.panel}><div style={{ padding: 40, textAlign: 'center', color: '#9ca3af' }}>Chargement des réclamations...</div></div>;
  if (erreur) return <div style={s.panel}><div style={{ padding: 30, textAlign: 'center', color: '#dc2626' }}>{erreur}</div></div>;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0,1fr))', gap: 14 }}>
        <div style={{ ...s.statCard, borderTop: '3px solid #dc2626' }}>
          <div style={s.statLabel}>Ouvertes</div>
          <div style={s.statVal}>{compte('OUVERTE')}</div>
        </div>
        <div style={{ ...s.statCard, borderTop: '3px solid #d97706' }}>
          <div style={s.statLabel}>En cours</div>
          <div style={s.statVal}>{compte('EN_COURS')}</div>
        </div>
        <div style={{ ...s.statCard, borderTop: '3px solid #16a34a' }}>
          <div style={s.statLabel}>Résolues</div>
          <div style={s.statVal}>{compte('RESOLUE')}</div>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 8 }}>
        {(['TOUS', 'OUVERTE', 'EN_COURS', 'RESOLUE'] as const).map(f => (
          <button
            key={f}
            onClick={() => setFiltreStatut(f)}
            style={{
              padding: '7px 14px', borderRadius: 20, fontSize: 12, fontWeight: 500, cursor: 'pointer',
              border: filtreStatut === f ? '1px solid #D4A017' : '1px solid #ececf3',
              background: filtreStatut === f ? 'rgba(212,160,23,0.08)' : '#fff',
              color: filtreStatut === f ? '#D4A017' : '#6b7280',
            }}
          >
            {f === 'TOUS' ? 'Toutes' : BADGE[f].label}
          </button>
        ))}
      </div>

      {filtrees.length === 0 ? (
        <div style={s.panel}><div style={{ padding: 30, textAlign: 'center', color: '#9ca3af' }}>Aucune réclamation trouvée.</div></div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {filtrees.map(r => {
            const estOuverte = ouverte === r.id;
            const badge = BADGE[r.statut];
            return (
              <div key={r.id} style={{ ...s.panel, padding: 0, overflow: 'hidden' }}>
                <div
                  onClick={() => setOuverte(estOuverte ? null : r.id)}
                  style={{ padding: '15px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' }}
                >
                  <div>
                    <div style={{ fontSize: 13.5, fontWeight: 600, color: '#1a1f2b' }}>{r.titre}</div>
                    <div style={{ fontSize: 12, color: '#6b7280', marginTop: 3 }}>
                      {r.prenom_locataire} {r.nom_locataire} · « {r.nom_bien} » · propriétaire {r.prenom_proprietaire} {r.nom_proprietaire}
                    </div>
                    <div style={{ fontSize: 11.5, color: '#9ca3af', marginTop: 2 }}>{formaterDateFr(r.date_creation)}</div>
                  </div>
                  <span style={{ background: badge.bg, color: badge.color, padding: '4px 12px', borderRadius: 20, fontSize: 11, fontWeight: 600, flexShrink: 0 }}>
                    {badge.label}
                  </span>
                </div>

                {estOuverte && (
                  <div style={{ padding: '0 20px 18px 20px', borderTop: '1px solid #f0f1f5' }}>
                    <p style={{ fontSize: 13, color: '#1a1f2b', lineHeight: 1.6, marginTop: 14, whiteSpace: 'pre-wrap' }}>{r.message}</p>
                    {r.reponse_proprietaire ? (
                      <div style={{ background: '#f0fdf9', border: '1px solid #bbf7d0', borderRadius: 8, padding: 12 }}>
                        <div style={{ fontSize: 10.5, color: '#16a34a', fontWeight: 600, marginBottom: 5, textTransform: 'uppercase' }}>
                          Réponse du propriétaire — {formaterDateFr(r.date_reponse)}
                        </div>
                        <div style={{ fontSize: 13, color: '#1a1f2b', whiteSpace: 'pre-wrap' }}>{r.reponse_proprietaire}</div>
                      </div>
                    ) : (
                      <div style={{ fontSize: 12, color: '#9ca3af', fontStyle: 'italic' }}>Pas encore de réponse du propriétaire.</div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}