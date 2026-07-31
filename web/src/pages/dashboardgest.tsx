import React, { useState, useEffect } from 'react';
import { SectionAdminKYC } from '@/pages/onglets/SectionAdminKYC';
import { DetailsUtilisateur } from '@/pages/onglets/DetailsUtilisateur';
import { SectionGestionBiens } from '@/pages/onglets/SectionGestionBiens';
import SectionContratsGestion from '@/pages/sections/SectionContratsGestion';
import SectionPaiementsGestionnaire from '@/pages/sections/SectionPaiementsGestionnaire';
import SectionKycGestionnaire from './sections/SectionKycGestionnaire';
import SectionReclamationsGestionnaire from './sections/SectionReclamationsGestionnaire';
import SectionRapportsGestionnaire from './sections/SectionRapportsGestionnaire';
import SectionQuittancesGestionnaire from './sections/SectionQuittancesGestionnaire';
import SectionNotificationsGestionnaire from './sections/SectionNotificationsGestionnaire';

type Tab =
  | 'accueil' | 'biens' | 'contrats' | 'kyc'
  | 'paiements' | 'quittances' | 'rapports'
  | 'utilisateurs' | 'reclamations' | 'notifications'
  | 'parametres';

interface User { id: string; nom: string; prenom: string; email: string; role: 'PROPRIETAIRE' | 'LOCATAIRE' | 'GESTIONNAIRE'; dateArrivee?: string; kyc?: 'Validé' | 'En attente'; }
interface Bien { id: string; nom: string; adresse: string; statut: 'Disponible' | 'Occupé'; }

interface Props { user: User; }

const NavItem = ({ tab, icon, label, activeTab, setActiveTab }: {
  tab: Tab; icon: string; label: string; activeTab: Tab; setActiveTab: (tab: Tab) => void;
}) => (
  <div
    className="hom-gest-nav-item"
    style={{ ...s.navItem, ...(activeTab === tab ? s.navItemActive : {}) }}
    onClick={() => setActiveTab(tab)}
  >
    <i className={`ti ${icon}`} style={{ fontSize: 15 }} />
    {label}
  </div>
);

