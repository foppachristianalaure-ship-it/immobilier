import React, { useState, useEffect, useCallback } from 'react';

const API_BASE = 'http://localhost:3001/api';

interface DossierKyc {
  id: string;
  nom: string;
  prenom: string;
  email: string;
  telephone?: string;
  statutkyc: 'VALIDE' | 'EN_ATTENTE' | 'REFUSE' | 'NON_ENVOYE';
  selfie_path?: string;
  piece_id_path?: string;
}

const s = {
  panel: { background: '#fff', border: '1px solid #ececf3', borderRadius: 12, padding: 20, boxShadow: '0 1px 3px rgba(20,20,40,0.04)' },
  input: { background: '#fff', border: '1px solid #ececf3', color: '#1a1f2b', padding: '9px 12px', borderRadius: 7, fontSize: 12.5, outline: 'none' },
  statCard: { background: '#fff', border: '1px solid #ececf3', borderRadius: 12, padding: '14px 16px', boxShadow: '0 1px 3px rgba(20,20,40,0.04)' },
  statLabel: { fontSize: 10.5, textTransform: 'uppercase' as const, letterSpacing: 0.5, color: '#9ca3af', marginBottom: 6, fontWeight: 500 },
  statVal: { fontFamily: "'Cormorant Garamond', serif", fontSize: 22, fontWeight: 700, color: '#1a1f2b' },
};

const BADGE: Record<string, { label: string; bg: string; color: string }> = {
  VALIDE: { label: 'Validé', bg: '#dcfce7', color: '#16a34a' },
  EN_ATTENTE: { label: 'En attente', bg: '#fef3c7', color: '#d97706' },
  REFUSE: { label: 'Refusé', bg: '#fee2e2', color: '#dc2626' },
  NON_ENVOYE: { label: 'Non envoyé', bg: '#f3f4f6', color: '#6b7280' },
};

// Valeur par défaut si le statut renvoyé par le serveur ne correspond à
// aucune des clés ci-dessus (évite un crash pendant qu'on aligne les
// valeurs exactes utilisées par /api/admin/update-kyc).
const BADGE_INCONNU = { label: 'Statut inconnu', bg: '#f3f4f6', color: '#6b7280' };

const getBadge = (statut: string) => BADGE[(statut || '').toUpperCase().trim()] || BADGE_INCONNU;

