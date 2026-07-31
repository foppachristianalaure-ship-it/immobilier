import React, { useState, useEffect, useCallback } from 'react';
import { useTheme } from '@/context/ThemeContext';
import { creerStyles } from '@/styles/homStyles';

const API_BASE = 'http://localhost:3001/api';

interface Quittance {
  id_paiement: number;
  montant: number;
  date_paiement: string;
  modePaiement: string;
  referenceTransaction: string;
  id_contrat: string;
  date_debut: string;
  nom_locataire: string;
  prenom_locataire: string;
  nom_proprietaire: string;
  prenom_proprietaire: string;
}

const formaterDateFr = (dateString?: string) => {
  if (!dateString) return '...';
  return new Date(dateString).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
};

// Reconstitue le numéro de période (cycle de 30 jours depuis date_debut) pour
// une quittance donnée, à partir de son rang chronologique parmi les paiements
// validés du même contrat (la colonne mois_concerne n'étant pas fiable).
const calculerPeriode = (dateDebut: string, index: number) => {
  const JOUR_MS = 24 * 60 * 60 * 1000;
  const debut = new Date(new Date(dateDebut).getTime() + index * 30 * JOUR_MS);
  const fin = new Date(debut.getTime() + 30 * JOUR_MS);
  return { debut, fin, numero: index + 1 };
};

