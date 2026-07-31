import React, { useState, useEffect, useCallback } from 'react';
import type { User } from './dashboard';
import OngletNotifications from '@/components/OngletNotifications';
import OngletContrats from '@/pages/onglets/OngletContrats';
import { eventBus } from '@/pages/onglets/eventBus';
import type { Bien } from '@/types/bien';
import OngletMessages from '@/pages/onglets/OngletMessages';
import OngletReclamations from './onglets/OngletReclamations';

// Importation de nos nouveaux modules nettoyés
import { OngletAccueil } from '@/pages/onglets/OngletAccueil';
import { OngletKyc } from '@/pages/onglets/OngletKyc';
import { OngletBiens } from '@/pages/onglets/OngletBiens'; // À créer sur le même modèle
import { OngletDocuments } from '@/pages/onglets/OngletDocuments'; // À créer sur le même modèle
import Parametres from '@/components/Parametres';
import OngletPaiements from '@/pages/onglets/OngletPaiements'; // À créer sur le même modèle

import OngletRapport from '@/pages/onglets/OngletRapport';
type Tab =
  | 'accueil' | 'biens' | 'contrats' | 'kyc' | 'paiements' 
  | 'rapports' | 'reclamations' | 'messages' | 'notifications' | 'documents' | 'parametres';

interface Candidature {
  idCandidature: string;
  idBien: string;
  idLocataire: number;
  nomLocataire: string;
  dateCandidature: string;
  statut: 'En attente' | 'Accepté' | 'Refusé';
}

interface Props {
  user: User;
}

const API_BASE = 'http://localhost:3001/api';

