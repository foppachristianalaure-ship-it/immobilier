import React from 'react';
import type { User } from '../../pages/dashboard';

interface SectionAccueilProps {
  user: User;
  biensDisponiblesCount: number;
  mesCandidatures: any[];
  monContrat: any | null;
  bienAssocie: any | null;
  tousLesBiens: any[];
  setActiveTab: (tab: any) => void;
  styles: Record<string, React.CSSProperties>;
}

const StatCard = ({ icon, label, value, sub, badgeColor, styles, onClick }: any) => (
  <div onClick={onClick} style={{...styles.statCard, cursor: 'pointer'}}>
    <div style={styles.statLabel}>
      <i className={`ti ${icon}`} style={{ fontSize: 13 }} /> {label}
    </div>
    <div style={{ ...styles.statVal, color: badgeColor === 'gold' ? '#D4A017' : '#fff' }}>{value}</div>
    {sub && <div style={styles.statSub}>{sub}</div>}
  </div>
);

export const SectionAccueil = ({ 
  user, 
  biensDisponiblesCount, 
  mesCandidatures, 
  monContrat, 
  bienAssocie, 
  tousLesBiens, 
  setActiveTab, 
  styles 
}: SectionAccueilProps) => {
  
  // Filtrage des candidatures pour l'utilisateur connecté
  const mesDossiers = mesCandidatures.filter((c: any) => c.idLocataire === Number(user.id));

  return (
    <>
      {/* Bannière de bienvenue */}
      <div style={styles.emptyBanner}>
        <div style={styles.emptyBannerIcon}>
          <i className="ti ti-file-check" style={{ fontSize: 22, color: '#D4A017' }} />
        </div>
        <div>
          <div style={{ fontSize: 14, color: 'rgba(255,255,255,0.8)', fontWeight: 500, marginBottom: 4 }}>
            Bienvenue, {user.prenom} 👋
          </div>
          <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.35)', lineHeight: 1.6 }}>
            {monContrat 
              ? `Félicitations ! Votre bail pour "${bienAssocie?.nom}" est actif.` 
              : "Consultez le catalogue pour soumettre vos dossiers et suivre vos candidatures en temps réel."}
          </div>
        </div>
      </div>

      {/* Cartes de statistiques interactives */}
      <div style={styles.statsRow}>
        <StatCard icon="ti-file-check" label="Contrat" value={monContrat ? 'Actif' : '—'} sub={monContrat ? "Voir le bail" : "Aucun contrat"} onClick={() => setActiveTab('contrat')} styles={styles} />
        <StatCard icon="ti-coin" label="Loyer" value={monContrat && bienAssocie ? `${parseInt(bienAssocie.loyer).toLocaleString()}` : '—'} sub="FCFA / mois" onClick={() => setActiveTab('paiements')} styles={styles} />
        <StatCard icon="ti-building" label="Offres" value={biensDisponiblesCount.toString()} sub="Catalogue" onClick={() => setActiveTab('catalogue')} styles={styles} />
        <StatCard icon="ti-send" label="Candidatures" value={mesDossiers.length.toString()} sub="Dossiers envoyés" badgeColor="gold" onClick={() => setActiveTab('candidatures')} styles={styles} />
      </div>

     
    </>
  );
};