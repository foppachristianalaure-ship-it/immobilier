import React, { useState, useEffect, useCallback } from 'react';
import { gestColors, gestStyles, badgeStatut, formaterDateFr } from '@/styles/gestStyles';

const API_BASE = 'http://localhost:3001/api';

interface ContratGlobal {
  id_contrat: string;
  id_bien: string;
  date_debut: string;
  date_fin: string;
  montant_loyer: number;
  statut: string;
  nom_bien: string;
  adresse_bien: string;
  nom_locataire: string;
  prenom_locataire: string;
  email_locataire: string;
  nom_proprietaire: string;
  prenom_proprietaire: string;
  email_proprietaire: string;
}

export const SectionContratsGestion = () => {
  const [contrats, setContrats] = useState<ContratGlobal[]>([]);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState<string | null>(null);
  const [recherche, setRecherche] = useState('');

  const charger = useCallback(async () => {
    setChargement(true);
    setErreur(null);
    try {
      const res = await fetch(`${API_BASE}/gestionnaire/contrats`, { credentials: 'include' });
      if (!res.ok) throw new Error(`Erreur ${res.status}`);
      setContrats(await res.json());
    } catch (err) {
      console.error('Erreur chargement contrats:', err);
      setErreur('Impossible de charger les contrats.');
    } finally {
      setChargement(false);
    }
  }, []);

  useEffect(() => { charger(); }, [charger]);

  const filtres = contrats.filter(c => {
    const t = recherche.trim().toLowerCase();
    if (!t) return true;
    return (
      `${c.prenom_locataire} ${c.nom_locataire}`.toLowerCase().includes(t) ||
      `${c.prenom_proprietaire} ${c.nom_proprietaire}`.toLowerCase().includes(t) ||
      c.nom_bien?.toLowerCase().includes(t)
    );
  });

  const nbActifs = contrats.filter(c => c.statut === 'VALIDE').length;

  if (chargement) {
    return <div style={gestStyles.panel}><p style={{ color: gestColors.textMuted, textAlign: 'center', padding: 30 }}>Chargement des contrats...</p></div>;
  }
  if (erreur) {
    return (
      <div style={gestStyles.panel}>
        <p style={{ color: gestColors.red, textAlign: 'center', padding: 20 }}>{erreur}</p>
        <div style={{ textAlign: 'center' }}>
          <button onClick={charger} style={{ background: 'rgba(212,160,23,0.1)', color: gestColors.gold, border: `1px solid ${gestColors.gold}55`, padding: '6px 16px', borderRadius: 6, cursor: 'pointer', fontSize: 12, fontWeight: 600 }}>Réessayer</button>
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={gestStyles.statsRow}>
        <div style={{ ...gestStyles.statCard, borderTop: `3px solid ${gestColors.blue}` }}>
          <div style={gestStyles.statLabel}><i className="ti ti-file-text" style={{ color: gestColors.blue }} /> Total contrats</div>
          <div style={gestStyles.statVal}>{contrats.length}</div>
        </div>
        <div style={{ ...gestStyles.statCard, borderTop: `3px solid ${gestColors.green}` }}>
          <div style={gestStyles.statLabel}><i className="ti ti-circle-check" style={{ color: gestColors.green }} /> Actifs</div>
          <div style={gestStyles.statVal}>{nbActifs}</div>
        </div>
      </div>

      <input
        value={recherche}
        onChange={e => setRecherche(e.target.value)}
        placeholder="Rechercher un locataire, un propriétaire ou un bien..."
        style={{ ...gestStyles.input, width: '100%', boxSizing: 'border-box' }}
      />

      {filtres.length === 0 ? (
        <div style={gestStyles.panel}>
          <p style={{ color: gestColors.textMuted, textAlign: 'center', padding: 30 }}>
            {contrats.length === 0 ? 'Aucun contrat sur la plateforme pour le moment.' : 'Aucun résultat pour cette recherche.'}
          </p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {filtres.map(c => {
            const badge = badgeStatut(c.statut);
            return (
              <div key={c.id_contrat} style={gestStyles.row}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                  <div style={{ width: 40, height: 40, borderRadius: 10, background: `${gestColors.blue}14`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <i className="ti ti-file-text" style={{ color: gestColors.blue, fontSize: 18 }} />
                  </div>
                  <div>
                    <div style={{ fontSize: 13.5, fontWeight: 600, color: gestColors.text }}>« {c.nom_bien} »</div>
                    <div style={{ fontSize: 12, color: gestColors.textMuted, marginTop: 2 }}>
                      {c.prenom_locataire} {c.nom_locataire} — loué par {c.prenom_proprietaire} {c.nom_proprietaire}
                    </div>
                    <div style={{ fontSize: 11.5, color: gestColors.textFaint, marginTop: 2 }}>
                      Début : {formaterDateFr(c.date_debut)} • Fin : {formaterDateFr(c.date_fin)}
                    </div>
                  </div>
                </div>
                <div style={{ textAlign: 'right', flexShrink: 0 }}>
                  <div style={{ fontSize: 15, fontWeight: 700, color: gestColors.text, fontFamily: "'Cormorant Garamond', serif" }}>
                    {Number(c.montant_loyer).toLocaleString()} FCFA
                  </div>
                  <span style={{ background: badge.bg, color: badge.color, padding: '3px 10px', borderRadius: 6, fontSize: 10.5, fontWeight: 600, display: 'inline-block', marginTop: 4 }}>
                    {badge.label}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default SectionContratsGestion;