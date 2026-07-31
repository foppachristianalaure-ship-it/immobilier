import React, { useState, useEffect, useCallback } from 'react';
import { useTheme } from '@/context/ThemeContext';
import { creerStyles } from '@/styles/homStyles';

const API_BASE = 'http://localhost:3001/api';

interface ContratBail {
  id_contrat: string;
  id_bien: string;
}

interface Reclamation {
  id: number;
  bien_id: string;
  titre: string;
  message: string;
  statut: 'OUVERTE' | 'EN_COURS' | 'RESOLUE';
  reponse_proprietaire?: string | null;
  date_creation: string;
  date_reponse?: string | null;
  nom_bien: string;
  adresse_bien: string;
}

const formaterDateFr = (dateString?: string | null) => {
  if (!dateString) return '...';
  return new Date(dateString).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
};

const BADGE_STATUT: Record<Reclamation['statut'], { label: string; bg: string; color: string }> = {
  OUVERTE: { label: 'Envoyée', bg: 'rgba(224,112,112,0.15)', color: '#e07070' },
  EN_COURS: { label: 'En cours', bg: 'rgba(212,160,23,0.15)', color: '#D4A017' },
  RESOLUE: { label: 'Répondue', bg: 'rgba(93,202,165,0.15)', color: '#5DCAA5' },
};

