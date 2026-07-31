import React, { useState, useEffect, useCallback } from 'react';
import type { User } from '../dashboard';

const API_BASE = 'http://localhost:3001/api';

interface ContratBail {
  id_contrat: string;
  id_bien: string;
  id_locataire?: string;
  nom_locataire: string;
  prenom_locataire: string;
  email_locataire: string;
  telephone_locataire?: string;
  nom_proprietaire: string;
  prenom_proprietaire: string;
  email_proprietaire: string;
  date_debut: string;
  date_fin?: string;
  duree_mois: number;
  montant_loyer: number;
  statut: string;
}

interface SectionContratProps {
  user: User;
  styles: any;
}

export const SectionContrat = ({ user, styles: s }: SectionContratProps) => {
  const [contrats, setContrats] = useState<ContratBail[]>([]);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState<string | null>(null);
  const [contratOuvert, setContratOuvert] = useState<string | null>(null);

  const chargerContrats = useCallback(async () => {
    setChargement(true);
    setErreur(null);
    try {
      const res = await fetch(`${API_BASE}/mes-contrats`, { credentials: 'include' });
      if (!res.ok) throw new Error(`Erreur ${res.status}`);
      const data = await res.json();
      setContrats(data);
    } catch (err) {
      console.error('Erreur chargement contrats:', err);
      setErreur("Impossible de charger vos contrats depuis le serveur.");
    } finally {
      setChargement(false);
    }
  }, []);

  useEffect(() => {
    chargerContrats();
  }, [chargerContrats]);

  const formaterDateFr = (dateString?: string) => {
    if (!dateString) return "...";
    const date = new Date(dateString);
    return date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
  };

  const toggleContrat = (idContrat: string) => {
    setContratOuvert(contratOuvert === idContrat ? null : idContrat);
  };

  const handleTelechargerPDF = (titreContrat: string, contenu: string) => {
    const html = `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8"/>
  <title>${titreContrat}</title>
  <style>
    body { font-family: serif; color: #1a1a1a; margin: 40px; line-height: 1.7; }
    h1 { font-size: 18px; text-transform: uppercase; text-align: center; margin-bottom: 4px; }
    h2 { font-size: 13px; text-transform: uppercase; border-bottom: 1px solid #ccc; padding-bottom: 4px; margin-bottom: 10px; font-family: sans-serif; }
    p  { font-size: 14px; text-align: justify; margin: 0 0 10px 0; }
    .header { text-align: center; border-bottom: 2px solid #1a1a1a; padding-bottom: 14px; margin-bottom: 30px; }
    .subtitle { font-size: 11px; font-family: sans-serif; color: #555; font-style: italic; }
    .signatures { display: flex; justify-content: space-between; margin-top: 50px; padding-top: 16px; border-top: 1px dashed #ccc; }
    .sig-block { width: 45%; }
    .sig-label { font-size: 12px; font-family: sans-serif; font-weight: bold; display: block; margin-bottom: 28px; }
    .sig-badge { font-size: 10px; font-family: sans-serif; color: #1d9e75; border: 1px solid #5DCAA5; padding: 5px 10px; border-radius: 4px; display: inline-block; background: rgba(29,158,117,0.05); }
    @media print { body { margin: 20px; } }
  </style>
</head>
<body>
  ${contenu}
</body>
</html>`;

    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${titreContrat.replace(/\s+/g, '_')}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  if (chargement) {
    return (
      <div style={s.panel}>
        <div style={{ padding: 40, textAlign: 'center', color: 'rgba(255,255,255,0.4)' }}>
          <i className="ti ti-loader animate-spin" style={{ fontSize: 24, display: 'block', marginBottom: 10, color: '#D4A017' }} />
          Chargement de votre contrat...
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
              onClick={chargerContrats}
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
        <div style={{ padding: 40, textAlign: 'center', color: 'rgba(255,255,255,0.4)' }}>
          <i className="ti ti-folder-off" style={{ fontSize: 32, display: 'block', marginBottom: 12, color: 'rgba(255,255,255,0.2)' }} />
          Vous n'avez pas encore de contrat de bail actif.
          <div style={{ fontSize: 12, marginTop: 8, color: 'rgba(255,255,255,0.3)' }}>
            Dès qu'un propriétaire acceptera votre candidature et validera votre contrat, il apparaîtra ici.
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <style>{`
        .btn-action:hover { opacity: 0.85; transform: translateY(-1px); }
        .btn-action { transition: all 0.15s ease; }
      `}</style>

      {contrats.map((contrat) => {
        const estOuvert = contratOuvert === contrat.id_contrat;
        const nomCompletProprio = `${contrat.prenom_proprietaire} ${contrat.nom_proprietaire}`;
        const nomCompletLocataire = `${contrat.prenom_locataire} ${contrat.nom_locataire}`;
        const titreExactContrat = `contrat entre ${nomCompletProprio} et ${nomCompletLocataire}`;

        const contenuContrat = `
          <div class="header">
            <h1>CONTRAT DE BAIL À USAGE D'HABITATION</h1>
            <span class="subtitle">Document Officiel Hom — ${contrat.id_contrat}</span>
          </div>
          <h2>CONVENU ENTRE LES SOUSSIGNÉS :</h2>
          <p><strong>1. Le Bailleur (Propriétaire) :</strong> M./Mme <strong>${nomCompletProprio}</strong>, joignable à l'adresse email ${contrat.email_proprietaire}.</p>
          <p><strong>2. Le Preneur (Locataire) :</strong> M./Mme <strong>${nomCompletLocataire}</strong>, titulaire du compte Hom associé à l'adresse email ${contrat.email_locataire}.</p>
          <h2>ARTICLE 1 : DURÉE DU CONTRAT</h2>
          <p>Le présent bail est conclu pour une durée ferme et déterminée de <strong>${contrat.duree_mois} mois</strong>. Il prendra effet à la date du <strong>${formaterDateFr(contrat.date_debut)}</strong>.</p>
          <h2>ARTICLE 2 : LOYER</h2>
          <p>Le loyer mensuel est fixé à la somme de <strong>${Number(contrat.montant_loyer).toLocaleString()} FCFA / Mois</strong>. Le versement s'effectuera à date échue sur l'application Hom.</p>
          <div class="signatures">
            <div class="sig-block">
              <span class="sig-label">Signature du Bailleur (${contrat.nom_proprietaire}) :</span>
              <span class="sig-badge">🔒 Validé par signature électronique Propriétaire</span>
            </div>
            <div class="sig-block" style="text-align:right">
              <span class="sig-label">Signature du Preneur (${contrat.nom_locataire}) :</span>
              <span class="sig-badge">🔒 Certifié par signature KYC Locataire</span>
            </div>
          </div>
        `;

        return (
          <div
            key={contrat.id_contrat}
            style={{
              background: '#0b1324',
              border: estOuvert ? '1px solid #D4A017' : '1px solid rgba(255,255,255,0.05)',
              borderRadius: 12,
              padding: 16,
              transition: 'all 0.2s ease',
            }}
          >
            <div
              style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' }}
              onClick={() => toggleContrat(contrat.id_contrat)}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <i className={`ti ti-chevron-${estOuvert ? 'up' : 'down'}`} style={{ color: estOuvert ? '#D4A017' : 'rgba(255,255,255,0.3)', fontSize: 16 }} />
                <div>
                  <span style={{ fontSize: 13, fontWeight: 500, color: '#fff' }}>
                    Contrat entre {contrat.nom_proprietaire} et {contrat.nom_locataire} 
                  </span>
                  <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.3)', marginTop: 4 }}>
                    Réf: {contrat.id_contrat} • Loyer : {Number(contrat.montant_loyer).toLocaleString()} FCFA/mois • Début : {formaterDateFr(contrat.date_debut)}
                  </div>
                </div>
              </div>

              <span style={{ background: 'rgba(29,158,117,0.15)', color: '#5DCAA5', padding: '4px 10px', borderRadius: 6, fontSize: 11, fontWeight: 500 }}>
                ✓ Bail Validé
              </span>
            </div>

            {estOuvert && (
              <div style={{ marginTop: 20, paddingTop: 20, borderTop: '1px solid rgba(255,255,255,0.06)' }} onClick={(e) => e.stopPropagation()}>
                <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 16 }}>
                  <button
                    className="btn-action"
                    onClick={() => handleTelechargerPDF(titreExactContrat, contenuContrat)}
                    style={{ background: '#D4A017', color: '#080e1a', border: 'none', padding: '8px 16px', borderRadius: 6, fontWeight: 600, cursor: 'pointer', fontSize: 12, display: 'flex', alignItems: 'center', gap: 6 }}
                  >
                    <i className="ti ti-download" style={{ fontSize: 16 }} /> Télécharger le contrat
                  </button>
                </div>

                <div style={{ background: '#fff', color: '#1a1a1a', borderRadius: 8, padding: '45px 35px', fontFamily: 'serif', lineHeight: '1.6', border: '1px solid #e0e0e0' }}>
                  <div style={{ textAlign: 'center', marginBottom: 35, borderBottom: '2px solid #1a1a1a', paddingBottom: 15 }}>
                    <h1 style={{ fontSize: 18, textTransform: 'uppercase', margin: '0 0 6px 0', fontWeight: 'bold' }}>
                      CONTRAT DE BAIL À USAGE D'HABITATION
                    </h1>
                    <span style={{ fontSize: 11, fontFamily: 'sans-serif', color: '#555', fontStyle: 'italic' }}>
                      Document Officiel Hom - {contrat.id_contrat}
                    </span>
                  </div>

                  <div style={{ marginBottom: 25 }}>
                    <h2 style={{ fontSize: 13, textTransform: 'uppercase', borderBottom: '1px solid #ccc', paddingBottom: 4, marginBottom: 12, fontFamily: 'sans-serif', fontWeight: 'bold' }}>
                      CONVENU ENTRE LES SOUSSIGNÉS :
                    </h2>
                    <p style={{ margin: '0 0 10px 0', fontSize: 14 }}>
                      <strong>1. Le Bailleur (Propriétaire) :</strong> M./Mme <strong>{nomCompletProprio}</strong>, joignable à l'adresse email {contrat.email_proprietaire}.
                    </p>
                    <p style={{ margin: '0 0 10px 0', fontSize: 14 }}>
                      <strong>2. Le Preneur (Locataire) :</strong> M./Mme <strong>{nomCompletLocataire}</strong>, titulaire du compte Hom associé à l'adresse email {contrat.email_locataire}.
                    </p>
                  </div>

                  <div style={{ marginBottom: 25 }}>
                    <h2 style={{ fontSize: 13, textTransform: 'uppercase', borderBottom: '1px solid #ccc', paddingBottom: 4, marginBottom: 12, fontFamily: 'sans-serif', fontWeight: 'bold' }}>
                      ARTICLE 1 : DURÉE DU CONTRAT
                    </h2>
                    <p style={{ margin: 0, fontSize: 14, textAlign: 'justify' }}>
                      Le présent bail est conclu pour une durée ferme et déterminée de <strong>{contrat.duree_mois} mois</strong>. Il prendra effet à la date du <strong>{formaterDateFr(contrat.date_debut)}</strong>.
                    </p>
                  </div>

                  <div style={{ marginBottom: 35 }}>
                    <h2 style={{ fontSize: 13, textTransform: 'uppercase', borderBottom: '1px solid #ccc', paddingBottom: 4, marginBottom: 12, fontFamily: 'sans-serif', fontWeight: 'bold' }}>
                      ARTICLE 2 : LOYER
                    </h2>
                    <p style={{ margin: 0, fontSize: 14, textAlign: 'justify' }}>
                      Le loyer mensuel est fixé à la somme de <strong>{Number(contrat.montant_loyer).toLocaleString()} FCFA / Mois</strong>. Le versement s'effectuera à date échue sur l'application Hom.
                    </p>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 40, marginTop: 40, paddingTop: 16, borderTop: '1px dashed #ccc' }}>
                    <div>
                      <span style={{ fontSize: 12, fontFamily: 'sans-serif', fontWeight: 'bold', display: 'block', marginBottom: 30 }}>Signature du Bailleur ({contrat.nom_proprietaire}) :</span>
                      <div style={{ fontSize: 10, fontFamily: 'sans-serif', color: '#1d9e75', border: '1px solid #5DCAA5', padding: '5px 10px', borderRadius: 4, display: 'inline-block', background: 'rgba(29,158,117,0.05)' }}>
                        🔒 Validé par signature électronique Propriétaire
                      </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <span style={{ fontSize: 12, fontFamily: 'sans-serif', fontWeight: 'bold', display: 'block', marginBottom: 30 }}>Signature du Preneur ({contrat.nom_locataire}) :</span>
                      <div style={{ fontSize: 10, fontFamily: 'sans-serif', color: '#1d9e75', border: '1px solid #5DCAA5', padding: '5px 10px', borderRadius: 4, display: 'inline-block', background: 'rgba(29,158,117,0.05)' }}>
                        🔒 Certifié par signature KYC Locataire
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};

export default SectionContrat;