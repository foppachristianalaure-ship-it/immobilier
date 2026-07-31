import React, { useState, useEffect, useCallback } from 'react';
import { useTheme } from '@/context/ThemeContext';
import { creerStyles } from '@/styles/homStyles';

const API_BASE = 'http://localhost:3001/api';

interface Reclamation {
  id: number;
  bien_id: string;
  locataire_id: number;
  titre: string;
  message: string;
  statut: 'OUVERTE' | 'EN_COURS' | 'RESOLUE';
  reponse_proprietaire?: string | null;
  date_creation: string;
  date_reponse?: string | null;
  nom_bien: string;
  adresse_bien: string;
  nom_locataire: string;
  prenom_locataire: string;
  email_locataire: string;
}

const formaterDateFr = (dateString?: string | null) => {
  if (!dateString) return '...';
  return new Date(dateString).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
};

const BADGE_STATUT: Record<Reclamation['statut'], { label: string; bg: string; color: string }> = {
  OUVERTE: { label: 'Ouverte', bg: 'rgba(224,112,112,0.15)', color: '#e07070' },
  EN_COURS: { label: 'En cours', bg: 'rgba(212,160,23,0.15)', color: '#D4A017' },
  RESOLUE: { label: 'Résolue', bg: 'rgba(93,202,165,0.15)', color: '#5DCAA5' },
};

