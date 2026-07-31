import React, { useState, useEffect, useCallback } from 'react';
import { useTheme } from '@/context/ThemeContext';
import { creerStyles } from '@/styles/homStyles';

const API_BASE = 'http://localhost:3001/api';

interface PaiementRecu {
  id_paiement: number;
  montant: number;
  date_paiement: string;
  modePaiement: string;
  referenceTransaction: string;
  id_contrat: string;
  id_bien: string;
  nom_bien: string;
  adresse_bien: string;
  id_locataire: number;
  nom_locataire: string;
  prenom_locataire: string;
  email_locataire: string;
}

const formaterDateFr = (dateString?: string) => {
  if (!dateString) return '...';
  return new Date(dateString).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
};

export const OngletPaiements = () => {
  const { theme } = useTheme();
  const s = creerStyles(theme);

  const [paiements, setPaiements] = useState<PaiementRecu[]>([]);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState<string | null>(null);
  const [recherche, setRecherche] = useState('');

  const chargerPaiements = useCallback(async () => {
    setChargement(true);
    setErreur(null);
    try {
      const res = await fetch(`${API_BASE}/paiement/mes-paiements-recus`, { credentials: 'include' });
      if (!res.ok) throw new Error(`Erreur ${res.status}`);
      const data: PaiementRecu[] = await res.json();
      setPaiements(data);
    } catch (err) {
      console.error('Erreur chargement paiements reçus:', err);
      setErreur("Impossible de charger les paiements reçus.");
    } finally {
      setChargement(false);
    }
  }, []);

  useEffect(() => {
    chargerPaiements();
  }, [chargerPaiements]);

  const totalRecu = paiements.reduce((acc, p) => acc + Number(p.montant), 0);

  const paiementsFiltres = paiements.filter(p => {
    const terme = recherche.trim().toLowerCase();
    if (!terme) return true;
    return (
      `${p.prenom_locataire} ${p.nom_locataire}`.toLowerCase().includes(terme) ||
      p.nom_bien?.toLowerCase().includes(terme)
    );
  });

  if (chargement) {
    return (
      <div style={s.panel}>
        <div style={{ padding: 40, textAlign: 'center', color: s.statSub.color as string }}>
          <i className="ti ti-loader animate-spin" style={{ fontSize: 24, display: 'block', marginBottom: 10, color: '#D4A017' }} />
          Chargement des paiements...
        </div>
      </div>
    );
  }

  if (erreur) {
    return (
      <div style={s.panel}>
        <div style={{ padding: 30, textAlign: 'center', color: '#e07070' }}>
          <i className="ti ti-alert-triangle" style={{ fontSize: 24, display: 'block', marginBottom: 10 }} />
          {erreur}
          <div style={{ marginTop: 14 }}>
            <button
              onClick={chargerPaiements}
              style={{ background: 'rgba(212,160,23,0.12)', color: '#D4A017', border: '1px solid rgba(212,160,23,0.35)', padding: '6px 16px', borderRadius: 6, cursor: 'pointer', fontSize: 12, fontWeight: 600 }}
            >
              Réessayer
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={s.statsRow}>
        <div style={s.statCard}>
          <div style={s.statLabel}><i className="ti ti-cash" style={{ color: '#D4A017' }} /> Total encaissé</div>
          <div style={s.statVal}>{totalRecu.toLocaleString()} FCFA</div>
          <div style={s.statSub}>Sur {paiements.length} paiement{paiements.length > 1 ? 's' : ''}</div>
        </div>
        <div style={s.statCard}>
          <div style={s.statLabel}><i className="ti ti-users" style={{ color: '#D4A017' }} /> Locataires distincts</div>
          <div style={s.statVal}>{new Set(paiements.map(p => p.id_locataire)).size}</div>
          <div style={s.statSub}>Ayant réglé au moins une fois</div>
        </div>
      </div>

      <input
        value={recherche}
        onChange={e => setRecherche(e.target.value)}
        placeholder="Rechercher un locataire ou un bien..."
        style={s.input}
      />

      {paiementsFiltres.length === 0 ? (
        <div style={s.panel}>
          <div style={{ padding: 40, textAlign: 'center', color: s.statSub.color as string }}>
            <i className="ti ti-receipt-2" style={{ fontSize: 32, display: 'block', marginBottom: 12, color: 'rgba(212,160,23,0.25)' }} />
            {paiements.length === 0 ? "Aucun paiement reçu pour le moment." : "Aucun résultat pour cette recherche."}
          </div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {paiementsFiltres.map(p => (
            <div
              key={p.id_paiement}
              style={{ ...s.panel, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 20px' }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                <div style={{ width: 40, height: 40, borderRadius: 10, background: 'rgba(93,202,165,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <i className="ti ti-receipt" style={{ color: '#5DCAA5', fontSize: 19 }} />
                </div>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 600, color: s.statVal.color as string }}>
                    {p.prenom_locataire} {p.nom_locataire}
                  </div>
                  <div style={{ fontSize: 12, color: s.statSub.color as string, marginTop: 2 }}>
                    « {p.nom_bien} » • Payé le {formaterDateFr(p.date_paiement)}
                  </div>
                </div>
              </div>

              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: 15, fontWeight: 700, color: '#D4A017', fontFamily: "'Cormorant Garamond', serif" }}>
                  {Number(p.montant).toLocaleString()} FCFA
                </div>
                <div style={{ fontSize: 11, color: s.statSub.color as string }}>{p.modePaiement}</div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default OngletPaiements;