const DashboardProprietaire = ({ user }: Props) => {
  const [activeTab, setActiveTab] = useState<Tab>('accueil');
  const [biens, setBiens] = useState<Bien[]>([]);
  const [candidatures, setCandidatures] = useState<Candidature[]>([]);
  const [candidatureEnAttente, setCandidatureEnAttente] = useState<any>(null);
  const [notifNonLues, setNotifNonLues] = useState(0);

  // ────────────────────────────────────────────────
  // NAVIGATION INTER-ONGLETS + RÉCEPTION DE LA CANDIDATURE ACCEPTÉE
  // Dashboard est TOUJOURS monté (contrairement à OngletContrats, qui
  // n'existe dans le DOM que lorsque l'onglet "contrats" est actif).
  // C'est pour ça que ces deux événements doivent être écoutés ICI,
  // et que le brouillon est ensuite transmis à OngletContrats en prop.
  // ────────────────────────────────────────────────
  useEffect(() => {
    const arreterCandidature = eventBus.on('CANDIDATURE_ACCEPTEE', (data: any) => {
      setCandidatureEnAttente(data);
    });
    const arreterNavigation = eventBus.on('NAVIGUER_ONGLET', (data: { onglet: Tab }) => {
      setActiveTab(data.onglet);
    });
    return () => {
      arreterCandidature();
      arreterNavigation();
    };
  }, []);

  // ────────────────────────────────────────────────
  // CHARGEMENT DES BIENS (DB uniquement)
  // ────────────────────────────────────────────────
  const fetchBiens = useCallback(async () => {
    try {
      const response = await fetch(`${API_BASE}/mes-biens`, {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include'
      });
      if (!response.ok) throw new Error('Erreur lors du chargement des biens');
      const data = await response.json();
      setBiens(data);
    } catch (err) {
      console.error("Erreur chargement biens :", err);
    }
  }, []);

  useEffect(() => {
    fetchBiens();
  }, [fetchBiens, activeTab]);

  // ────────────────────────────────────────────────
  // CHARGEMENT DES CANDIDATURES (DB uniquement)
  // Adapte le mapping ci-dessous si le format renvoyé par
  // /api/mes-candidatures ne correspond pas exactement à ce
  // qu'attend OngletAccueil.
  // ────────────────────────────────────────────────
  const fetchCandidatures = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/mes-candidatures`, { credentials: 'include' });
      if (!res.ok) throw new Error('Erreur lors du chargement des candidatures');
      const data = await res.json();
      const mappees: Candidature[] = data.map((c: any) => ({
        idCandidature: String(c.id),
        idBien: String(c.bien_id),
        idLocataire: c.locataire_id,
        nomLocataire: c.nom_locataire ?? c.nom ?? '',
        dateCandidature: c.date_amenagement ?? '',
        statut: c.statut === 'ACCEPTE' ? 'Accepté' : c.statut === 'REFUSE' ? 'Refusé' : 'En attente',
      }));
      setCandidatures(mappees);
    } catch (err) {
      console.error("Erreur chargement candidatures :", err);
    }
  }, []);

  useEffect(() => {
    fetchCandidatures();
  }, [fetchCandidatures, activeTab]);

  // ────────────────────────────────────────────────
  // COMPTEUR DE NOTIFICATIONS NON LUES (pour le badge sur la cloche)
  // Chargement initial + rafraîchissement léger toutes les 30s, et un
  // rafraîchissement immédiat dès qu'on quitte l'onglet Notifications
  // (c'est là que le marquage "lu" vient de se produire).
  // ────────────────────────────────────────────────
  const chargerNotifNonLues = useCallback(async () => {
    if (!user.id) return;
    try {
      const res = await fetch(`${API_BASE}/notifications/${user.id}`);
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data)) {
        setNotifNonLues(data.filter((n: any) => n.statut === 'NON_LU').length);
      }
    } catch (err) {
      console.error('Erreur comptage notifications:', err);
    }
  }, [user.id]);

  useEffect(() => {
    chargerNotifNonLues();
    const intervalle = setInterval(chargerNotifNonLues, 30000);
    return () => clearInterval(intervalle);
  }, [chargerNotifNonLues]);

  useEffect(() => {
    if (activeTab !== 'notifications') chargerNotifNonLues();
  }, [activeTab, chargerNotifNonLues]);

  const initiales = `${user.prenom?.[0] ?? ''}${user.nom?.[0] ?? ''}`.toUpperCase() || 'PR';

  const NavItem = ({ tab, icon, label }: { tab: Tab; icon: string; label: string }) => (
    <div
      className="hom-nav-item"
      style={{ ...s.navItem, ...(activeTab === tab ? s.navItemActive : {}) }}
      onClick={() => setActiveTab(tab)}
    >
      <i className={`ti ${icon}`} style={{ fontSize: 15 }} aria-hidden="true" />
      {label}
    </div>
  );

  const Placeholder = ({ icon, title, desc }: { icon: string; title: string; desc: string }) => (
    <div style={s.panel}>
      <div style={{ ...s.emptyState, padding: '60px 0' }}>
        <i className={`ti ${icon}`} style={{ fontSize: 38, color: 'rgba(212,160,23,0.3)' }} aria-hidden="true" />
        <p style={{ fontSize: 14, color: 'rgba(255,255,255,0.35)', textAlign: 'center', lineHeight: 1.6, maxWidth: 340, marginTop: 10 }}>
          <strong style={{ color: 'rgba(255,255,255,0.55)', display: 'block', marginBottom: 6 }}>{title}</strong>
          {desc}
        </p>
      </div>
    </div>
  );

  // ────────────────────────────────────────────────
  // GESTIONNAIRES DE BIENS (CRUD) — appels API, plus de localStorage
  // ────────────────────────────────────────────────
  const handleAjouterBien = async (nouveauBien: any) => {
    try {
      const res = await fetch(`${API_BASE}/biens`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(nouveauBien),
      });
      if (!res.ok) throw new Error('Erreur ajout bien');
      await fetchBiens();
    } catch (err) {
      console.error("Erreur ajout bien :", err);
      alert("L'ajout du bien a échoué. Veuillez réessayer.");
    }
  };

  const handleModifierBien = async (id: string, modifications: any) => {
    try {
      const res = await fetch(`${API_BASE}/biens/${id}`, {
        method: 'PUT',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(modifications),
      });
      if (!res.ok) throw new Error('Erreur modification bien');
      await fetchBiens();
    } catch (err) {
      console.error("Erreur modification bien :", err);
      alert("La modification du bien a échoué. Veuillez réessayer.");
    }
  };

  const handleSupprimerBien = async (id: string) => {
    if (!window.confirm("Voulez-vous vraiment supprimer ce bien immobilier ?")) return;
    try {
      const res = await fetch(`${API_BASE}/biens/${id}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      if (!res.ok) throw new Error('Erreur suppression bien');
      await fetchBiens();
    } catch (err) {
      console.error("Erreur suppression bien :", err);
      alert("La suppression du bien a échoué. Veuillez réessayer.");
    }
  };

  const styles = {
    panel: { padding: '20px', background: '#080e1a', borderRadius: '12px' },
    panelTitle: { color: '#D4A017', fontSize: '18px', marginBottom: '10px' },
    input: { padding: '10px', borderRadius: '6px', border: '1px solid #333', background: '#111', color: '#fff' },
    candCard: { padding: '15px', background: '#111', borderRadius: '8px', border: '1px solid #222' },
    badge: { padding: '4px 8px', borderRadius: '4px', fontSize: '12px' },
    btnReject: { background: '#f09595', border: 'none', padding: '8px 12px', borderRadius: '4px', cursor: 'pointer' },
    btnApprove: { background: '#5dcaa5', border: 'none', padding: '8px 12px', borderRadius: '4px', cursor: 'pointer' },
    emptyState: { padding: '20px', textAlign: 'center' as const, color: '#aaa' }
  };

  // Routage modulaire des sections
  const sections: Record<Tab, React.ReactNode> = {
    accueil: <OngletAccueil user={user} biens={biens} candidatures={candidatures} setActiveTab={setActiveTab} styles={s} />,
    biens: <OngletBiens biens={biens} onAdd={handleAjouterBien} onEdit={handleModifierBien} onDelete={handleSupprimerBien} styles={s} />,
    contrats: <OngletContrats
      user={user}
      biens={biens}
      setBiens={setBiens}
      candidatureEnAttente={candidatureEnAttente}
      onCandidatureTraitee={() => setCandidatureEnAttente(null)}
    />,
    kyc: <OngletKyc styles={styles} />,
    paiements: <OngletPaiements />,
    
    rapports: <OngletRapport />,
    reclamations: <OngletReclamations />,
    messages: <OngletMessages user={user} />,
    notifications: <OngletNotifications proprietaireId={Number(user.id)} onLu={chargerNotifNonLues} />,
    documents: <OngletDocuments user={user} />,
    parametres: <Parametres />,
  };

  const pageTitles: Record<Tab, [string, string]> = {
    accueil: ['Tableau de ', 'bord'], biens: ['Mes ', 'biens'], contrats: ['Mes ', 'contrats'],
    kyc: ['Dossiers ', 'KYC'], paiements: ['Suivi des ', 'paiements'], 
    rapports: ['Rapports & ', 'statistiques'], reclamations: ['Gestion des ', 'réclamations'], messages: ['Mes ', 'messages'],
    notifications: ['Mes ', 'notifications'], documents: ['Mes ', 'documents'], parametres: ['Mes ', 'paramètres']
  };

  const [titleBase, titleGold] = pageTitles[activeTab];

  return (
    <div style={s.shell}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@400;600&family=Jost:wght@300;400;500;600&display=swap');
        @import url('https://cdn.jsdelivr.net/npm/@tabler/icons-webfont@latest/tabler-icons.min.css');
        .hom-nav-item:hover { color: rgba(255,255,255,0.75) !important; background: rgba(255,255,255,0.04) !important; }
        .hom-module-card:hover { border-color: rgba(212,160,23,0.35) !important; background: rgba(212,160,23,0.05) !important; }
      `}</style>

      <aside style={s.sidebar}>
        <div style={s.logo}>HOM<span style={{ color: '#D4A017' }}>.</span>pro</div>
        <div style={s.sSection}>Biens & Contrats</div>
        <NavItem tab="accueil" icon="ti-layout-dashboard" label="Tableau de bord" />
        <NavItem tab="biens" icon="ti-building" label="Mes biens" />
        <NavItem tab="contrats" icon="ti-file-text" label="Contrats" />
        <NavItem tab="kyc" icon="ti-users" label="Locataires (KYC)" />

        <div style={s.sSection}>Finances</div>
        <NavItem tab="paiements" icon="ti-credit-card" label="Paiements" />
        
        <NavItem tab="rapports" icon="ti-chart-bar" label="Rapports" />

        <div style={s.sSection}>Gestion</div>
        <NavItem tab="reclamations" icon="ti-tool" label="Réclamations" />
        <NavItem tab="messages" icon="ti-message" label="Messages" />
        <NavItem tab="notifications" icon="ti-bell" label="Notifications" />
        <NavItem tab="documents" icon="ti-file" label="Documents" />

         <div style={{ marginTop: 10, borderTop: '1px solid rgba(255,255,255,0.06)', paddingTop: 10 }}>
          <NavItem tab="parametres" icon="ti-settings" label="Paramètres"  />
        </div>

        <div style={s.sBottom}>
          <div style={s.sUser}>
            <div style={s.sAvatar}>{initiales}</div>
            <div>
              <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.6)' }}>{user.prenom} {user.nom}</div>
              <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.25)' }}>Propriétaire</div>
            </div>
          </div>
        </div>
      </aside>

      <main style={s.main}>
        <header style={s.topbar}>
          <h1 style={s.pageTitle}>{titleBase}<span style={{ color: '#D4A017', fontStyle: 'italic' }}>{titleGold}</span></h1>
          <button style={{ ...s.notifBtn, position: 'relative' }} onClick={() => setActiveTab('notifications')}>
            {notifNonLues > 0 && (
              <span
                style={{
                  position: 'absolute',
                  top: -5,
                  right: -5,
                  minWidth: notifNonLues > 9 ? 18 : 15,
                  height: notifNonLues > 9 ? 18 : 15,
                  borderRadius: 20,
                  background: '#D4A017',
                  color: '#080e1a',
                  fontSize: 9.5,
                  fontWeight: 700,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: '0 3px',
                }}
              >
                {notifNonLues > 9 ? '9+' : notifNonLues}
              </span>
            )}
            <i className="ti ti-bell" style={{ fontSize: 15 }} /> Notifications
          </button>
        </header>
        <div style={s.content}>{sections[activeTab]}</div>
      </main>
    </div>
  );
};



// Objets de styles CSS-in-JS partagés (conserve l'entièreté de ton objet s existant ici)
const s: Record<string, React.CSSProperties> = {
  shell: { display: 'flex', minHeight: '100vh', background: '#0b1220', fontFamily: "'Jost', sans-serif" },
  sidebar: { width: 210, flexShrink: 0, background: '#080e1a', borderRight: '1px solid rgba(212,160,23,0.12)', display: 'flex', flexDirection: 'column', padding: '28px 0 20px', position: 'sticky', top: 0, height: '100vh', overflowY: 'auto' },
  logo: { fontFamily: "'Cormorant Garamond', serif", fontSize: 20, fontWeight: 600, color: '#fff', letterSpacing: 3, textTransform: 'uppercase', padding: '0 22px 24px', borderBottom: '1px solid rgba(255,255,255,0.06)', marginBottom: 12 },
  sSection: { fontSize: 9, letterSpacing: 2, textTransform: 'uppercase', color: 'rgba(255,255,255,0.22)', padding: '10px 22px 6px', fontWeight: 500 },
  navItem: { display: 'flex', alignItems: 'center', gap: 10, padding: '9px 22px', cursor: 'pointer', color: 'rgba(255,255,255,0.42)', fontSize: 12.5, borderLeft: '2px solid transparent', marginBottom: 1, transition: 'all 0.2s' },
  navItemActive: { color: '#D4A017', background: 'rgba(212,160,23,0.07)', borderLeft: '2px solid #D4A017' },
  sBottom: { marginTop: 'auto', padding: '16px 22px 0', borderTop: '1px solid rgba(255,255,255,0.06)' },
  sUser: { display: 'flex', alignItems: 'center', gap: 10 },
  sAvatar: { width: 32, height: 32, borderRadius: '50%', background: 'rgba(212,160,23,0.2)', border: '1px solid rgba(212,160,23,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#D4A017', fontSize: 12, fontWeight: 600, flexShrink: 0 },
  main: { flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 },
  topbar: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '18px 26px', borderBottom: '1px solid rgba(255,255,255,0.06)', position: 'sticky', top: 0, background: '#0b1220', zIndex: 10 },
  pageTitle: { fontFamily: "'Cormorant Garamond', serif", fontSize: 21, fontWeight: 600, color: '#fff', margin: 0 },
  notifBtn: { display: 'flex', alignItems: 'center', gap: 6, background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8, padding: '6px 13px', color: 'rgba(255,255,255,0.5)', fontSize: 12, cursor: 'pointer' },
  notifDot: { width: 6, height: 6, borderRadius: '50%', background: '#D4A017', flexShrink: 0 },
  content: { flex: 1, padding: '22px 26px', overflowY: 'auto' },
  emptyBanner: { border: '1px dashed rgba(212,160,23,0.3)', borderRadius: 12, padding: '24px 22px', marginBottom: 22, display: 'flex', alignItems: 'center', gap: 18, background: 'rgba(212,160,23,0.04)' },
  emptyBannerIcon: { width: 44, height: 44, borderRadius: 10, background: 'rgba(212,160,23,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center' },
  modulesGrid: { display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 16, marginBottom: 22 },
  moduleCard: { background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 12, padding: 20, display: 'flex', flexDirection: 'column', transition: 'all 0.2s' },
  mcIcon: { width: 36, height: 36, borderRadius: 8, background: 'rgba(212,160,23,0.08)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 14 },
  mcTitle: { fontSize: 14, fontWeight: 500, color: '#fff', marginBottom: 4 },
  mcSub: { fontSize: 11.5, color: 'rgba(255,255,255,0.35)', lineHeight: 1.5, flex: 1, marginBottom: 16 },
  mcActions: { display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 16 },
  mcTag: { background: 'rgba(255,255,255,0.04)', color: 'rgba(255,255,255,0.4)', fontSize: 10, padding: '2px 8px', borderRadius: 4 },
  btnGold: { background: 'rgba(212,160,23,0.12)', border: '1px solid rgba(212,160,23,0.25)', color: '#D4A017', padding: '6px 12px', borderRadius: 6, fontSize: 11.5, fontWeight: 500, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4 },
  btnLocked: { background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.04)', color: 'rgba(255,255,255,0.2)', padding: '6px 12px', borderRadius: 6, fontSize: 11.5, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4, width: '100%' },
  row2: { display: 'grid', gridTemplateColumns: '1.4fr 1fr', gap: 16 },
  panel: { background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 12, padding: 22 },
  panelTitle: { fontSize: 11, letterSpacing: 1.5, textTransform: 'uppercase', color: 'rgba(255,255,255,0.4)', fontWeight: 500, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 6 },
  flowStep: { display: 'flex', gap: 14, marginBottom: 14 },
  stepNum: { width: 22, height: 22, borderRadius: '50%', background: 'rgba(212,160,23,0.15)', color: '#D4A017', fontSize: 11, fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  stepText: { fontSize: 12, color: 'rgba(255,255,255,0.35)', lineHeight: 1.5 },
  emptyState: { display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 10, padding: '30px 0' },
  input: { background: '#080e1a', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 8, padding: '8px 12px', color: '#fff', fontSize: 12.5, outline: 'none' },
  candCard: { background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.04)', padding: 14, borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16 },
  badge: { fontSize: 10, padding: '2px 8px', borderRadius: 4, fontWeight: 500 },
  btnApprove: { background: '#1d9e75', border: 'none', color: '#fff', padding: '6px 12px', borderRadius: 6, fontSize: 11.5, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4 },
  btnReject: { background: 'transparent', border: '1px solid rgba(226,75,74,0.4)', color: '#F09595', padding: '6px 12px', borderRadius: 6, fontSize: 11.5, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4 }
};

export default DashboardProprietaire;