export const OngletReclamations = () => {
  const { theme } = useTheme();
  const s = creerStyles(theme);

  const [reclamations, setReclamations] = useState<Reclamation[]>([]);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState<string | null>(null);
  const [ouverte, setOuverte] = useState<number | null>(null);
  const [brouillonReponse, setBrouillonReponse] = useState('');
  const [envoiEnCours, setEnvoiEnCours] = useState(false);

  const charger = useCallback(async () => {
    setChargement(true);
    setErreur(null);
    try {
      const res = await fetch(`${API_BASE}/reclamations/recues`, { credentials: 'include' });
      if (!res.ok) throw new Error(`Erreur ${res.status}`);
      const data: Reclamation[] = await res.json();
      setReclamations(data);
    } catch (err) {
      console.error('Erreur chargement réclamations:', err);
      setErreur("Impossible de charger les réclamations.");
    } finally {
      setChargement(false);
    }
  }, []);

  useEffect(() => {
    charger();
  }, [charger]);

  const toggleOuverte = (id: number, reponseExistante?: string | null) => {
    if (ouverte === id) {
      setOuverte(null);
      return;
    }
    setOuverte(id);
    setBrouillonReponse(reponseExistante || '');
  };

  const envoyerReponse = async (id: number) => {
    if (!brouillonReponse.trim()) {
      alert('Merci de saisir un message avant de répondre.');
      return;
    }
    setEnvoiEnCours(true);
    try {
      const res = await fetch(`${API_BASE}/reclamations/${id}/repondre`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reponse: brouillonReponse, nouveauStatut: 'RESOLUE' }),
      });
      if (!res.ok) throw new Error(`Erreur ${res.status}`);
      await charger();
      setOuverte(null);
    } catch (err) {
      console.error('Erreur envoi réponse:', err);
      alert("L'envoi de la réponse a échoué. Veuillez réessayer.");
    } finally {
      setEnvoiEnCours(false);
    }
  };

  if (chargement) {
    return (
      <div style={s.panel}>
        <div style={{ padding: 40, textAlign: 'center', color: s.statSub.color as string }}>
          <i className="ti ti-loader animate-spin" style={{ fontSize: 24, display: 'block', marginBottom: 10, color: '#D4A017' }} />
          Chargement des réclamations...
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
              onClick={charger}
              style={{ background: 'rgba(212,160,23,0.12)', color: '#D4A017', border: '1px solid rgba(212,160,23,0.35)', padding: '6px 16px', borderRadius: 6, cursor: 'pointer', fontSize: 12, fontWeight: 600 }}
            >
              Réessayer
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (reclamations.length === 0) {
    return (
      <div style={s.panel}>
        <div style={{ padding: 40, textAlign: 'center', color: s.statSub.color as string }}>
          <i className="ti ti-message-circle" style={{ fontSize: 32, display: 'block', marginBottom: 12, color: 'rgba(212,160,23,0.25)' }} />
          Aucune réclamation pour le moment.
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {reclamations.map(r => {
        const estOuverte = ouverte === r.id;
        const badge = BADGE_STATUT[r.statut];

        return (
          <div key={r.id} style={{ ...s.panel, padding: 0, overflow: 'hidden', border: estOuverte ? '1px solid #D4A017' : (s.panel.border as string) }}>
            <div
              onClick={() => toggleOuverte(r.id, r.reponse_proprietaire)}
              style={{ padding: '16px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <i className={`ti ti-chevron-${estOuverte ? 'up' : 'down'}`} style={{ color: estOuverte ? '#D4A017' : 'rgba(150,150,150,0.5)', fontSize: 15 }} />
                <div>
                  <div style={{ fontSize: 13, fontWeight: 600, color: s.statVal.color as string }}>{r.titre}</div>
                  <div style={{ fontSize: 12, color: s.statSub.color as string, marginTop: 2 }}>
                    {r.prenom_locataire} {r.nom_locataire} • « {r.nom_bien} » • {formaterDateFr(r.date_creation)}
                  </div>
                </div>
              </div>
              <span style={{ background: badge.bg, color: badge.color, padding: '4px 12px', borderRadius: 6, fontSize: 11, fontWeight: 600, flexShrink: 0 }}>
                {badge.label}
              </span>
            </div>

            {estOuverte && (
              <div style={{ padding: '0 20px 20px 20px', borderTop: s.panel.border }} onClick={e => e.stopPropagation()}>
                <p style={{ fontSize: 13, color: s.statVal.color as string, lineHeight: 1.6, marginTop: 16, whiteSpace: 'pre-wrap' }}>
                  {r.message}
                </p>

                {r.reponse_proprietaire && (
                  <div style={{ background: 'rgba(93,202,165,0.08)', border: '1px solid rgba(93,202,165,0.25)', borderRadius: 8, padding: 14, marginBottom: 14 }}>
                    <div style={{ fontSize: 11, color: '#5DCAA5', fontWeight: 600, marginBottom: 6, textTransform: 'uppercase', letterSpacing: 0.5 }}>
                      Votre réponse — {formaterDateFr(r.date_reponse)}
                    </div>
                    <div style={{ fontSize: 13, color: s.statVal.color as string, whiteSpace: 'pre-wrap' }}>{r.reponse_proprietaire}</div>
                  </div>
                )}

                <label style={{ display: 'block', fontSize: 11, color: s.statLabel.color as string, marginBottom: 6, fontWeight: 600, textTransform: 'uppercase', letterSpacing: 0.5 }}>
                  {r.reponse_proprietaire ? 'Modifier votre réponse' : 'Laisser une réponse'}
                </label>
                <textarea
                  value={brouillonReponse}
                  onChange={e => setBrouillonReponse(e.target.value)}
                  rows={3}
                  placeholder="Votre réponse au locataire..."
                  style={{ ...s.input, width: '100%', resize: 'vertical', boxSizing: 'border-box', fontFamily: "'Jost', sans-serif" }}
                />
                <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 10 }}>
                  <button
                    onClick={() => envoyerReponse(r.id)}
                    disabled={envoiEnCours}
                    style={{ background: '#D4A017', color: '#080e1a', border: 'none', padding: '9px 18px', borderRadius: 7, fontWeight: 700, cursor: 'pointer', fontSize: 13, display: 'flex', alignItems: 'center', gap: 6, opacity: envoiEnCours ? 0.6 : 1 }}
                  >
                    <i className="ti ti-send" style={{ fontSize: 15 }} /> {envoiEnCours ? 'Envoi...' : 'Envoyer la réponse'}
                  </button>
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};

export default OngletReclamations;