const SectionReclamations = ({ user }: { user: any }) => {
  const { theme } = useTheme();
  const s = creerStyles(theme);

  const [biensContrat, setBiensContrat] = useState<{ id_bien: string; nom_bien?: string }[]>([]);
  const [reclamations, setReclamations] = useState<Reclamation[]>([]);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState<string | null>(null);

  const [bienChoisi, setBienChoisi] = useState('');
  const [titre, setTitre] = useState('');
  const [message, setMessage] = useState('');
  const [envoiEnCours, setEnvoiEnCours] = useState(false);
  const [ouverte, setOuverte] = useState<number | null>(null);

  const chargerTout = useCallback(async () => {
    setChargement(true);
    setErreur(null);
    try {
      const [resContrats, resReclamations] = await Promise.all([
        fetch(`${API_BASE}/mes-contrats`, { credentials: 'include' }),
        fetch(`${API_BASE}/reclamations/mes-reclamations`, { credentials: 'include' }),
      ]);
      if (!resContrats.ok) throw new Error(`Erreur ${resContrats.status}`);
      if (!resReclamations.ok) throw new Error(`Erreur ${resReclamations.status}`);

      const contrats: ContratBail[] = await resContrats.json();
      const mesBiens = Array.from(new Set(contrats.map(c => c.id_bien))).map(id_bien => ({ id_bien }));
      setBiensContrat(mesBiens);
      if (mesBiens.length > 0) setBienChoisi(prev => prev || mesBiens[0].id_bien);

      const data: Reclamation[] = await resReclamations.json();
      setReclamations(data);
    } catch (err) {
      console.error('Erreur chargement réclamations:', err);
      setErreur('Impossible de charger vos réclamations.');
    } finally {
      setChargement(false);
    }
  }, []);

  useEffect(() => {
    chargerTout();
  }, [chargerTout]);

  const envoyerReclamation = async () => {
    if (!bienChoisi || !titre.trim() || !message.trim()) {
      alert('Merci de renseigner le bien concerné, un sujet et un message.');
      return;
    }
    setEnvoiEnCours(true);
    try {
      const res = await fetch(`${API_BASE}/reclamations`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bien_id: bienChoisi, titre, message }),
      });
      if (!res.ok) throw new Error(`Erreur ${res.status}`);
      setTitre('');
      setMessage('');
      await chargerTout();
    } catch (err) {
      console.error('Erreur envoi réclamation:', err);
      alert("L'envoi de votre réclamation a échoué. Veuillez réessayer.");
    } finally {
      setEnvoiEnCours(false);
    }
  };

  if (chargement) {
    return (
      <div style={s.panel}>
        <div style={{ padding: 40, textAlign: 'center', color: s.statSub.color as string }}>
          <i className="ti ti-loader animate-spin" style={{ fontSize: 24, display: 'block', marginBottom: 10, color: '#D4A017' }} />
          Chargement...
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Formulaire de nouvelle réclamation */}
      <div style={s.panel}>
        <h3 style={{ margin: '0 0 16px 0', color: s.statVal.color as string, fontFamily: "'Cormorant Garamond', serif", fontWeight: 600, fontSize: 17 }}>
          Nouvelle réclamation
        </h3>

        {biensContrat.length === 0 ? (
          <p style={{ fontSize: 13, color: s.statSub.color as string }}>
            Vous devez avoir un contrat actif pour envoyer une réclamation.
          </p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {biensContrat.length > 1 && (
              <div>
                <label style={{ display: 'block', fontSize: 11, color: s.statLabel.color as string, marginBottom: 6, fontWeight: 600, textTransform: 'uppercase' }}>
                  Bien concerné
                </label>
                <select
                  value={bienChoisi}
                  onChange={e => setBienChoisi(e.target.value)}
                  style={{ ...s.input, width: '100%', boxSizing: 'border-box' }}
                >
                  {biensContrat.map(b => (
                    <option key={b.id_bien} value={b.id_bien}>Bien #{b.id_bien}</option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label style={{ display: 'block', fontSize: 11, color: s.statLabel.color as string, marginBottom: 6, fontWeight: 600, textTransform: 'uppercase' }}>
                Sujet
              </label>
              <input
                value={titre}
                onChange={e => setTitre(e.target.value)}
                placeholder="Ex : Fuite d'eau dans la salle de bain"
                style={{ ...s.input, width: '100%', boxSizing: 'border-box' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: 11, color: s.statLabel.color as string, marginBottom: 6, fontWeight: 600, textTransform: 'uppercase' }}>
                Description
              </label>
              <textarea
                value={message}
                onChange={e => setMessage(e.target.value)}
                rows={4}
                placeholder="Décrivez le problème en détail..."
                style={{ ...s.input, width: '100%', resize: 'vertical', boxSizing: 'border-box', fontFamily: "'Jost', sans-serif" }}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button
                onClick={envoyerReclamation}
                disabled={envoiEnCours}
                style={{ background: '#D4A017', color: '#080e1a', border: 'none', padding: '10px 20px', borderRadius: 7, fontWeight: 700, cursor: 'pointer', fontSize: 13, display: 'flex', alignItems: 'center', gap: 6, opacity: envoiEnCours ? 0.6 : 1 }}
              >
                <i className="ti ti-send" style={{ fontSize: 15 }} /> {envoiEnCours ? 'Envoi...' : 'Envoyer au propriétaire'}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Historique */}
      <div>
        <h3 style={{ margin: '0 0 14px 0', color: s.statVal.color as string, fontFamily: "'Cormorant Garamond', serif", fontWeight: 600, fontSize: 17 }}>
          Mes réclamations
        </h3>

        {erreur ? (
          <div style={s.panel}>
            <div style={{ padding: 20, textAlign: 'center', color: '#e07070', fontSize: 13 }}>{erreur}</div>
          </div>
        ) : reclamations.length === 0 ? (
          <div style={s.panel}>
            <div style={{ padding: 30, textAlign: 'center', color: s.statSub.color as string }}>
              <i className="ti ti-message-circle" style={{ fontSize: 28, display: 'block', marginBottom: 10, color: 'rgba(212,160,23,0.25)' }} />
              Vous n'avez envoyé aucune réclamation pour le moment.
            </div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {reclamations.map(r => {
              const estOuverte = ouverte === r.id;
              const badge = BADGE_STATUT[r.statut];

              return (
                <div key={r.id} style={{ ...s.panel, padding: 0, overflow: 'hidden' }}>
                  <div
                    onClick={() => setOuverte(estOuverte ? null : r.id)}
                    style={{ padding: '14px 18px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <i className={`ti ti-chevron-${estOuverte ? 'up' : 'down'}`} style={{ color: estOuverte ? '#D4A017' : 'rgba(150,150,150,0.5)', fontSize: 14 }} />
                      <div>
                        <div style={{ fontSize: 13, fontWeight: 600, color: s.statVal.color as string }}>{r.titre}</div>
                        <div style={{ fontSize: 11, color: s.statSub.color as string, marginTop: 2 }}>
                          « {r.nom_bien} » • {formaterDateFr(r.date_creation)}
                        </div>
                      </div>
                    </div>
                    <span style={{ background: badge.bg, color: badge.color, padding: '4px 10px', borderRadius: 6, fontSize: 10.5, fontWeight: 600, flexShrink: 0 }}>
                      {badge.label}
                    </span>
                  </div>

                  {estOuverte && (
                    <div style={{ padding: '0 18px 16px 18px', borderTop: s.panel.border }}>
                      <p style={{ fontSize: 13, color: s.statVal.color as string, lineHeight: 1.6, marginTop: 14, whiteSpace: 'pre-wrap' }}>
                        {r.message}
                      </p>
                      {r.reponse_proprietaire ? (
                        <div style={{ background: 'rgba(93,202,165,0.08)', border: '1px solid rgba(93,202,165,0.25)', borderRadius: 8, padding: 12 }}>
                          <div style={{ fontSize: 10.5, color: '#5DCAA5', fontWeight: 600, marginBottom: 5, textTransform: 'uppercase', letterSpacing: 0.5 }}>
                            Réponse du propriétaire — {formaterDateFr(r.date_reponse)}
                          </div>
                          <div style={{ fontSize: 13, color: s.statVal.color as string, whiteSpace: 'pre-wrap' }}>{r.reponse_proprietaire}</div>
                        </div>
                      ) : (
                        <div style={{ fontSize: 12, color: s.statSub.color as string, fontStyle: 'italic' }}>
                          En attente de réponse du propriétaire.
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default SectionReclamations;