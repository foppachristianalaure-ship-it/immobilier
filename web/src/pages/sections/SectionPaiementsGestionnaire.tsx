import React, { useState, useEffect, useCallback } from 'react';

const API_BASE = 'http://localhost:3001/api';

interface PaiementGlobal {
  id_paiement: number;
  montant: number;
  date_paiement: string;
  modePaiement: string;
  referenceTransaction: string;
  id_contrat: string;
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

const formaterDateFr = (d?: string) => d ? new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }) : '...';

export default function SectionPaiementsGestionnaire() {
  const [paiements, setPaiements] = useState<PaiementGlobal[]>([]);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState<string | null>(null);
  const [recherche, setRecherche] = useState('');

  const charger = useCallback(async () => {
    setChargement(true);
    setErreur(null);
    try {
      const res = await fetch(`${API_BASE}/gestionnaire/paiements`, { credentials: 'include' });
      if (!res.ok) throw new Error(`Erreur ${res.status}`);
      setPaiements(await res.json());
    } catch (err) {
      console.error('Erreur chargement paiements:', err);
      setErreur("Impossible de charger les paiements.");
    } finally {
      setChargement(false);
    }
  }, []);

  useEffect(() => { charger(); }, [charger]);

  const filtres = paiements.filter(p => {
    const terme = recherche.trim().toLowerCase();
    if (!terme) return true;
    return (
      p.nom_bien?.toLowerCase().includes(terme) ||
      `${p.prenom_locataire} ${p.nom_locataire}`.toLowerCase().includes(terme) ||
      `${p.prenom_proprietaire} ${p.nom_proprietaire}`.toLowerCase().includes(terme)
    );
  });

  const total = paiements.reduce((acc, p) => acc + Number(p.montant), 0);
  const moisEnCours = new Date().getMonth();
  const totalCeMois = paiements
    .filter(p => new Date(p.date_paiement).getMonth() === moisEnCours)
    .reduce((acc, p) => acc + Number(p.montant), 0);

  if (chargement) return <div style={s.panel}><div style={{ padding: 40, textAlign: 'center', color: '#9ca3af' }}>Chargement des paiements...</div></div>;
  if (erreur) return <div style={s.panel}><div style={{ padding: 30, textAlign: 'center', color: '#dc2626' }}>{erreur}</div></div>;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0,1fr))', gap: 14 }}>
        <div style={{ ...s.statCard, borderTop: '3px solid #16a34a' }}>
          <div style={s.statLabel}>Total encaissé</div>
          <div style={s.statVal}>{total.toLocaleString()} FCFA</div>
        </div>
        <div style={{ ...s.statCard, borderTop: '3px solid #3B5BDB' }}>
          <div style={s.statLabel}>Encaissé ce mois-ci</div>
          <div style={s.statVal}>{totalCeMois.toLocaleString()} FCFA</div>
        </div>
        <div style={{ ...s.statCard, borderTop: '3px solid #7C3AED' }}>
          <div style={s.statLabel}>Nombre de paiements</div>
          <div style={s.statVal}>{paiements.length}</div>
        </div>
      </div>

      <input
        value={recherche}
        onChange={e => setRecherche(e.target.value)}
        placeholder="Rechercher un bien, un locataire ou un propriétaire..."
        style={s.input}
      />

      {filtres.length === 0 ? (
        <div style={s.panel}><div style={{ padding: 30, textAlign: 'center', color: '#9ca3af' }}>Aucun paiement trouvé.</div></div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {filtres.map(p => (
            <div key={p.id_paiement} style={{ ...s.panel, display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 20px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                <div style={{ width: 38, height: 38, borderRadius: 10, background: '#dcfce7', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <i className="ti ti-receipt" style={{ color: '#16a34a', fontSize: 18 }} />
                </div>
                <div>
                  <div style={{ fontSize: 13.5, fontWeight: 600, color: '#1a1f2b' }}>{p.prenom_locataire} {p.nom_locataire}</div>
                  <div style={{ fontSize: 12, color: '#6b7280', marginTop: 2 }}>
                    « {p.nom_bien} » · propriétaire {p.prenom_proprietaire} {p.nom_proprietaire}
                  </div>
                  <div style={{ fontSize: 11.5, color: '#9ca3af', marginTop: 2 }}>Payé le {formaterDateFr(p.date_paiement)}</div>
                </div>
              </div>
              <div style={{ textAlign: 'right', flexShrink: 0 }}>
                <div style={{ fontSize: 15, fontWeight: 700, color: '#1a1f2b' }}>{Number(p.montant).toLocaleString()} FCFA</div>
                <div style={{ fontSize: 11, color: '#9ca3af' }}>{p.modePaiement}</div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
