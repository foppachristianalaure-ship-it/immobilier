import React, { useState, useEffect } from 'react';
import type { User } from './dashboard';
import FormulaireCandidature from './FormulaireCandidature';
import { SectionAccueil } from '@/pages/sections/SectionAccueil';
import { SectionCatalogue } from '@/pages/sections/SectionCatalogue';
import { SectionMesCandidatures } from '@/pages/sections/SectionMesCandidatures';
import { SectionContrat } from '@/pages/sections/SectionContrat';
import OngletNotifications from '@/components/OngletNotifications';
import OngletDocuments from '@/pages/onglets/OngletDocuments';
import OngletMessages from './onglets/OngletMessages';
import SectionPaiement from './sections/SectionPaiement';
import Parametres from '@/components/Parametres';
import { useTheme } from '@/context/ThemeContext';
import { creerStyles } from '@/styles/homStyles';
import SectionQuittance from './sections/SectionQuittance';
import SectionReclamations from './sections/SectionReclamations';
// Types centralisés pour éviter les conflits
export interface Bien { id: string; nom: string; adresse: string; loyer: string; type: string; description: string; url_image?: string; statut: string; }
export interface Candidature {
  id: number;
  bien_id: string;
  locataire_id: number;
  date_postulation?: string;
  statut: 'En attente' | 'Accepté' | 'Refusé';
  profession: string;
  age: number;
  occupants: number;
  duree: number;
  date_amenagement?: string;

  idBien?: string;
  idLocataire?: number;
}
export interface Contrat { idContrat: string; idBien: string; idLocataire: number; dateDebut: string; dureeMois: number; statut: string; }

type Tab = 'accueil' | 'catalogue' | 'candidatures' | 'contrat' | 'paiements' |'quittance' | 'reclamations' | 'messages' | 'notifications' | 'documents' | 'parametres';
type Styles = Record<string, React.CSSProperties>;

interface Props { user: User; }

const NavItem = ({ tab, icon, label, activeTab, setActiveTab, styles }: {
  tab: Tab; icon: string; label: string; activeTab: Tab; setActiveTab: (tab: Tab) => void; styles: Styles;
}) => (
  <div className="hom-nav-item" style={{ ...styles.navItem, ...(activeTab === tab ? styles.navItemActive : {}) }} onClick={() => setActiveTab(tab)}>
    <i className={`ti ${icon}`} style={{ fontSize: 15 }} aria-hidden="true" /> {label}
  </div>
);

