import React from 'react';
import type { User } from '../../pages/dashboard'; // Ajuste le chemin selon ton projet

interface Bien {
  id: string;
  statut: 'Disponible' | 'Loué';
}

interface Candidature {
  statut: 'En attente' | 'Accepté' | 'Refusé';
}

interface OngletAccueilProps {
  user: User;
  biens: Bien[];
  candidatures: Candidature[];
  setActiveTab: (tab: any) => void;
  styles: Record<string, React.CSSProperties>;
}

export const OngletAccueil = ({ user, biens, candidatures, setActiveTab, styles: s }: OngletAccueilProps) => {
  const hasBiens = biens.length > 0;
  const countKyc = candidatures.filter(c => c.statut === 'En attente').length;

  const ModuleCard = ({
    icon, title, sub, tags, locked, lockedMsg, onAction, actionLabel,
  }: {
    icon: string; title: string; sub: string; tags: string[];
    locked: boolean; lockedMsg?: string; onAction?: () => void; actionLabel?: string;
  }) => (
    <div className="hom-module-card" style={s.moduleCard}>
      <div style={s.mcIcon}>
        <i className={`ti ${icon}`} style={{ fontSize: 18, color: '#D4A017' }} aria-hidden="true" />
      </div>
      <div style={s.mcTitle}>{title}</div>
      <div style={s.mcSub}>{sub}</div>
      <div style={s.mcActions}>
        {tags.map((t) => <span key={t} style={s.mcTag}>{t}</span>)}
      </div>
      {locked ? (
        <button style={s.btnLocked} disabled>
          <i className="ti ti-lock" style={{ fontSize: 13 }} aria-hidden="true" />
          {lockedMsg}
        </button>
      ) : (
        <button style={s.btnGold} onClick={onAction}>
          <i className="ti ti-plus" style={{ fontSize: 13 }} aria-hidden="true" />
          {actionLabel}
        </button>
      )}
    </div>
  );

  const FlowStep = ({ num, title, sub }: { num: number; title: string; sub: string }) => (
    <div style={s.flowStep}>
      <div style={s.stepNum}>{num}</div>
      <div style={s.stepText}>
        <strong style={{ color: 'rgba(255,255,255,0.75)', fontWeight: 500, display: 'block', marginBottom: 2 }}>
          {title}
        </strong>
        {sub}
      </div>
    </div>
  );

  const EmptyState = ({ icon, text }: { icon: string; text: string }) => (
    <div style={s.emptyState}>
      <i className={`ti ${icon}`} style={{ fontSize: 28, color: 'rgba(255,255,255,0.12)' }} aria-hidden="true" />
      <p style={{ fontSize: 12, color: 'rgba(255,255,255,0.2)', textAlign: 'center', lineHeight: 1.5, margin: 0 }}>{text}</p>
    </div>
  );

  return (
    <>
      <div style={s.emptyBanner}>
        <div style={s.emptyBannerIcon}>
          <i className="ti ti-home-plus" style={{ fontSize: 22, color: '#D4A017' }} aria-hidden="true" />
        </div>
        <div>
          <div style={{ fontSize: 14, color: 'rgba(255,255,255,0.8)', fontWeight: 500, marginBottom: 4 }}>
            Bienvenue, {user.prenom} 👋
          </div>
          <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.35)', lineHeight: 1.6 }}>
            Commencez par ajouter un bien immobilier. Une fois le bien créé, vous pourrez rédiger un contrat
            et associer un locataire — son dashboard se remplira automatiquement.
          </div>
        </div>
      </div>

      <div style={s.modulesGrid}>
        <ModuleCard
          icon="ti-building" title="Mes biens"
          sub={hasBiens ? `${biens.length} bien(s) actif(s) sur votre catalogue.` : "Aucun bien enregistré."}
          tags={['Créer', 'Modifier', 'Supprimer']}
          locked={false} actionLabel="Gérer les biens" onAction={() => setActiveTab('biens')}
        />
        <ModuleCard
          icon="ti-file-text" title="Contrats"
          sub="Rédigez un contrat pour lier un locataire à un bien. Les données apparaîtront sur son dashboard."
          tags={['Créer', 'Modifier', 'Supprimer']}
          locked={!hasBiens} lockedMsg="Nécessite au moins un bien"
          onAction={() => setActiveTab('contrats')}
        />
        <ModuleCard
          icon="ti-users" title="Locataires (KYC)"
          sub={`${countKyc} dossier(s) en attente de traitement et de validation.`}
          tags={['Consulter', 'Valider', 'Rejeter']}
          locked={false} actionLabel="Gérer KYC" onAction={() => setActiveTab('kyc')}
        />
        <ModuleCard icon="ti-credit-card" title="Paiements" sub="Enregistrez les paiements reçus." tags={['Consulter']} locked lockedMsg="Nécessite un contrat" />
        <ModuleCard icon="ti-receipt" title="Quittances" sub="Générez et envoyez les quittances." tags={['Générer']} locked lockedMsg="Nécessite un paiement" />
        <ModuleCard icon="ti-tool" title="Incidents" sub="Traitez les incidents signalés." tags={['Consulter']} locked lockedMsg="Nécessite un contrat" />
      </div>

      <div style={s.row2}>
        <div style={s.panel}>
          <div style={s.panelTitle}>
            <i className="ti ti-map" style={{ fontSize: 14 }} aria-hidden="true" /> Par où commencer ?
          </div>
          <FlowStep num={1} title="Ajouter un bien immobilier" sub="Adresse, type, montant du loyer, description." />
          <FlowStep num={2} title="Valider le KYC du locataire" sub="Vérifier et approuver le dossier du candidat." />
          <FlowStep num={3} title="Créer un contrat" sub="Lier le locataire au bien — son dashboard s'activera." />
        </div>
        <div style={s.panel}>
          <div style={s.panelTitle}>
            <i className="ti ti-chart-bar" style={{ fontSize: 14 }} aria-hidden="true" /> Rapports
          </div>
          <EmptyState icon="ti-chart-bar" text="Les rapports apparaîtront ici une fois vos premiers paiements enregistrés." />
        </div>
      </div>
    </>
  );
};