export default function SectionKycGestionnaire() {
  const [dossiers, setDossiers] = useState<DossierKyc[]>([]);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState<string | null>(null);
  const [filtreStatut, setFiltreStatut] = useState<'TOUS' | DossierKyc['statutkyc']>('TOUS');
  const [recherche, setRecherche] = useState('');

  const charger = useCallback(async () => {
    setChargement(true);
    setErreur(null);
    try {
      const res = await fetch(`${API_BASE}/gestionnaire/kyc`, { credentials: 'include' });
      if (!res.ok) throw new Error(`Erreur ${res.status}`);
      setDossiers(await res.json());
    } catch (err) {
      console.error('Erreur chargement dossiers KYC:', err);
      setErreur("Impossible de charger les dossiers KYC.");
    } finally {
      setChargement(false);
    }
  }, []);

  useEffect(() => { charger(); }, [charger]);

  const normaliser = (v: string) => (v || '').toUpperCase().trim();
  const compte = (statut: DossierKyc['statutkyc']) => dossiers.filter(d => normaliser(d.statutkyc) === statut).length;
  const nbInconnus = dossiers.filter(d => !BADGE[normaliser(d.statutkyc)]).length;

  const filtres = dossiers.filter(d => {
    const matchStatut = filtreStatut === 'TOUS' || normaliser(d.statutkyc) === filtreStatut;
    const terme = recherche.trim().toLowerCase();
    const matchRecherche = !terme || `${d.prenom} ${d.nom} ${d.email}`.toLowerCase().includes(terme);
    return matchStatut && matchRecherche;
  });

  if (chargement) return <div style={s.panel}><div style={{ padding: 40, textAlign: 'center', color: '#9ca3af' }}>Chargement des dossiers KYC...</div></div>;
  if (erreur) return <div style={s.panel}><div style={{ padding: 30, textAlign: 'center', color: '#dc2626' }}>{erreur}</div></div>;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0,1fr))', gap: 14 }}>
        <div style={{ ...s.statCard, borderTop: '3px solid #16a34a' }}>
          <div style={s.statLabel}>Validés</div>
          <div style={s.statVal}>{compte('VALIDE')}</div>
        </div>
        <div style={{ ...s.statCard, borderTop: '3px solid #d97706' }}>
          <div style={s.statLabel}>En attente</div>
          <div style={s.statVal}>{compte('EN_ATTENTE')}</div>
        </div>
        <div style={{ ...s.statCard, borderTop: '3px solid #dc2626' }}>
          <div style={s.statLabel}>Refusés</div>
          <div style={s.statVal}>{compte('REFUSE')}</div>
        </div>
        <div style={{ ...s.statCard, borderTop: '3px solid #6b7280' }}>
          <div style={s.statLabel}>Non envoyé</div>
          <div style={s.statVal}>{compte('NON_ENVOYE')}</div>
        </div>
      </div>

      {nbInconnus > 0 && (
        <div style={{ background: '#fef3c7', border: '1px solid #fde68a', borderRadius: 10, padding: '10px 14px', fontSize: 12, color: '#92400e' }}>
          {nbInconnus} dossier(s) ont une valeur de statut non reconnue : {
            Array.from(new Set(dossiers.filter(d => !BADGE[normaliser(d.statutkyc)]).map(d => `"${d.statutkyc}"`))).join(', ')
          }. Dis-moi ces valeurs exactes pour que j'ajuste le mapping.
        </div>
      )}

      <div style={{ display: 'flex', gap: 10 }}>
        <input
          value={recherche}
          onChange={e => setRecherche(e.target.value)}
          placeholder="Rechercher un locataire..."
          style={{ ...s.input, flex: 1 }}
        />
        <div style={{ display: 'flex', gap: 8 }}>
          {(['TOUS', 'VALIDE', 'EN_ATTENTE', 'REFUSE', 'NON_ENVOYE'] as const).map(f => (
            <button
              key={f}
              onClick={() => setFiltreStatut(f)}
              style={{
                padding: '9px 14px', borderRadius: 20, fontSize: 12, fontWeight: 500, cursor: 'pointer', whiteSpace: 'nowrap',
                border: filtreStatut === f ? '1px solid #D4A017' : '1px solid #ececf3',
                background: filtreStatut === f ? 'rgba(212,160,23,0.08)' : '#fff',
                color: filtreStatut === f ? '#D4A017' : '#6b7280',
              }}
            >
              {f === 'TOUS' ? 'Tous' : getBadge(f).label}
            </button>
          ))}
        </div>
      </div>

      {filtres.length === 0 ? (
        <div style={s.panel}><div style={{ padding: 30, textAlign: 'center', color: '#9ca3af' }}>Aucun dossier trouvé.</div></div>
      ) : (
        <div style={s.panel}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ color: '#9ca3af', fontSize: 11, textAlign: 'left' }}>
                <th style={{ padding: '0 10px 12px 0' }}>Locataire</th>
                <th style={{ padding: '0 10px 12px' }}>Email</th>
                <th style={{ padding: '0 10px 12px' }}>Statut</th>
              </tr>
            </thead>
            <tbody>
              {filtres.map(d => {
                const badge = getBadge(d.statutkyc);
                return (
                  <tr key={d.id} style={{ borderTop: '1px solid #f0f1f5' }}>
                    <td style={{ padding: '12px 10px 12px 0', color: '#1a1f2b', fontWeight: 500 }}>{d.prenom} {d.nom}</td>
                    <td style={{ padding: '12px 10px', color: '#6b7280' }}>{d.email}</td>
                    <td style={{ padding: '12px 10px' }}>
                      <span style={{ background: badge.bg, color: badge.color, padding: '3px 10px', borderRadius: 20, fontSize: 11, fontWeight: 600 }}>
                        {badge.label}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}