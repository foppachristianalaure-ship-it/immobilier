import React, { useState, useEffect, useCallback } from 'react';
import type { User } from '../../pages/dashboard';
import type { Bien } from '@/types/bien';

const API_BASE = 'http://localhost:3001/api';

// Quand le locataire n'a pas encore fixé de date d'emménagement,
// on propose une date à +7 jours par défaut (le propriétaire peut
// toujours la modifier avant validation).
const dateParDefautDansUneSemaine = () => {
  const date = new Date();
  date.setDate(date.getDate() + 7);
  return date.toISOString().split('T')[0];
};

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
  duree_mois: number;
  montant_loyer: number;
  statut: 'Validé' | 'En attente';
}

// Ce qui arrive depuis OngletKyc quand une candidature est acceptée.
// Adapte les champs optionnels à ce que ton backend renvoie réellement
// pour /api/admin/candidatures.
interface CandidatureAcceptee {
  id: string;
  bien_id: string;
  locataire_id: string;
  nomLocataire?: string;
  nom_locataire?: string;
  prenom_locataire?: string;
  email_locataire?: string;
  telephone_locataire?: string;
  // Champs déjà fournis par le locataire dans le formulaire de candidature
  // (renvoyés tels quels par /api/admin/candidatures via `c.*`)
  profession?: string;
  age?: number;
  occupants?: string;
  duree?: string | number;
  date_amenagement?: string;
}

interface OngletContratsProps {
  user: User;
  biens: Bien[];
  setBiens?: React.Dispatch<React.SetStateAction<Bien[]>>;
  candidatureEnAttente?: CandidatureAcceptee | null;
  onCandidatureTraitee?: () => void;
}

