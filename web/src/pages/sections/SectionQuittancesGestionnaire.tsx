import React, { useState, useEffect, useCallback } from 'react';

const API_BASE = 'http://localhost:3001/api';

interface QuittanceGlobale {
  id_paiement: number;
  montant: number;
  date_paiement: string;
  modePaiement: string;
  referenceTransaction: string;
  id_contrat: string;
  date_debut: string;
  nom_bien: string;
  nom_proprietaire: string;
  prenom_proprietaire: string;
  nom_locataire: string;
  prenom_locataire: string;
  email_locataire: string;
}

const s = {
  panel: { background: '#fff', border: '1px solid #ececf3', borderRadius: 12, padding: 20, boxShadow: '0 1px 3px rgba(20,20,40,0.04)' },
  input: { background: '#fff', border: '1px solid #ececf3', color: '#1a1f2b', padding: '9px 12px', borderRadius: 7, fontSize: 12.5, outline: 'none' },
  statCard: { background: '#fff', border: '1px solid #ececf3', borderRadius: 12, padding: '14px 16px', boxShadow: '0 1px 3px rgba(20,20,40,0.04)' },
  statLabel: { fontSize: 10.5, textTransform: 'uppercase' as const, letterSpacing: 0.5, color: '#9ca3af', marginBottom: 6, fontWeight: 500 },
  statVal: { fontFamily: "'Cormorant Garamond', serif", fontSize: 22, fontWeight: 700, color: '#1a1f2b' },
};

const formaterDateFr = (d?: string) => d ? new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }) : '...';

const calculerPeriode = (dateDebut: string, index: number) => {
  const JOUR_MS = 24 * 60 * 60 * 1000;
  const debut = new Date(new Date(dateDebut).getTime() + index * 30 * JOUR_MS);
  const fin = new Date(debut.getTime() + 30 * JOUR_MS);
  return { debut, fin, numero: index + 1 };
};

export default function SectionQuittancesGestionnaire() {
  const [quittances, setQuittances] = useState<QuittanceGlobale[]>([]);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState<string | null>(null);
  const [recherche, setRecherche] = useState('');

  const charger = useCallback(async () => {
    setChargement(true);
    setErreur(null);
    try {
      const res = await fetch(`${API_BASE}/gestionnaire/quittances`, { credentials: 'include' });
      if (!res.ok) throw new Error(`Erreur ${res.status}`);
      // Le backend trie par id_contrat puis date_paiement ASC — nécessaire
      // pour que le calcul du numéro de période (index chronologique par
      // contrat) soit correct.
      setQuittances(await res.json());
    } catch (err) {
      console.error('Erreur chargement quittances:', err);
      setErreur("Impossible de charger les quittances.");
    } finally {
      setChargement(false);
    }
  }, []);

  useEffect(() => { charger(); }, [charger]);

  const telechargerQuittance = (q: QuittanceGlobale, periode: { debut: Date; fin: Date; numero: number }) => {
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

  if (chargement) return <div style={s.panel}><div style={{ padding: 40, textAlign: 'center', color: '#9ca3af' }}>Chargement des quittances...</div></div>;
  if (erreur) return <div style={s.panel}><div style={{ padding: 30, textAlign: 'center', color: '#dc2626' }}>{erreur}</div></div>;

  // Numérotation de période par contrat (l'ordre chronologique par contrat
  // est garanti par le tri du backend)
  const indexParContrat: Record<string, number> = {};
  const quittancesAvecPeriode = quittances.map(q => {
    const index = indexParContrat[q.id_contrat] ?? 0;
    indexParContrat[q.id_contrat] = index + 1;
    return { q, periode: calculerPeriode(q.date_debut, index) };
  });

  // Affichage le plus récent en premier
  const affichees = [...quittancesAvecPeriode].reverse().filter(({ q }) => {
    const terme = recherche.trim().toLowerCase();
    if (!terme) return true;
    return (
      q.nom_bien?.toLowerCase().includes(terme) ||
      `${q.prenom_locataire} ${q.nom_locataire}`.toLowerCase().includes(terme) ||
      `${q.prenom_proprietaire} ${q.nom_proprietaire}`.toLowerCase().includes(terme)
    );
  });

  const total = quittances.reduce((acc, q) => acc + Number(q.montant), 0);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0,1fr))', gap: 14 }}>
        <div style={{ ...s.statCard, borderTop: '3px solid #0EA5A0' }}>
          <div style={s.statLabel}>Total quittances</div>
          <div style={s.statVal}>{quittances.length}</div>
        </div>
        <div style={{ ...s.statCard, borderTop: '3px solid #16a34a' }}>
          <div style={s.statLabel}>Montant cumulé</div>
          <div style={s.statVal}>{total.toLocaleString()} FCFA</div>
        </div>
      </div>

      <input
        value={recherche}
        onChange={e => setRecherche(e.target.value)}
        placeholder="Rechercher un bien, un locataire ou un propriétaire..."
        style={s.input}
      />

      {affichees.length === 0 ? (
        <div style={s.panel}><div style={{ padding: 30, textAlign: 'center', color: '#9ca3af' }}>Aucune quittance trouvée.</div></div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {affichees.map(({ q, periode }) => (
            <div key={q.id_paiement} style={{ ...s.panel, display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 20px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                <div style={{ width: 38, height: 38, borderRadius: 10, background: '#e0fbf9', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <i className="ti ti-receipt-2" style={{ color: '#0EA5A0', fontSize: 18 }} />
                </div>
                <div>
                  <div style={{ fontSize: 13.5, fontWeight: 600, color: '#1a1f2b' }}>
                    Période {periode.numero} — {q.prenom_locataire} {q.nom_locataire}
                  </div>
                  <div style={{ fontSize: 12, color: '#6b7280', marginTop: 2 }}>
                    « {q.nom_bien} » · propriétaire {q.prenom_proprietaire} {q.nom_proprietaire}
                  </div>
                  <div style={{ fontSize: 11.5, color: '#9ca3af', marginTop: 2 }}>Payé le {formaterDateFr(q.date_paiement)}</div>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexShrink: 0 }}>
                <div style={{ fontSize: 15, fontWeight: 700, color: '#1a1f2b' }}>{Number(q.montant).toLocaleString()} FCFA</div>
                <button
                  onClick={() => telechargerQuittance(q, periode)}
                  style={{ background: '#0EA5A0', color: '#fff', border: 'none', padding: '8px 14px', borderRadius: 7, fontWeight: 600, cursor: 'pointer', fontSize: 12, display: 'flex', alignItems: 'center', gap: 6 }}
                >
                  <i className="ti ti-download" style={{ fontSize: 14 }} /> Télécharger
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}