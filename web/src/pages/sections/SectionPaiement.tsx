import React, { useState, useEffect, useCallback } from 'react';
import { useTheme } from '@/context/ThemeContext';
import { creerStyles } from '@/styles/homStyles';

const API_BASE = 'http://localhost:3001/api';

interface ContratBail {
  id_contrat: string;
  id_bien: string;
  id_locataire: number;
  montant_loyer: number;
  statut: string;
}

interface StatutPaiement {
  moisPayes: number;
  numeroPeriode: number;
  periodeDebut: string;
  periodeFin: string;
  peutPayer: boolean;
  montant: number;
}

const formaterDateFr = (dateString?: string) => {
  if (!dateString) return '...';
  return new Date(dateString).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
};

const SectionPaiement = ({ user }: { user: any }) => {
  const { theme } = useTheme();
  const s = creerStyles(theme);

  const [contrats, setContrats] = useState<ContratBail[]>([]);
  const [statuts, setStatuts] = useState<Record<string, StatutPaiement>>({});
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState<string | null>(null);
  const [paiementEnCours, setPaiementEnCours] = useState<string | null>(null);

  const chargerTout = useCallback(async () => {
    setChargement(true);
    setErreur(null);
    try {
      const resContrats = await fetch(`${API_BASE}/mes-contrats`, { credentials: 'include' });
      if (!resContrats.ok) throw new Error(`Erreur ${resContrats.status}`);
      const data: ContratBail[] = await resContrats.json();

      const mesContratsLocataire = data.filter(
        c => Number(c.id_locataire) === Number(user.id) && c.statut === 'VALIDE'
      );
      setContrats(mesContratsLocataire);

      // Statut de paiement (période due) pour chaque contrat, en parallèle
      const entrees = await Promise.all(
        mesContratsLocataire.map(async c => {
          try {
            const res = await fetch(`${API_BASE}/paiement/statut/${c.id_contrat}`, { credentials: 'include' });
            if (!res.ok) throw new Error(`Erreur ${res.status}`);
            const statut: StatutPaiement = await res.json();
            return [c.id_contrat, statut] as const;
          } catch (err) {
            console.error(`Erreur statut paiement contrat ${c.id_contrat}:`, err);
            return null;
          }
        })
      );

      const map: Record<string, StatutPaiement> = {};
      entrees.forEach(entree => {
        if (entree) map[entree[0]] = entree[1];
      });
      setStatuts(map);
    } catch (err) {
      console.error('Erreur chargement paiements:', err);
      setErreur("Impossible de charger vos informations de paiement.");
    } finally {
      setChargement(false);
    }
  }, [user.id]);

  useEffect(() => {
    chargerTout();
  }, [chargerTout]);

  const payer = async (idContrat: string) => {
    setPaiementEnCours(idContrat);
    try {
      const res = await fetch(`${API_BASE}/paiement/initier`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ idContrat }),
      });
      const data = await res.json();
      if (data.redirect_url) {
        window.location.href = data.redirect_url;
      } else {
        alert("Erreur lors de l'initialisation du paiement.");
        setPaiementEnCours(null);
      }
    } catch (err) {
      console.error('Erreur paiement:', err);
      alert("Erreur lors de l'initialisation du paiement.");
      setPaiementEnCours(null);
    }
  };

  if (chargement) {
    return (
      <div style={s.panel}>
        <div style={{ padding: 40, textAlign: 'center', color: s.statSub.color as string }}>
          <i className="ti ti-loader animate-spin" style={{ fontSize: 24, display: 'block', marginBottom: 10, color: '#D4A017' }} />
          Chargement de vos paiements...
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
              onClick={chargerTout}
              style={{ background: 'rgba(212,160,23,0.12)', color: '#D4A017', border: '1px solid rgba(212,160,23,0.35)', padding: '6px 16px', borderRadius: 6, cursor: 'pointer', fontSize: 12, fontWeight: 600 }}
            >
              Réessayer
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (contrats.length === 0) {
    return (
      <div style={s.panel}>
        <div style={{ padding: 40, textAlign: 'center', color: s.statSub.color as string }}>
          <i className="ti ti-credit-card-off" style={{ fontSize: 32, display: 'block', marginBottom: 12, color: 'rgba(212,160,23,0.25)' }} />
          Aucun contrat actif pour le moment.
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {contrats.map(contrat => {
        const statut = statuts[contrat.id_contrat];
        const enCours = paiementEnCours === contrat.id_contrat;

        return (
          <div key={contrat.id_contrat} style={{ ...s.panel, padding: 0, overflow: 'hidden' }}>
            <div style={{ padding: '18px 22px', borderBottom: s.panel.border, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontSize: 11, letterSpacing: 1, textTransform: 'uppercase', color: s.statLabel.color as string, marginBottom: 4 }}>
                  Contrat de bail
                </div>
                <div style={{ fontSize: 15, fontWeight: 600, color: s.statVal.color as string, fontFamily: "'Cormorant Garamond', serif" }}>
                  Réf. {contrat.id_contrat}
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: 11, color: s.statLabel.color as string, textTransform: 'uppercase', letterSpacing: 1 }}>Loyer mensuel</div>
                <div style={{ fontSize: 18, fontWeight: 700, color: '#D4A017', fontFamily: "'Cormorant Garamond', serif" }}>
                  {Number(contrat.montant_loyer).toLocaleString()} FCFA
                </div>
              </div>
            </div>

            <div style={{ padding: 22 }}>
              {!statut ? (
                <div style={{ color: s.statSub.color as string, fontSize: 13 }}>
                  Statut de paiement indisponible pour le moment.
                </div>
              ) : statut.peutPayer ? (
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
                    <div style={{ width: 34, height: 34, borderRadius: 8, background: 'rgba(212,160,23,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <i className="ti ti-calendar-due" style={{ color: '#D4A017', fontSize: 17 }} />
                    </div>
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 600, color: s.statVal.color as string }}>
                        Période {statut.numeroPeriode} à régler
                      </div>
                      <div style={{ fontSize: 12, color: s.statSub.color as string }}>
                        Du {formaterDateFr(statut.periodeDebut)} au {formaterDateFr(statut.periodeFin)}
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={() => payer(contrat.id_contrat)}
                    disabled={enCours}
                    style={{
                      width: '100%',
                      background: '#D4A017',
                      color: '#080e1a',
                      border: 'none',
                      padding: '12px 20px',
                      borderRadius: 8,
                      fontWeight: 700,
                      fontSize: 14,
                      cursor: enCours ? 'default' : 'pointer',
                      fontFamily: "'Jost', sans-serif",
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 8,
                      opacity: enCours ? 0.6 : 1,
                    }}
                  >
                    <i className="ti ti-credit-card" style={{ fontSize: 17 }} />
                    {enCours ? 'Redirection en cours...' : `Payer ${Number(statut.montant).toLocaleString()} FCFA`}
                  </button>
                </div>
              ) : (
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div style={{ width: 34, height: 34, borderRadius: 8, background: 'rgba(93,202,165,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <i className="ti ti-check" style={{ color: '#5DCAA5', fontSize: 18 }} />
                  </div>
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 600, color: '#5DCAA5' }}>
                      Vous êtes à jour pour cette période
                    </div>
                    <div style={{ fontSize: 12, color: s.statSub.color as string }}>
                      Revenez le {formaterDateFr(statut.periodeDebut)} pour votre prochain paiement.
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default SectionPaiement;