export const OngletContrats = ({ user, biens, setBiens, candidatureEnAttente, onCandidatureTraitee }: OngletContratsProps) => {
  const [contrats, setContrats] = useState<ContratBail[]>([]);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState<string | null>(null);
  const [contratOuvert, setContratOuvert] = useState<string | null>(null);

  // Champs éditables du brouillon (montant/durée/date). Le brouillon
  // lui-même (candidatureEnAttente) vient du parent en prop.
  const [champDraft, setChampDraft] = useState({
    montant_loyer: '',
    duree_mois: '12',
    date_debut: new Date().toISOString().split('T')[0],
  });
  const [validationEnCours, setValidationEnCours] = useState(false);
  const [partageEnCours, setPartageEnCours] = useState<string | null>(null);

  // États pour la modale de modification
  const [modaleModifOuverte, setModaleModifOuverte] = useState(false);
  const [contratEnModif, setContratEnModif] = useState<ContratBail | null>(null);
  const [champModif, setChampModif] = useState({
    adresse: '',
    montant_loyer: '',
    duree_mois: '',
    date_debut: '',
  });

  // États pour la modale de confirmation de suppression
  const [modaleSuppOuverte, setModaleSuppOuverte] = useState(false);
  const [idContratASupprimer, setIdContratASupprimer] = useState<string | null>(null);

  // ────────────────────────────────────────────────
  // CHARGEMENT DES CONTRATS DEPUIS LA BASE (plus de localStorage)
  // ────────────────────────────────────────────────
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
      setErreur("Impossible de charger les contrats depuis le serveur.");
    } finally {
      setChargement(false);
    }
  }, []);

  useEffect(() => {
    chargerContrats();
  }, [chargerContrats]);

  // Réinitialise le formulaire du brouillon dès qu'une nouvelle candidature
  // acceptée arrive depuis le parent (Dashboard). On reprend directement ce
  // que le locataire a déjà renseigné dans son formulaire de candidature
  // (durée souhaitée, date d'emménagement) plutôt que de tout redemander.
  useEffect(() => {
    if (!candidatureEnAttente) return;
    const bien = biens.find(b => String(b.id) === String(candidatureEnAttente.bien_id));

    // "duree" peut être un nombre (12) ou une chaîne ("12 mois", "1 an", ...)
    let dureeMoisExtraite = 12;
    if (candidatureEnAttente.duree !== undefined && candidatureEnAttente.duree !== null) {
      const brut = String(candidatureEnAttente.duree);
      const match = brut.match(/\d+/);
      if (match) {
        const nombre = parseInt(match[0], 10);
        // Si la chaîne mentionne "an"/"année" sans "mois", on convertit en mois
        const enAnnees = /an(?!s? de)|année/i.test(brut) && !/mois/i.test(brut);
        dureeMoisExtraite = enAnnees ? nombre * 12 : nombre;
      }
    }

    setChampDraft({
      montant_loyer: bien?.loyer ? String(bien.loyer) : '',
      duree_mois: String(dureeMoisExtraite || 12),
      date_debut: candidatureEnAttente.date_amenagement || dateParDefautDansUneSemaine(),
    });
    setContratOuvert(null);
  }, [candidatureEnAttente, biens]);

  const getDetailsBien = (idBien: string): Bien => {
    return biens.find(b => b.id === idBien) || {
      id: '',
      nom: "Propriété",
      adresse: "Adresse non spécifiée",
      type: "Logement",
      loyer: '',
      description: '',
      url_image: '',
      statut: 'Disponible',
      nomProprietaire: "",
      prenomProprietaire: "",
      emailProprietaire: ""
    };
  };

  const formaterDateFr = (dateString: string) => {
    if (!dateString) return "...";
    const date = new Date(dateString);
    return date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
  };

  const toggleContrat = (idContrat: string) => {
    setContratOuvert(contratOuvert === idContrat ? null : idContrat);
  };

  // ────────────────────────────────────────────────
  // TÉLÉCHARGEMENT via Blob / a[href] (inchangé)
  // ────────────────────────────────────────────────
  const handleTelechargerPDF = (
    idContrat: string,
    titreContrat: string,
    contenu: string
  ) => {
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

  // ────────────────────────────────────────────────
  // SUPPRESSION en base + remise du bien en "Disponible"
  // ────────────────────────────────────────────────
  const demanderSuppression = (idContrat: string) => {
    setIdContratASupprimer(idContrat);
    setModaleSuppOuverte(true);
  };

  const confirmerSuppression = async () => {
    if (!idContratASupprimer) return;
    const contrat = contrats.find(c => c.id_contrat === idContratASupprimer);

    try {
      const res = await fetch(`${API_BASE}/contrat-bail/${idContratASupprimer}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      if (!res.ok) throw new Error(`Erreur ${res.status}`);

      if (contrat && setBiens) {
        setBiens(prev => prev.map(b => (b.id === contrat.id_bien ? { ...b, statut: 'Disponible' } : b)));
        fetch(`${API_BASE}/biens/${contrat.id_bien}`, {
          method: 'PUT',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ statut: 'Disponible' }),
        }).catch(err => console.error('Erreur mise à jour statut bien:', err));
      }

      setContrats(prev => prev.filter(c => c.id_contrat !== idContratASupprimer));
      if (contratOuvert === idContratASupprimer) setContratOuvert(null);
    } catch (err) {
      console.error('Erreur suppression contrat:', err);
      alert("La suppression a échoué. Veuillez réessayer.");
    } finally {
      setModaleSuppOuverte(false);
      setIdContratASupprimer(null);
    }
  };

  // ────────────────────────────────────────────────
  // MODIFICATION en base (propriétaire uniquement)
  // ────────────────────────────────────────────────
  const ouvrirModification = (contrat: ContratBail) => {
    const bien = getDetailsBien(contrat.id_bien);
    setContratEnModif(contrat);
    setChampModif({
      adresse: bien.adresse,
      montant_loyer: String(contrat.montant_loyer),
      duree_mois: String(contrat.duree_mois),
      date_debut: contrat.date_debut,
    });
    setModaleModifOuverte(true);
  };

  const sauvegarderModification = async () => {
    if (!contratEnModif) return;

    const corps = {
      montant_loyer: Number(champModif.montant_loyer),
      duree_mois: Number(champModif.duree_mois),
      date_debut: champModif.date_debut,
    };

    try {
      const res = await fetch(`${API_BASE}/contrat-bail/${contratEnModif.id_contrat}`, {
        method: 'PUT',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(corps),
      });
      if (!res.ok) throw new Error(`Erreur ${res.status}`);

      setContrats(prev =>
        prev.map(c => (c.id_contrat === contratEnModif.id_contrat ? { ...c, ...corps } : c))
      );

      if (setBiens) {
        setBiens(prev =>
          prev.map(b => (b.id === contratEnModif.id_bien ? { ...b, adresse: champModif.adresse } : b))
        );
        fetch(`${API_BASE}/biens/${contratEnModif.id_bien}`, {
          method: 'PUT',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ adresse: champModif.adresse }),
        }).catch(err => console.error('Erreur mise à jour adresse bien:', err));
      }

      setModaleModifOuverte(false);
      setContratEnModif(null);
    } catch (err) {
      console.error('Erreur modification contrat:', err);
      alert("La modification a échoué. Veuillez réessayer.");
    }
  };

  // ────────────────────────────────────────────────
  // VALIDATION / ANNULATION du brouillon issu du KYC
  // ────────────────────────────────────────────────
  const validerCandidature = async () => {
    if (!candidatureEnAttente) return;
    if (!champDraft.montant_loyer || Number(champDraft.montant_loyer) <= 0) {
      alert("Merci de renseigner un loyer valide avant de valider le contrat.");
      return;
    }

    setValidationEnCours(true);
    try {
     
      const res = await fetch(
        `${API_BASE}/traiter-candidature-et-generer-contrat/${candidatureEnAttente.id}`,
        {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            statut: 'ACCEPTE',
            date_debut: champDraft.date_debut,
            duree_mois: Number(champDraft.duree_mois),
            montant_loyer: Number(champDraft.montant_loyer),
            id_locataire: candidatureEnAttente.locataire_id,
            id_bien: candidatureEnAttente.bien_id,
          }),
        }
      );
      if (!res.ok) throw new Error(`Erreur ${res.status}`);

      if (setBiens) {
        setBiens(prev =>
          prev.map(b => (b.id === candidatureEnAttente.bien_id ? { ...b, statut: 'Loué' } : b))
        );
      }

      onCandidatureTraitee?.();
      await chargerContrats();
    } catch (err) {
      console.error('Erreur validation contrat:', err);
      alert("La création du contrat a échoué. Veuillez réessayer.");
    } finally {
      setValidationEnCours(false);
    }
  };

  const annulerCandidature = () => {
    onCandidatureTraitee?.();
  };

  // ────────────────────────────────────────────────
  // PARTAGE : envoie une notification au locataire pour l'informer
  // que son contrat est disponible (le contrat lui-même est déjà
  // visible dans son espace via SectionContrat, qui matche par email).
  // ────────────────────────────────────────────────
  const partagerContrat = async (idContrat: string) => {
    setPartageEnCours(idContrat);
    try {
      const res = await fetch(`${API_BASE}/contrat-bail/${idContrat}/partager`, {
        method: 'POST',
        credentials: 'include',
      });
      if (!res.ok) throw new Error(`Erreur ${res.status}`);
      alert("Le contrat a été partagé : le locataire a reçu une notification.");
    } catch (err) {
      console.error('Erreur partage contrat:', err);
      alert("Le partage du contrat a échoué. Veuillez réessayer.");
    } finally {
      setPartageEnCours(null);
    }
  };

  const estProprietaire = user.role === 'PROPRIETAIRE';

  if (!user || !user.nom || !user.prenom) {
    return (
      <div style={{ padding: 40, color: 'rgba(255,255,255,0.4)', textAlign: 'center', fontFamily: "'Jost', sans-serif" }}>
        <i className="ti ti-loader animate-spin" style={{ marginRight: 8, color: '#D4A017' }} />
        Synchronisation sécurisée du profil Hom...
      </div>
    );
  }

  const bienDraft = candidatureEnAttente ? getDetailsBien(candidatureEnAttente.bien_id) : null;
  const nomLocataireDraft = candidatureEnAttente
    ? candidatureEnAttente.nomLocataire ||
      `${candidatureEnAttente.prenom_locataire ?? ''} ${candidatureEnAttente.nom_locataire ?? ''}`.trim() ||
      `Locataire #${candidatureEnAttente.locataire_id}`
    : '';

  return (
    <>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }} className="no-print">
        <style>{`
          @media print {
            body * { visibility: hidden; background: #fff !important; color: #000 !important; }
            .printable-contract, .printable-contract * { visibility: visible; }
            .printable-contract { position: absolute; left: 0; top: 0; width: 100%; padding: 40px !important; border: none !important; box-shadow: none !important; }
            .no-print { display: none !important; }
          }
          .btn-action:hover { opacity: 0.85; transform: translateY(-1px); }
          .btn-action { transition: all 0.15s ease; }
        `}</style>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <h3 style={{ color: '#fff', margin: 0, fontSize: 18, fontWeight: 600, fontFamily: "'Jost', sans-serif" }}>
            <i className="ti ti-file-text" style={{ marginRight: 8, color: '#D4A017' }} />
            Mes Documents Contractuels ({contrats.length})
          </h3>
        </div>

        {/* ──────────────────────────────────────── */}
        {/* BROUILLON — candidature acceptée en attente de validation */}
        {/* ──────────────────────────────────────── */}
        {candidatureEnAttente && bienDraft && (
          <div style={{
            background: 'rgba(212,160,23,0.06)',
            border: '1px solid #D4A017',
            borderRadius: 12,
            padding: 20,
            fontFamily: "'Jost', sans-serif"
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
              <i className="ti ti-clock-hour-4" style={{ color: '#D4A017', fontSize: 18 }} />
              <span style={{ color: '#D4A017', fontWeight: 700, fontSize: 13, textTransform: 'uppercase', letterSpacing: 0.5 }}>
                Candidature acceptée — Contrat à valider
              </span>
            </div>

            <div style={{ color: 'rgba(255,255,255,0.7)', fontSize: 13, marginBottom: 12 }}>
              <strong style={{ color: '#fff' }}>{nomLocataireDraft}</strong> pour le bien{' '}
              <strong style={{ color: '#fff' }}>« {bienDraft.nom} »</strong> — {bienDraft.adresse}
            </div>

            {(candidatureEnAttente.profession || candidatureEnAttente.age || candidatureEnAttente.occupants) && (
              <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap', marginBottom: 16, fontSize: 12, color: 'rgba(255,255,255,0.5)' }}>
                {candidatureEnAttente.profession && (
                  <span><i className="ti ti-briefcase" style={{ marginRight: 5, color: '#D4A017' }} />{candidatureEnAttente.profession}</span>
                )}
                {candidatureEnAttente.age && (
                  <span><i className="ti ti-cake" style={{ marginRight: 5, color: '#D4A017' }} />{candidatureEnAttente.age} ans</span>
                )}
                {candidatureEnAttente.occupants && (
                  <span><i className="ti ti-users" style={{ marginRight: 5, color: '#D4A017' }} />{candidatureEnAttente.occupants} occupant(s)</span>
                )}
              </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, marginBottom: 18 }}>
              <div>
                <label style={{ display: 'block', fontSize: 11, color: 'rgba(255,255,255,0.45)', marginBottom: 6, fontWeight: 600, textTransform: 'uppercase' }}>
                  Loyer mensuel (FCFA)
                </label>
                <input
                  type="number"
                  value={champDraft.montant_loyer}
                  onChange={e => setChampDraft(prev => ({ ...prev, montant_loyer: e.target.value }))}
                  style={{ width: '100%', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(212,160,23,0.25)', borderRadius: 7, color: '#fff', padding: '9px 12px', fontSize: 13, boxSizing: 'border-box', colorScheme: 'dark' }}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 11, color: 'rgba(255,255,255,0.45)', marginBottom: 6, fontWeight: 600, textTransform: 'uppercase' }}>
                  Durée (mois)
                </label>
                <input
                  type="number"
                  value={champDraft.duree_mois}
                  onChange={e => setChampDraft(prev => ({ ...prev, duree_mois: e.target.value }))}
                  style={{ width: '100%', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(212,160,23,0.25)', borderRadius: 7, color: '#fff', padding: '9px 12px', fontSize: 13, boxSizing: 'border-box', colorScheme: 'dark' }}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 11, color: 'rgba(255,255,255,0.45)', marginBottom: 6, fontWeight: 600, textTransform: 'uppercase' }}>
                  Date d'entrée
                </label>
                <input
                  type="date"
                  value={champDraft.date_debut}
                  onChange={e => setChampDraft(prev => ({ ...prev, date_debut: e.target.value }))}
                  style={{ width: '100%', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(212,160,23,0.25)', borderRadius: 7, color: '#fff', padding: '9px 12px', fontSize: 13, boxSizing: 'border-box', colorScheme: 'dark' }}
                />
              </div>
            </div>

            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
              <button
                onClick={annulerCandidature}
                disabled={validationEnCours}
                style={{ background: 'rgba(255,255,255,0.06)', color: 'rgba(255,255,255,0.6)', border: '1px solid rgba(255,255,255,0.1)', padding: '8px 18px', borderRadius: 7, cursor: 'pointer', fontSize: 13, fontWeight: 500 }}
              >
                Annuler
              </button>
              <button
                onClick={validerCandidature}
                disabled={validationEnCours}
                style={{ background: '#D4A017', color: '#080e1a', border: 'none', padding: '8px 20px', borderRadius: 7, cursor: 'pointer', fontSize: 13, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6, opacity: validationEnCours ? 0.6 : 1 }}
              >
                <i className="ti ti-check" /> {validationEnCours ? 'Création en cours...' : 'Valider et créer le contrat'}
              </button>
            </div>
          </div>
        )}

        {chargement ? (
          <div style={{ background: '#0b1324', border: '1px solid rgba(255,255,255,0.05)', borderRadius: 12, padding: 40, textAlign: 'center', color: 'rgba(255,255,255,0.4)', fontFamily: "'Jost', sans-serif" }}>
            <i className="ti ti-loader animate-spin" style={{ fontSize: 24, display: 'block', marginBottom: 10, color: '#D4A017' }} />
            Chargement des contrats...
          </div>
        ) : erreur ? (
          <div style={{ background: '#0b1324', border: '1px solid rgba(220,53,69,0.3)', borderRadius: 12, padding: 30, textAlign: 'center', color: '#e07070', fontFamily: "'Jost', sans-serif" }}>
            <i className="ti ti-alert-triangle" style={{ fontSize: 24, display: 'block', marginBottom: 10 }} />
            {erreur}
            <div style={{ marginTop: 14 }}>
              <button onClick={chargerContrats} style={{ background: 'rgba(212,160,23,0.12)', color: '#D4A017', border: '1px solid rgba(212,160,23,0.35)', padding: '6px 16px', borderRadius: 6, cursor: 'pointer', fontSize: 12, fontWeight: 600 }}>
                Réessayer
              </button>
            </div>
          </div>
        ) : contrats.length === 0 ? (
          <div style={{ background: '#0b1324', border: '1px solid rgba(255,255,255,0.05)', borderRadius: 12, padding: 40, textAlign: 'center', color: 'rgba(255,255,255,0.4)', fontFamily: "'Jost', sans-serif" }}>
            <i className="ti ti-folder-off" style={{ fontSize: 32, display: 'block', marginBottom: 12, color: 'rgba(255,255,255,0.2)' }} />
            Aucun contrat de bail actif généré pour le moment.
          </div>
        ) : (
          contrats.map((contrat) => {
            const bien = getDetailsBien(contrat.id_bien);
            const estOuvert = contratOuvert === contrat.id_contrat;

            const pNom = estProprietaire ? user.nom : (bien.nomProprietaire || contrat.nom_proprietaire);
            const pPrenom = estProprietaire ? user.prenom : (bien.prenomProprietaire || contrat.prenom_proprietaire);
            const pEmail = estProprietaire ? user.email : (bien.emailProprietaire || contrat.email_proprietaire);

            const lNom = user.role === 'LOCATAIRE' ? user.nom : contrat.nom_locataire;
            const lPrenom = user.role === 'LOCATAIRE' ? user.prenom : contrat.prenom_locataire;
            const lEmail = user.role === 'LOCATAIRE' ? user.email : contrat.email_locataire;

            const nomCompletProprio = `${pPrenom} ${pNom}`;
            const nomCompletLocataire = `${lPrenom} ${lNom}`;
            const titreExactContrat = `contrat ${bien.nom} entre ${nomCompletProprio} et ${nomCompletLocataire}`;

            const contenuContrat = `
              <div class="header">
                <h1>CONTRAT DE BAIL À USAGE D'HABITATION</h1>
                <span class="subtitle">Document Officiel Hom — ${contrat.id_contrat}</span>
              </div>
              <h2>CONVENU ENTRE LES SOUSSIGNÉS :</h2>
              <p><strong>1. Le Bailleur (Propriétaire) :</strong> M./Mme <strong>${nomCompletProprio}</strong>, titulaire des droits sur le bien, joignable à l'adresse email ${pEmail}.</p>
              <p><strong>2. Le Preneur (Locataire) :</strong> M./Mme <strong>${nomCompletLocataire}</strong>, titulaire du compte Hom associé à l'adresse email ${lEmail}.</p>
              <h2>ARTICLE 1 : OBJET &amp; DESIGNATION</h2>
              <p>Le Bailleur donne à bail au Preneur, qui l'accepte, le local de type <strong>${bien.type}</strong> sous le nom commercial de <strong>« ${bien.nom} »</strong>, situé à l'adresse : ${bien.adresse}.</p>
              <h2>ARTICLE 2 : DURÉE DU CONTRAT</h2>
              <p>Le présent bail est conclu pour une durée ferme et déterminée de <strong>${contrat.duree_mois} mois</strong>. Il prendra effet à la date du <strong>${formaterDateFr(contrat.date_debut)}</strong>.</p>
              <h2>ARTICLE 3 : LOYER</h2>
              <p>Le loyer mensuel est fixé à la somme de <strong>${contrat.montant_loyer.toLocaleString()} FCFA / Mois</strong>. Le versement s'effectuera à date échue sur l'application Hom.</p>
              <div class="signatures">
                <div class="sig-block">
                  <span class="sig-label">Signature du Bailleur (${pNom}) :</span>
                  <span class="sig-badge">🔒 Validé par signature électronique Propriétaire</span>
                </div>
                <div class="sig-block" style="text-align:right">
                  <span class="sig-label">Signature du Preneur (${lNom}) :</span>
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
                  fontFamily: "'Jost', sans-serif"
                }}
              >
                <div
                  style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' }}
                  onClick={() => toggleContrat(contrat.id_contrat)}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <i className={`ti ti-chevron-${estOuvert ? 'up' : 'down'}`} style={{ color: estOuvert ? '#D4A017' : 'rgba(255,255,255,0.3)', fontSize: 16 }} />
                    <div>
                      <span style={{ fontSize: 13, fontWeight: 500, color: '#fff', textTransform: 'lowercase', fontFamily: 'monospace' }}>
                        {titreExactContrat}.pdf
                      </span>
                      <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.3)', marginTop: 4 }}>
                        Réf: {contrat.id_contrat} • Loyer : {contrat.montant_loyer.toLocaleString()} FCFA
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }} onClick={e => e.stopPropagation()}>
                    {estProprietaire && (
                      <button
                        className="btn-action"
                        onClick={() => ouvrirModification(contrat)}
                        style={{ background: 'rgba(212,160,23,0.12)', color: '#D4A017', border: '1px solid rgba(212,160,23,0.35)', padding: '5px 12px', borderRadius: 6, fontWeight: 600, cursor: 'pointer', fontSize: 11, display: 'flex', alignItems: 'center', gap: 5, fontFamily: "'Jost', sans-serif" }}
                      >
                        <i className="ti ti-pencil" style={{ fontSize: 13 }} /> Modifier
                      </button>
                    )}

                    {estProprietaire && (
                      <button
                        className="btn-action"
                        onClick={() => demanderSuppression(contrat.id_contrat)}
                        style={{ background: 'rgba(220,53,69,0.1)', color: '#e07070', border: '1px solid rgba(220,53,69,0.3)', padding: '5px 12px', borderRadius: 6, fontWeight: 600, cursor: 'pointer', fontSize: 11, display: 'flex', alignItems: 'center', gap: 5, fontFamily: "'Jost', sans-serif" }}
                      >
                        <i className="ti ti-trash" style={{ fontSize: 13 }} /> Supprimer
                      </button>
                    )}

                    <span style={{ background: 'rgba(29,158,117,0.15)', color: '#5DCAA5', padding: '4px 10px', borderRadius: 6, fontSize: 11, fontWeight: 500 }}>
                      ✓ Bail Validé
                    </span>
                  </div>
                </div>

                {estOuvert && (
                  <div style={{ marginTop: 20, paddingTop: 20, borderTop: '1px solid rgba(255,255,255,0.06)' }} onClick={(e) => e.stopPropagation()}>
                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginBottom: 16 }}>
                      {estProprietaire && (
                        <button
                          className="btn-action"
                          onClick={() => partagerContrat(contrat.id_contrat)}
                          disabled={partageEnCours === contrat.id_contrat}
                          style={{ background: 'rgba(93,202,165,0.12)', color: '#5DCAA5', border: '1px solid rgba(93,202,165,0.35)', padding: '8px 16px', borderRadius: 6, fontWeight: 600, cursor: 'pointer', fontSize: 12, display: 'flex', alignItems: 'center', gap: 6, fontFamily: "'Jost', sans-serif", opacity: partageEnCours === contrat.id_contrat ? 0.6 : 1 }}
                        >
                          <i className="ti ti-send" style={{ fontSize: 16 }} /> {partageEnCours === contrat.id_contrat ? 'Envoi...' : 'Partager avec le locataire'}
                        </button>
                      )}
                      <button
                        className="btn-action"
                        onClick={() => handleTelechargerPDF(contrat.id_contrat, titreExactContrat, contenuContrat)}
                        style={{ background: '#D4A017', color: '#080e1a', border: 'none', padding: '8px 16px', borderRadius: 6, fontWeight: 600, cursor: 'pointer', fontSize: 12, display: 'flex', alignItems: 'center', gap: 6, fontFamily: "'Jost', sans-serif" }}
                      >
                        <i className="ti ti-download" style={{ fontSize: 16 }} /> Télécharger le contrat
                      </button>
                    </div>

                    <div className="printable-contract" style={{ background: '#fff', color: '#1a1a1a', borderRadius: 8, padding: '45px 35px', fontFamily: 'serif', lineHeight: '1.6', border: '1px solid #e0e0e0' }}>
                      <div style={{ textAlign: 'center', marginBottom: 35, borderBottom: '2px solid #1a1a1a', paddingBottom: 15 }}>
                        <h1 style={{ fontSize: 18, textTransform: 'uppercase', margin: '0 0 6px 0', fontWeight: 'bold' }}>
                          CONTRAT DE BAIL À USAGE D'HABITATION
                        </h1>
                        <span style={{ fontSize: 11, fontFamily: 'sans-serif', color: '#555', fontStyle: 'italic', textTransform: 'lowercase' }}>
                          Document Officiel Hom - {contrat.id_contrat}
                        </span>
                      </div>

                      <div style={{ marginBottom: 25 }}>
                        <h2 style={{ fontSize: 13, textTransform: 'uppercase', borderBottom: '1px solid #ccc', paddingBottom: 4, marginBottom: 12, fontFamily: 'sans-serif', fontWeight: 'bold' }}>
                          CONVENU ENTRE LES SOUSSIGNÉS :
                        </h2>
                        <p style={{ margin: '0 0 10px 0', fontSize: 14 }}>
                          <strong>1. Le Bailleur (Propriétaire) :</strong> M./Mme <strong>{nomCompletProprio}</strong>, titulaire des droits sur le bien, joignable à l'adresse email {pEmail}.
                        </p>
                        <p style={{ margin: '0 0 10px 0', fontSize: 14 }}>
                          <strong>2. Le Preneur (Locataire) :</strong> M./Mme <strong>{nomCompletLocataire}</strong>, titulaire du compte Hom associé à l'adresse email {lEmail}.
                        </p>
                      </div>

                      <div style={{ marginBottom: 25 }}>
                        <h2 style={{ fontSize: 13, textTransform: 'uppercase', borderBottom: '1px solid #ccc', paddingBottom: 4, marginBottom: 12, fontFamily: 'sans-serif', fontWeight: 'bold' }}>
                          ARTICLE 1 : OBJET & DESIGNATION
                        </h2>
                        <p style={{ margin: 0, fontSize: 14, textAlign: 'justify' }}>
                          Le Bailleur donne à bail au Preneur, qui l'accepte, le local de type <strong>{bien.type}</strong> sous le nom commercial de <strong>« {bien.nom} »</strong>, situé à l'adresse : {bien.adresse}.
                        </p>
                      </div>

                      <div style={{ marginBottom: 25 }}>
                        <h2 style={{ fontSize: 13, textTransform: 'uppercase', borderBottom: '1px solid #ccc', paddingBottom: 4, marginBottom: 12, fontFamily: 'sans-serif', fontWeight: 'bold' }}>
                          ARTICLE 2 : DURÉE DU CONTRAT
                        </h2>
                        <p style={{ margin: 0, fontSize: 14, textAlign: 'justify' }}>
                          Le présent bail est conclu pour une durée ferme et déterminée de <strong>{contrat.duree_mois} mois</strong>. Il prendra effet à la date du <strong>{formaterDateFr(contrat.date_debut)}</strong>.
                        </p>
                      </div>

                      <div style={{ marginBottom: 35 }}>
                        <h2 style={{ fontSize: 13, textTransform: 'uppercase', borderBottom: '1px solid #ccc', paddingBottom: 4, marginBottom: 12, fontFamily: 'sans-serif', fontWeight: 'bold' }}>
                          ARTICLE 3 : LOYER
                        </h2>
                        <p style={{ margin: 0, fontSize: 14, textAlign: 'justify' }}>
                          Le loyer mensuel est fixé à la somme de <strong>{contrat.montant_loyer.toLocaleString()} FCFA / Mois</strong>. Le versement s'effectuera à date échue sur l'application Hom.
                        </p>
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 40, marginTop: 40, paddingTop: 16, borderTop: '1px dashed #ccc' }}>
                        <div>
                          <span style={{ fontSize: 12, fontFamily: 'sans-serif', fontWeight: 'bold', display: 'block', marginBottom: 30 }}>Signature du Bailleur ({pNom}) :</span>
                          <div style={{ fontSize: 10, fontFamily: 'sans-serif', color: '#1d9e75', border: '1px solid #5DCAA5', padding: '5px 10px', borderRadius: 4, display: 'inline-block', background: 'rgba(29,158,117,0.05)' }}>
                            🔒 Validé par signature électronique Propriétaire
                          </div>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                          <span style={{ fontSize: 12, fontFamily: 'sans-serif', fontWeight: 'bold', display: 'block', marginBottom: 30 }}>Signature du Preneur ({lNom}) :</span>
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
          })
        )}
      </div>

      {/* MODALE CONFIRMATION SUPPRESSION */}
      {modaleSuppOuverte && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(8,14,26,0.85)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', backdropFilter: 'blur(4px)', fontFamily: "'Jost', sans-serif" }}>
          <div style={{ background: '#0f1a2e', border: '1px solid rgba(220,53,69,0.3)', borderRadius: 14, padding: '32px 28px', maxWidth: 400, width: '90%', boxShadow: '0 20px 60px rgba(0,0,0,0.5)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
              <i className="ti ti-alert-triangle" style={{ fontSize: 24, color: '#e07070' }} />
              <h3 style={{ color: '#fff', margin: 0, fontSize: 16, fontWeight: 700 }}>Supprimer le contrat ?</h3>
            </div>
            <p style={{ color: 'rgba(255,255,255,0.55)', fontSize: 13, lineHeight: 1.6, margin: '0 0 24px 0' }}>
              Cette action est irréversible. Le contrat sera définitivement supprimé de la base et le bien associé repassera automatiquement au statut <strong style={{ color: '#5DCAA5' }}>Disponible</strong>.
            </p>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
              <button onClick={() => { setModaleSuppOuverte(false); setIdContratASupprimer(null); }} style={{ background: 'rgba(255,255,255,0.06)', color: 'rgba(255,255,255,0.6)', border: '1px solid rgba(255,255,255,0.1)', padding: '8px 18px', borderRadius: 7, cursor: 'pointer', fontSize: 13, fontWeight: 500, fontFamily: "'Jost', sans-serif" }}>
                Annuler
              </button>
              <button onClick={confirmerSuppression} style={{ background: 'rgba(220,53,69,0.85)', color: '#fff', border: 'none', padding: '8px 18px', borderRadius: 7, cursor: 'pointer', fontSize: 13, fontWeight: 700, fontFamily: "'Jost', sans-serif", display: 'flex', alignItems: 'center', gap: 6 }}>
                <i className="ti ti-trash" /> Supprimer définitivement
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODALE MODIFICATION (Propriétaire only) */}
      {modaleModifOuverte && contratEnModif && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(8,14,26,0.85)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', backdropFilter: 'blur(4px)', fontFamily: "'Jost', sans-serif" }}>
          <div style={{ background: '#0f1a2e', border: '1px solid rgba(212,160,23,0.3)', borderRadius: 14, padding: '32px 28px', maxWidth: 520, width: '92%', boxShadow: '0 20px 60px rgba(0,0,0,0.5)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}>
              <i className="ti ti-pencil" style={{ fontSize: 22, color: '#D4A017' }} />
              <h3 style={{ color: '#fff', margin: 0, fontSize: 16, fontWeight: 700 }}>Modifier le contrat</h3>
            </div>

            <div style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 10, padding: 16, marginBottom: 24, maxHeight: 220, overflowY: 'auto' }}>
              <div style={{ color: 'rgba(255,255,255,0.3)', fontSize: 10, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 10, fontFamily: 'monospace' }}>
                Aperçu du contrat — Réf. {contratEnModif.id_contrat}
              </div>
              {[
                { label: 'Bien', val: getDetailsBien(contratEnModif.id_bien).nom },
                { label: 'Propriétaire', val: `${contratEnModif.prenom_proprietaire} ${contratEnModif.nom_proprietaire}` },
                { label: 'Locataire', val: `${contratEnModif.prenom_locataire} ${contratEnModif.nom_locataire}` },
                { label: 'Email locataire', val: contratEnModif.email_locataire },
                { label: 'Type', val: getDetailsBien(contratEnModif.id_bien).type },
              ].map(({ label, val }) => (
                <div key={label} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: 'rgba(255,255,255,0.5)', marginBottom: 5 }}>
                  <span style={{ color: 'rgba(255,255,255,0.3)' }}>{label} :</span>
                  <span style={{ color: 'rgba(255,255,255,0.7)', textAlign: 'right' }}>{val}</span>
                </div>
              ))}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {[
                { key: 'adresse', label: 'Adresse du bien', type: 'text', placeholder: "Ex: 12 Rue Blaise Diagne, Dakar" },
                { key: 'montant_loyer', label: 'Loyer mensuel (FCFA)', type: 'number', placeholder: "Ex: 150000" },
                { key: 'duree_mois', label: 'Durée du bail (mois)', type: 'number', placeholder: "Ex: 12" },
                { key: 'date_debut', label: "Date d'entrée du locataire", type: 'date', placeholder: '' },
              ].map(({ key, label, type, placeholder }) => (
                <div key={key}>
                  <label style={{ display: 'block', fontSize: 11, color: 'rgba(255,255,255,0.45)', marginBottom: 6, fontWeight: 600, textTransform: 'uppercase', letterSpacing: 0.5 }}>
                    {label}
                  </label>
                  <input
                    type={type}
                    value={(champModif as any)[key]}
                    placeholder={placeholder}
                    onChange={e => setChampModif(prev => ({ ...prev, [key]: e.target.value }))}
                    style={{ width: '100%', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(212,160,23,0.25)', borderRadius: 7, color: '#fff', padding: '9px 12px', fontSize: 13, fontFamily: "'Jost', sans-serif", outline: 'none', boxSizing: 'border-box', colorScheme: 'dark' }}
                  />
                </div>
              ))}
            </div>

            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 24 }}>
              <button onClick={() => { setModaleModifOuverte(false); setContratEnModif(null); }} style={{ background: 'rgba(255,255,255,0.06)', color: 'rgba(255,255,255,0.6)', border: '1px solid rgba(255,255,255,0.1)', padding: '8px 18px', borderRadius: 7, cursor: 'pointer', fontSize: 13, fontWeight: 500, fontFamily: "'Jost', sans-serif" }}>
                Annuler
              </button>
              <button onClick={sauvegarderModification} style={{ background: '#D4A017', color: '#080e1a', border: 'none', padding: '8px 20px', borderRadius: 7, cursor: 'pointer', fontSize: 13, fontWeight: 700, fontFamily: "'Jost', sans-serif", display: 'flex', alignItems: 'center', gap: 6 }}>
                <i className="ti ti-check" /> Enregistrer les modifications
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default OngletContrats;