const SectionQuittances = ({ user }: { user: any }) => {
  const { theme } = useTheme();
  const s = creerStyles(theme);

  const [quittances, setQuittances] = useState<Quittance[]>([]);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState<string | null>(null);

  const chargerQuittances = useCallback(async () => {
    setChargement(true);
    setErreur(null);
    try {
      const res = await fetch(`${API_BASE}/paiement/mes-quittances`, { credentials: 'include' });
      if (!res.ok) throw new Error(`Erreur ${res.status}`);
      const data: Quittance[] = await res.json();
      // Le backend trie déjà par date_paiement ASC, nécessaire pour que le
      // calcul du numéro de période (index chronologique) soit correct.
      setQuittances(data);
    } catch (err) {
      console.error('Erreur chargement quittances:', err);
      setErreur('Impossible de charger vos quittances depuis le serveur.');
    } finally {
      setChargement(false);
    }
  }, []);

  useEffect(() => {
    chargerQuittances();
  }, [chargerQuittances]);

  const telechargerQuittance = (q: Quittance, periode: { debut: Date; fin: Date; numero: number }) => {
    const nomCompletLocataire = `${q.prenom_locataire} ${q.nom_locataire}`;
    const nomCompletProprio = `${q.prenom_proprietaire} ${q.nom_proprietaire}`;

    const html = `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8"/>
  <title>Quittance de loyer - ${q.id_paiement}</title>
  <style>
    body { font-family: serif; color: #1a1a1a; margin: 40px; line-height: 1.7; }
    h1 { font-size: 18px; text-transform: uppercase; text-align: center; margin-bottom: 4px; }
    h2 { font-size: 13px; text-transform: uppercase; border-bottom: 1px solid #ccc; padding-bottom: 4px; margin-bottom: 10px; font-family: sans-serif; }
    p  { font-size: 14px; text-align: justify; margin: 0 0 10px 0; }
    .header { text-align: center; border-bottom: 2px solid #1a1a1a; padding-bottom: 14px; margin-bottom: 30px; }
    .subtitle { font-size: 11px; font-family: sans-serif; color: #555; font-style: italic; }
    .montant { text-align: center; margin: 30px 0; }
    .montant .valeur { font-size: 32px; font-weight: bold; }
    .badge { font-size: 10px; font-family: sans-serif; color: #1d9e75; border: 1px solid #5DCAA5; padding: 5px 10px; border-radius: 4px; display: inline-block; background: rgba(29,158,117,0.05); margin-top: 20px; }
    @media print { body { margin: 20px; } }
  </style>
</head>
<body>
  <div class="header">
    <h1>QUITTANCE DE LOYER</h1>
    <span class="subtitle">Document Officiel Hom — Paiement n°${q.id_paiement}</span>
  </div>
  <h2>PARTIES</h2>
  <p><strong>Bailleur :</strong> ${nomCompletProprio}</p>
  <p><strong>Locataire :</strong> ${nomCompletLocataire}</p>
  <h2>PÉRIODE CONCERNÉE</h2>
  <p>Période ${periode.numero} du contrat, du <strong>${formaterDateFr(periode.debut.toISOString())}</strong> au <strong>${formaterDateFr(periode.fin.toISOString())}</strong>.</p>
  <h2>PAIEMENT</h2>
  <p>Payé le <strong>${formaterDateFr(q.date_paiement)}</strong> par ${q.modePaiement}.</p>
  <p>Référence de transaction : ${q.referenceTransaction}</p>
  <div class="montant">
    <div style="font-size:11px; text-transform:uppercase; letter-spacing:1px; color:#555;">Montant réglé</div>
    <div class="valeur">${Number(q.montant).toLocaleString()} FCFA</div>
  </div>
  <div style="text-align:center;">
    <span class="badge">🔒 Paiement validé via Hom</span>
  </div>
</body>
</html>`;

    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `quittance_periode-${periode.numero}_${q.id_paiement}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  if (chargement) {
    return (
      <div style={s.panel}>
        <div style={{ padding: 40, textAlign: 'center', color: s.statSub.color as string }}>
          <i className="ti ti-loader animate-spin" style={{ fontSize: 24, display: 'block', marginBottom: 10, color: '#D4A017' }} />
          Chargement de vos quittances...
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
              onClick={chargerQuittances}
              style={{ background: 'rgba(212,160,23,0.12)', color: '#D4A017', border: '1px solid rgba(212,160,23,0.35)', padding: '6px 16px', borderRadius: 6, cursor: 'pointer', fontSize: 12, fontWeight: 600 }}
            >
              Réessayer
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (quittances.length === 0) {
    return (
      <div style={s.panel}>
        <div style={{ padding: 40, textAlign: 'center', color: s.statSub.color as string }}>
          <i className="ti ti-receipt-2" style={{ fontSize: 32, display: 'block', marginBottom: 12, color: 'rgba(212,160,23,0.25)' }} />
          Aucune quittance pour le moment.
          <div style={{ fontSize: 12, marginTop: 8, color: s.statSub.color as string }}>
            Vos quittances apparaîtront ici dès votre premier paiement de loyer validé.
          </div>
        </div>
      </div>
    );
  }

  // Regroupe par contrat pour calculer correctement l'index chronologique
  // (numéro de période) de chaque quittance au sein de son propre contrat.
  const indexParContrat: Record<string, number> = {};

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <style>{`
        .btn-quittance:hover { opacity: 0.85; transform: translateY(-1px); }
        .btn-quittance { transition: all 0.15s ease; }
      `}</style>

      {quittances.map(q => {
        const index = indexParContrat[q.id_contrat] ?? 0;
        indexParContrat[q.id_contrat] = index + 1;
        const periode = calculerPeriode(q.date_debut, index);

        return (
          <div
            key={q.id_paiement}
            style={{ ...s.panel, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 20px' }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <div style={{ width: 40, height: 40, borderRadius: 10, background: 'rgba(93,202,165,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <i className="ti ti-receipt" style={{ color: '#5DCAA5', fontSize: 19 }} />
              </div>
              <div>
                <div style={{ fontSize: 13, fontWeight: 600, color: s.statVal.color as string }}>
                  Période {periode.numero} — Contrat #{q.id_contrat}
                </div>
                <div style={{ fontSize: 12, color: s.statSub.color as string, marginTop: 2 }}>
                  Payé le {formaterDateFr(q.date_paiement)} • {Number(q.montant).toLocaleString()} FCFA
                </div>
              </div>
            </div>

            <button
              className="btn-quittance"
              onClick={() => telechargerQuittance(q, periode)}
              style={{
                background: '#D4A017',
                color: '#080e1a',
                border: 'none',
                padding: '9px 16px',
                borderRadius: 7,
                fontWeight: 600,
                cursor: 'pointer',
                fontSize: 12,
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                fontFamily: "'Jost', sans-serif",
                flexShrink: 0,
              }}
            >
              <i className="ti ti-download" style={{ fontSize: 15 }} /> Télécharger
            </button>
          </div>
        );
      })}
    </div>
  );
};

export default SectionQuittances;