const Placeholder = ({ icon, title, desc, styles }: { icon: string; title: string; desc: string; styles: Styles }) => (
  <div style={styles.panel}>
    <div style={{ padding: '60px 0', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      <i className={`ti ${icon}`} style={{ fontSize: 38, color: 'rgba(212,160,23,0.3)' }} aria-hidden="true" />
      <p style={{ fontSize: 14, color: styles.statSub.color as string, textAlign: 'center', lineHeight: 1.6, maxWidth: 340, marginTop: 10 }}>
        <strong style={{ color: styles.panelTitle.color as string, display: 'block', marginBottom: 6 }}>{title}</strong>
        {desc}
      </p>
    </div>
  </div>
);

const DashboardLocataire = ({ user }: Props) => {
  const { theme } = useTheme();
  const s = creerStyles(theme);

  const [detailsUser, setDetailsUser] = useState<User>(user);
  const [activeTab, setActiveTab] = useState<Tab>('accueil');
  const [biensDisponibles, setBiensDisponibles] = useState<Bien[]>([]);
  const [mesCandidatures, setMesCandidatures] = useState<Candidature[]>([]);
  const [monContrat, setMonContrat] = useState<Contrat | null>(null);
  const [bienAssocie, setBienAssocie] = useState<Bien | null>(null);
  const [selectedBien, setSelectedBien] = useState<Bien | null>(null);
  const [notifNonLues, setNotifNonLues] = useState(0);

  const chargerNotifNonLues = React.useCallback(async () => {
    if (!detailsUser.id) return;
    try {
      const res = await fetch(`http://localhost:3001/api/notifications/${detailsUser.id}`);
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data)) {
        setNotifNonLues(data.filter((n: any) => n.statut === 'NON_LU').length);
      }
    } catch (err) {
      console.error('Erreur comptage notifications:', err);
    }
  }, [detailsUser.id]);

  // Chargement initial + rafraîchissement léger toutes les 30s (pour voir
  // arriver une notification sans avoir à changer d'onglet)
  useEffect(() => {
    chargerNotifNonLues();
    const intervalle = setInterval(chargerNotifNonLues, 30000);
    return () => clearInterval(intervalle);
  }, [chargerNotifNonLues]);

  // Dès qu'on quitte l'onglet Notifications (où le marquage "lu" vient de se
  // produire), on rafraîchit immédiatement le badge au lieu d'attendre le
  // prochain intervalle.
  useEffect(() => {
    if (activeTab !== 'notifications') chargerNotifNonLues();
  }, [activeTab, chargerNotifNonLues]);

  useEffect(() => {
    const chargerDonnees = async () => {
      try {
        // 1. Charger l'utilisateur
        const responseUsers = await fetch('http://localhost:3001/api/users');
        if (!responseUsers.ok) throw new Error("Erreur chargement utilisateurs");

        const tousLesUsers = await responseUsers.json();
        const utilisateurConnecte = tousLesUsers.find((u: any) => Number(u.id) === Number(user.id));

        if (utilisateurConnecte) {
          setDetailsUser(utilisateurConnecte);
        }

        // 2. Charger les candidatures
        const responseCands = await fetch(`http://localhost:3001/api/mes-candidatures-locataire/${user.id}`);
        if (responseCands.ok) {
          const data = await responseCands.json();
          setMesCandidatures(data);
        }

        // 3. Charger le catalogue des biens (comptage "biens disponibles" + onglet Catalogue)
        let biensCharges: Bien[] = [];
        const responseBiens = await fetch('http://localhost:3001/api/biens');
        if (responseBiens.ok) {
          biensCharges = await responseBiens.json();
          setBiensDisponibles(biensCharges);
        }

        // 4. Charger le contrat actif du locataire (comptage "contrat" + "loyer")
        const responseContrats = await fetch('http://localhost:3001/api/mes-contrats', { credentials: 'include' });
        if (responseContrats.ok) {
          const contrats = await responseContrats.json();
          const contratActif = contrats.find(
            (c: any) => c.statut === 'VALIDE' && Number(c.id_locataire) === Number(user.id)
          );

          if (contratActif) {
            setMonContrat({
              idContrat: contratActif.id_contrat,
              idBien: contratActif.id_bien,
              idLocataire: contratActif.id_locataire,
              dateDebut: contratActif.date_debut,
              dureeMois: contratActif.duree_mois,
              statut: contratActif.statut,
            });

            const bienTrouve = biensCharges.find(b => String(b.id) === String(contratActif.id_bien));
            if (bienTrouve) setBienAssocie(bienTrouve);
          }
        }

      } catch (error) {
        console.error("Problème de connexion au backend :", error);
      }
    };

    if (user.id) chargerDonnees();
  }, [user.id]);

  const handleOuvrirFormulaire = (bien: Bien) => {
    // On utilise c.bien_id (la clé réelle de votre BDD) au lieu de c.idBien
    const dejaPostule = mesCandidatures.some(c =>
      String(c.bien_id) === String(bien.id) &&
      Number(c.locataire_id) === Number(detailsUser.id)
    );

    if (dejaPostule) {
      alert("Vous avez déjà déposé une candidature pour ce logement !");
      return;
    }

    setSelectedBien(bien);
  };

  const chargerCandidatures = async () => {
    try {
      // Créez cette route GET dans votre app.js qui fait un SELECT * FROM candidature
      const res = await fetch(`http://localhost:3001/api/mes-candidatures-locataire/${detailsUser.id}`);
      const data = await res.json();
      setMesCandidatures(data);
    } catch (err) {
      console.error("Erreur chargement :", err);
    }
  };

  const handleValiderPostulation = async (criteres: any) => {
    if (!selectedBien) return;

    try {
      // Envoi au backend (votre route POST /api/postuler-direct)
      const response = await fetch('http://localhost:3001/api/postuler-direct', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...detailsUser, // nom, prenom, etc.
          ...criteres,
          bien_id: selectedBien.id,
          bien_nom: selectedBien.nom,
          proprietaire_id: 2 // Remplacez par l'ID réel du proprio si dispo
        })
      });

      if (response.ok) {
        alert("Candidature enregistrée avec succès !");
        setSelectedBien(null);
        // RECHARGER les candidatures depuis le serveur pour mettre à jour l'affichage
        chargerCandidatures();
      }
    } catch (err) {
      console.error("Erreur lors de la postulation :", err);
    }
  };

  const sections: Record<Tab, React.ReactNode> = {
    accueil: <SectionAccueil user={detailsUser} biensDisponiblesCount={biensDisponibles.length} mesCandidatures={mesCandidatures} monContrat={monContrat} bienAssocie={bienAssocie} tousLesBiens={biensDisponibles} setActiveTab={setActiveTab} styles={s} />,
    catalogue: <SectionCatalogue biensDisponibles={biensDisponibles} mesCandidatures={mesCandidatures as any} userId={detailsUser.id} onPostuler={handleOuvrirFormulaire} styles={s} />,
    candidatures: <SectionMesCandidatures mesCandidatures={mesCandidatures.filter(c => c.locataire_id === Number(detailsUser.id))} setMesCandidatures={setMesCandidatures} tousLesBiens={biensDisponibles} styles={s} />,
    contrat: <SectionContrat user={detailsUser} styles={s} />,
    paiements: <SectionPaiement user={detailsUser} />,
    quittance: <SectionQuittance user={detailsUser}/>,
    messages: <OngletMessages user={detailsUser} />,
    notifications: <OngletNotifications proprietaireId={Number(detailsUser.id)} onLu={chargerNotifNonLues} />,
    reclamations: <SectionReclamations user={detailsUser} />,
    documents: <OngletDocuments user={detailsUser} />,
    parametres: <Parametres />,
  };

  const pageTitles: Record<Tab, [string, string]> = {
    accueil: ['Tableau de ', 'bord'],
    catalogue: ['Explorer le ', 'catalogue'],
    candidatures: ['Mes ', 'candidatures'],
    contrat: ['Mon ', 'contrat'],
    paiements: ['Mes ', 'paiements'],
    quittance: ['Mes ', 'quittances'],
    reclamations: ['Mes ', 'réclamations'],
    messages: ['Mes ', 'messages'],
    notifications: ['Mes ', 'notifications'],
    documents: ['Mes ', 'documents'],
    parametres: ['Mes ', 'paramètres'],
  };

  const [titleBase, titleGold] = pageTitles[activeTab];

  const initiales = `${detailsUser.prenom?.[0] ?? ''}${detailsUser.nom?.[0] ?? ''}`.toUpperCase() || 'LO';

  return (
    <div style={s.shell}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@400;600&family=Jost:wght@300;400;500;600&display=swap');
        @import url('https://cdn.jsdelivr.net/npm/@tabler/icons-webfont@latest/tabler-icons.min.css');
        .hom-nav-item:hover { color: rgba(255,255,255,0.75) !important; background: rgba(255,255,255,0.04) !important; }
      `}</style>

      <aside style={s.sidebar}>
        <div style={s.logo}>HOM<span style={{ color: '#D4A017' }}>.</span>loc</div>

        <div style={s.sSection}>Mon Espace</div>
        <NavItem tab="accueil" icon="ti-layout-dashboard" label="Tableau de bord" activeTab={activeTab} setActiveTab={setActiveTab} styles={s} />
        <NavItem tab="catalogue" icon="ti-search" label="Explorer" activeTab={activeTab} setActiveTab={setActiveTab} styles={s} />
        <NavItem tab="candidatures" icon="ti-send" label="Mes Candidatures" activeTab={activeTab} setActiveTab={setActiveTab} styles={s} />
        <NavItem tab="contrat" icon="ti-file-text" label="Mon Contrat" activeTab={activeTab} setActiveTab={setActiveTab} styles={s} />
        <NavItem tab="reclamations" icon="ti-alert-circle" label="Mes Réclamations" activeTab={activeTab} setActiveTab={setActiveTab} styles={s} />

        <div style={s.sSection}>Finances</div>
        <NavItem tab="paiements" icon="ti-credit-card" label="Paiements" activeTab={activeTab} setActiveTab={setActiveTab} styles={s} />
        <NavItem tab="quittance" icon="ti-receipt" label="Quittances" activeTab={activeTab} setActiveTab={setActiveTab} styles={s} />
        <div style={s.sSection}>Communication</div>
        <NavItem tab="messages" icon="ti-message" label="Messages" activeTab={activeTab} setActiveTab={setActiveTab} styles={s} />
        <NavItem tab="notifications" icon="ti-bell" label="Notifications" activeTab={activeTab} setActiveTab={setActiveTab} styles={s} />
        <NavItem tab="documents" icon="ti-file" label="Documents" activeTab={activeTab} setActiveTab={setActiveTab} styles={s} />

        <div style={{ marginTop: 10, borderTop: s.sBottom.borderTop, paddingTop: 10 }}>
          <NavItem tab="parametres" icon="ti-settings" label="Paramètres" activeTab={activeTab} setActiveTab={setActiveTab} styles={s} />
        </div>

        <div style={s.sBottom}>
          <div style={s.sUser}>
            <div style={s.sAvatar}>{initiales}</div>
            <div>
              <div style={{ fontSize: 12, color: s.navItem.color as string }}>{detailsUser.prenom} {detailsUser.nom}</div>
              <div style={{ fontSize: 10, color: s.sSection.color as string }}>Locataire</div>
            </div>
          </div>
        </div>
      </aside>

      <main style={s.main}>
        <header style={s.topbar}>
          <h1 style={s.pageTitle}>{titleBase}<span style={{ color: '#D4A017', fontStyle: 'italic' }}>{titleGold}</span></h1>
          <button style={s.notifBtn} onClick={() => setActiveTab('notifications')}>
            {notifNonLues > 0 && (
              <span style={{ ...s.notifDot, position: 'absolute', display: 'flex', alignItems: 'center', justifyContent: 'center', width: notifNonLues > 9 ? 16 : 14, height: notifNonLues > 9 ? 16 : 14, borderRadius: 20, fontSize: 9, fontWeight: 700, color: '#fff' }}>
                {notifNonLues > 9 ? '9+' : notifNonLues}
              </span>
            )}
            <i className="ti ti-bell" style={{ fontSize: 15 }} /> Notifications
          </button>
        </header>
        <div style={s.content}>{sections[activeTab]}</div>
      </main>

      {selectedBien && <FormulaireCandidature user={detailsUser} bien={selectedBien} onClose={() => setSelectedBien(null)} onConfirm={handleValiderPostulation} />}
    </div>
  );
};

export default DashboardLocataire;