const Placeholder = ({ icon, title, desc, accent }: { icon: string; title: string; desc: string; accent: string }) => (
  <div style={s.panel}>
    <div style={{ padding: '50px 0', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      <div style={{ width: 48, height: 48, borderRadius: 12, background: `${accent}14`, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 16 }}>
        <i className={`ti ${icon}`} style={{ fontSize: 22, color: accent }} />
      </div>
      <p style={{ fontSize: 13.5, color: '#6b7280', textAlign: 'center', lineHeight: 1.6, maxWidth: 360, margin: 0 }}>
        <strong style={{ color: '#1a1f2b', display: 'block', marginBottom: 6, fontSize: 14.5 }}>{title}</strong>
        {desc}
      </p>
    </div>
  </div>
);

const ModuleCard = ({ icon, accent, title, desc, actions, cta, onCta }: {
  icon: string; accent: string; title: string; desc: string; actions?: string[]; cta: string; onCta: () => void;
}) => (
  <div className="hom-gest-module" style={s.moduleCard}>
    <div style={{ ...s.mcIcon, background: `${accent}14` }}>
      <i className={`ti ${icon}`} style={{ fontSize: 19, color: accent }} />
    </div>
    <div style={s.mcTitle}>{title}</div>
    <p style={s.mcSub}>{desc}</p>
    {actions && (
      <div style={s.mcActions}>
        {actions.map(a => <span key={a} style={s.mcTag}>{a}</span>)}
      </div>
    )}
    <button style={{ ...s.btnAccent, background: `${accent}14`, color: accent, border: `1px solid ${accent}33` }} onClick={onCta}>
      {cta} <i className="ti ti-arrow-right" style={{ fontSize: 13 }} />
    </button>
  </div>
);

export default function DashboardGestionnaire({ user }: Props) {
  const [activeTab, setActiveTab] = useState<Tab>('accueil');
  const [users, setUsers] = useState<User[]>([]);
  const [biens, setBiens] = useState<Bien[]>([]);

  // États pour les filtres et la modal (onglet Utilisateurs)
  const [filtreNom, setFiltreNom] = useState('');
  const [filtreDate, setFiltreDate] = useState('');
  const [roleFilter, setRoleFilter] = useState('Tous');
  const [selectedUser, setSelectedUser] = useState<any>(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [uRes, bRes] = await Promise.all([
          fetch('http://localhost:3001/api/users', { credentials: 'include' }),
          fetch('http://localhost:3001/api/biens', { credentials: 'include' })
        ]);
        if (uRes.ok && bRes.ok) {
          setUsers(await uRes.json());
          setBiens(await bRes.json());
        }
      } catch (err) { console.error("Erreur chargement:", err); }
    };
    fetchData();
  }, []);

  const nbDisponibles = biens.filter(b => b.statut === 'Disponible').length;
  const nbOccupes = biens.filter(b => b.statut === 'Occupé').length;
  const nbKycEnAttente = users.filter(u => u.kyc === 'En attente').length;

  const pageTitles: Record<Tab, string> = {
    accueil: 'Tableau de bord', biens: 'Mes biens', contrats: 'Contrats', kyc: 'Locataires (KYC)',
    paiements: 'Paiements', quittances: 'Quittances', rapports: 'Rapports',
    utilisateurs: 'Utilisateurs', reclamations: 'Réclamations', notifications: 'Notifications',
    parametres: 'Paramètres',
  };

  return (
    <div style={s.shell}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@400;600&family=Jost:wght@300;400;500;600&display=swap');
        @import url('https://cdn.jsdelivr.net/npm/@tabler/icons-webfont@latest/tabler-icons.min.css');
        .hom-gest-nav-item:hover { color: #1a1f2b !important; background: #f5f6fa !important; }
        .hom-gest-module:hover { box-shadow: 0 4px 16px rgba(20,20,40,0.08); transform: translateY(-1px); }
        .hom-gest-module { transition: all 0.15s ease; }
      `}</style>

      {/* Modal Détails */}
      {selectedUser && (
        <DetailsUtilisateur
          user={selectedUser}
          onClose={() => setSelectedUser(null)}
        />
      )}

      <aside style={s.sidebar}>
        <div style={s.logo}>HOM<span style={{ color: '#D4A017' }}>.</span>gest</div>

        <div style={s.sSection}>Vue d'ensemble</div>
        <NavItem tab="accueil" icon="ti-layout-dashboard" label="Tableau de bord" activeTab={activeTab} setActiveTab={setActiveTab} />

        <div style={s.sSection}>Biens & Contrats</div>
        <NavItem tab="biens" icon="ti-building" label="Mes biens" activeTab={activeTab} setActiveTab={setActiveTab} />
        <NavItem tab="contrats" icon="ti-file-text" label="Contrats" activeTab={activeTab} setActiveTab={setActiveTab} />
        <NavItem tab="kyc" icon="ti-id-badge" label="KYC" activeTab={activeTab} setActiveTab={setActiveTab} />

        <div style={s.sSection}>Finances</div>
        <NavItem tab="paiements" icon="ti-credit-card" label="Paiements" activeTab={activeTab} setActiveTab={setActiveTab} />
        <NavItem tab="quittances" icon="ti-receipt" label="Quittances" activeTab={activeTab} setActiveTab={setActiveTab} />
        <NavItem tab="rapports" icon="ti-chart-bar" label="Rapports" activeTab={activeTab} setActiveTab={setActiveTab} />

        <div style={s.sSection}>Gestion</div>
        <NavItem tab="utilisateurs" icon="ti-users" label="Utilisateurs" activeTab={activeTab} setActiveTab={setActiveTab} />
        <NavItem tab="reclamations" icon="ti-alert-triangle" label="Réclamations" activeTab={activeTab} setActiveTab={setActiveTab} />
        <NavItem tab="notifications" icon="ti-bell" label="Notifications" activeTab={activeTab} setActiveTab={setActiveTab} />

        <div style={{ marginTop: 10, borderTop: '1px solid #ececf3', paddingTop: 10 }}>
          <NavItem tab="parametres" icon="ti-settings" label="Paramètres" activeTab={activeTab} setActiveTab={setActiveTab} />
        </div>

        <div style={s.sBottom}>
          <div style={s.sUser}>
            <div style={s.sAvatar}>{`${user.prenom?.[0] ?? ''}${user.nom?.[0] ?? ''}`.toUpperCase() || 'GE'}</div>
            <div>
              <div style={{ fontSize: 12, color: '#1a1f2b', fontWeight: 500 }}>{user.prenom} {user.nom}</div>
              <div style={{ fontSize: 10, color: '#9ca3af' }}>Gestionnaire</div>
            </div>
          </div>
        </div>
      </aside>

      <main style={s.main}>
        <header style={s.topbar}>
          <h1 style={s.pageTitle}>{pageTitles[activeTab]}</h1>
          <button style={s.notifBtn} onClick={() => setActiveTab('notifications')}>
            <i className="ti ti-bell" style={{ fontSize: 15 }} /> Notifications
          </button>
        </header>

        <div style={s.content}>
          {activeTab === 'accueil' && (
            <>
              <div style={s.welcomeBanner}>
                <div style={s.welcomeIcon}><i className="ti ti-hand" style={{ fontSize: 20, color: '#D4A017' }} /></div>
                <div>
                  <div style={{ fontWeight: 600, fontSize: 15, color: '#1a1f2b', marginBottom: 4 }}>
                    Bienvenue, {user.prenom} 👋
                  </div>
                  <div style={{ fontSize: 13, color: '#6b7280' }}>
                    Vue d'ensemble de tous les biens, contrats et locataires que vous gérez.
                  </div>
                </div>
              </div>

              <div style={s.statsRow}>
                <div style={{ ...s.statCard, borderTop: '3px solid #3B5BDB' }}>
                  <div style={s.statLabel}><i className="ti ti-building" style={{ color: '#3B5BDB' }} /> Total biens</div>
                  <div style={s.statVal}>{biens.length}</div>
                </div>
                <div style={{ ...s.statCard, borderTop: '3px solid #16a34a' }}>
                  <div style={s.statLabel}><i className="ti ti-circle-check" style={{ color: '#16a34a' }} /> Disponibles</div>
                  <div style={s.statVal}>{nbDisponibles}</div>
                </div>
                <div style={{ ...s.statCard, borderTop: '3px solid #d97706' }}>
                  <div style={s.statLabel}><i className="ti ti-home" style={{ color: '#d97706' }} /> Occupés</div>
                  <div style={s.statVal}>{nbOccupes}</div>
                </div>
                <div style={{ ...s.statCard, borderTop: '3px solid #dc2626' }}>
                  <div style={s.statLabel}><i className="ti ti-id-badge" style={{ color: '#dc2626' }} /> KYC en attente</div>
                  <div style={s.statVal}>{nbKycEnAttente}</div>
                </div>
              </div>

              <div style={s.modulesGrid}>
                <ModuleCard icon="ti-building" accent="#3B5BDB" title="Mes biens" desc={`${biens.length} bien(s) sur le catalogue.`} cta="Gérer les biens" onCta={() => setActiveTab('biens')} />
                <ModuleCard icon="ti-file-text" accent="#7C3AED" title="Contrats" desc="Consultez les contrats de bail en cours." cta="Voir les contrats" onCta={() => setActiveTab('contrats')} />
                <ModuleCard icon="ti-id-badge" accent="#d97706" title="KYC" desc={`${nbKycEnAttente} dossier(s) en attente de validation.`} cta="Gérer KYC" onCta={() => setActiveTab('kyc')} />
                <ModuleCard icon="ti-credit-card" accent="#16a34a" title="Paiements" desc="Suivez les paiements reçus par vos propriétaires." cta="Consulter" onCta={() => setActiveTab('paiements')} />
                <ModuleCard icon="ti-receipt" accent="#0EA5A0" title="Quittances" desc="Consultez les quittances générées." cta="Consulter" onCta={() => setActiveTab('quittances')} />
                <ModuleCard icon="ti-chart-bar" accent="#7C3AED" title="Rapports" desc="Statistiques et graphiques d'activité." cta="Voir les rapports" onCta={() => setActiveTab('rapports')} />
                <ModuleCard icon="ti-alert-triangle" accent="#dc2626" title="Réclamations" desc="Consultez les réclamations des locataires." cta="Consulter" onCta={() => setActiveTab('reclamations')} />
                <ModuleCard icon="ti-users" accent="#3B5BDB" title="Utilisateurs" desc={`${users.length} compte(s) enregistré(s).`} cta="Gérer les comptes" onCta={() => setActiveTab('utilisateurs')} />
                <ModuleCard icon="ti-bell" accent="#D4A017" title="Notifications" desc="Envoyez une notification à un utilisateur." cta="Envoyer" onCta={() => setActiveTab('notifications')} />
              </div>
            </>
          )}

          {activeTab === 'biens' && <SectionGestionBiens />}

          {activeTab === 'contrats' && (
            <SectionContratsGestion />
          )}

          {activeTab === 'kyc' && <SectionKycGestionnaire />}

          {activeTab === 'paiements' && (
            <SectionPaiementsGestionnaire />
          )}

          {activeTab === 'quittances' && (
            <SectionQuittancesGestionnaire />
          )}

          {activeTab === 'rapports' && (
            <SectionRapportsGestionnaire />
          )}

          {activeTab === 'utilisateurs' && (
            <>
              <div style={{ display: 'flex', gap: 10, marginBottom: 20 }}>
                <input placeholder="Rechercher par nom..." onChange={(e) => setFiltreNom(e.target.value)} style={s.input} />
                <select onChange={(e) => setRoleFilter(e.target.value)} style={s.select}>
                  <option value="Tous">Tous les rôles</option>
                  <option value="LOCATAIRE">Locataires</option>
                  <option value="PROPRIETAIRE">Propriétaires</option>
                </select>
                <input type="date" onChange={(e) => setFiltreDate(e.target.value)} style={s.input} />
              </div>

              <div style={s.panel}>
                <h3 style={s.panelTitle}>Liste des utilisateurs</h3>
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                  <thead>
                    <tr style={{ color: '#9ca3af', fontSize: 11, textAlign: 'left' }}>
                      <th style={{ padding: 10 }}>Nom</th><th>Rôle</th><th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.filter(u => {
                      const matchNom = `${u.prenom} ${u.nom}`.toLowerCase().includes(filtreNom.toLowerCase());
                      const matchRole = roleFilter === 'Tous' || u.role === roleFilter;
                      const matchDate = filtreDate === '' || (u.dateArrivee && u.dateArrivee.includes(filtreDate));
                      return matchNom && matchRole && matchDate;
                    }).map(u => (
                      <tr key={u.id} style={{ borderBottom: '1px solid #f0f1f5' }}>
                        <td style={{ padding: 10, color: '#1a1f2b' }}>{u.prenom} {u.nom}</td>
                        <td style={{ color: '#6b7280' }}>{u.role}</td>
                        <td><button style={s.btnOutline} onClick={() => setSelectedUser(u)}>Détails</button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {activeTab === 'reclamations' && (
            <SectionReclamationsGestionnaire />
          )}

          {activeTab === 'notifications' && (
            <SectionNotificationsGestionnaire />
          )}

          {activeTab === 'parametres' && (
            <Placeholder icon="ti-settings" accent="#6b7280" title="Paramètres" desc="Informations de compte et préférences — à construire ensuite." />
          )}
        </div>
      </main>
    </div>
  );
}

const s: any = {
  shell: { display: 'flex', minHeight: '100vh', background: '#f5f6fa', color: '#1a1f2b', fontFamily: "'Jost', sans-serif" },
  sidebar: { width: 220, flexShrink: 0, background: '#ffffff', padding: '28px 0 20px', borderRight: '1px solid #ececf3', display: 'flex', flexDirection: 'column', position: 'sticky', top: 0, height: '100vh', overflowY: 'auto' },
  logo: { fontFamily: "'Cormorant Garamond', serif", fontSize: 20, padding: '0 22px 24px', color: '#1a1f2b', letterSpacing: 3, textTransform: 'uppercase', borderBottom: '1px solid #ececf3', marginBottom: 12, fontWeight: 600 },
  sSection: { fontSize: 9, letterSpacing: 2, textTransform: 'uppercase', color: '#b0b3bd', padding: '10px 22px 6px', fontWeight: 600 },
  navItem: { display: 'flex', alignItems: 'center', gap: 10, padding: '9px 22px', cursor: 'pointer', color: '#6b7280', fontSize: 12.5, borderLeft: '2px solid transparent', transition: '0.2s' },
  navItemActive: { color: '#D4A017', background: 'rgba(212,160,23,0.08)', borderLeft: '2px solid #D4A017', fontWeight: 500 },
  sBottom: { marginTop: 'auto', padding: '16px 22px 0', borderTop: '1px solid #ececf3' },
  sUser: { display: 'flex', alignItems: 'center', gap: 10 },
  sAvatar: { width: 32, height: 32, borderRadius: '50%', background: 'rgba(212,160,23,0.12)', border: '1px solid rgba(212,160,23,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#D4A017', fontSize: 12, fontWeight: 600, flexShrink: 0 },
  main: { flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 },
  topbar: { padding: '18px 26px', borderBottom: '1px solid #ececf3', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#fff', position: 'sticky', top: 0, zIndex: 10 },
  pageTitle: { fontFamily: "'Cormorant Garamond', serif", fontSize: 21, color: '#1a1f2b', margin: 0, fontWeight: 600 },
  notifBtn: { display: 'flex', alignItems: 'center', gap: 8, background: '#f5f6fa', border: '1px solid #ececf3', borderRadius: 8, padding: '8px 16px', color: '#6b7280', fontSize: 12.5, cursor: 'pointer', fontFamily: "'Jost', sans-serif" },
  content: { padding: 26, flex: 1, overflowY: 'auto' },

  welcomeBanner: { border: '1px dashed rgba(212,160,23,0.35)', background: 'rgba(212,160,23,0.05)', borderRadius: 12, padding: '20px 22px', marginBottom: 20, display: 'flex', alignItems: 'center', gap: 16 },
  welcomeIcon: { width: 42, height: 42, borderRadius: 10, background: 'rgba(212,160,23,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 },

  statsRow: { display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0,1fr))', gap: 14, marginBottom: 20 },
  statCard: { background: '#fff', border: '1px solid #ececf3', borderRadius: 12, padding: '16px 18px', boxShadow: '0 1px 3px rgba(20,20,40,0.04)' },
  statLabel: { fontSize: 11, textTransform: 'uppercase', letterSpacing: 0.5, color: '#9ca3af', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6, fontWeight: 500 },
  statVal: { fontFamily: "'Cormorant Garamond', serif", fontSize: 26, fontWeight: 700, color: '#1a1f2b' },

  modulesGrid: { display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0,1fr))', gap: 16 },
  moduleCard: { background: '#fff', border: '1px solid #ececf3', borderRadius: 12, padding: 20, display: 'flex', flexDirection: 'column', boxShadow: '0 1px 3px rgba(20,20,40,0.04)' },
  mcIcon: { width: 38, height: 38, borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 14 },
  mcTitle: { fontSize: 14.5, fontWeight: 600, color: '#1a1f2b', marginBottom: 4 },
  mcSub: { fontSize: 12, color: '#6b7280', lineHeight: 1.5, flex: 1, marginBottom: 16 },
  mcActions: { display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 14 },
  mcTag: { background: '#f5f6fa', color: '#6b7280', fontSize: 10, padding: '2px 8px', borderRadius: 4 },
  btnAccent: { padding: '8px 12px', borderRadius: 7, fontSize: 12, fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, fontFamily: "'Jost', sans-serif" },

  panel: { background: '#fff', border: '1px solid #ececf3', borderRadius: 12, padding: 20, boxShadow: '0 1px 3px rgba(20,20,40,0.04)' },
  panelTitle: { color: '#1a1f2b', marginBottom: 16, fontSize: 15, fontWeight: 600 },
  btnOutline: { background: 'transparent', border: '1px solid #D4A017', color: '#D4A017', padding: '4px 10px', borderRadius: 5, cursor: 'pointer', fontSize: 11, fontWeight: 500 },
  input: { background: '#fff', border: '1px solid #ececf3', color: '#1a1f2b', padding: '9px 12px', borderRadius: 7, fontSize: 12.5, outline: 'none' },
  select: { background: '#fff', border: '1px solid #ececf3', color: '#1a1f2b', padding: '9px 12px', borderRadius: 7, fontSize: 12.5, cursor: 'pointer', outline: 'none' },
};