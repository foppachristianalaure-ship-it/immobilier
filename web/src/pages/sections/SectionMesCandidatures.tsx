import React from 'react';
import type { Candidature, Bien } from '../dashboardloc'; 

interface SectionMesCandidaturesProps {
  mesCandidatures: Candidature[];
  setMesCandidatures: React.Dispatch<React.SetStateAction<Candidature[]>>;
  tousLesBiens: Bien[];
  styles: Record<string, React.CSSProperties>;
}

export const SectionMesCandidatures = ({ mesCandidatures, setMesCandidatures, styles }: SectionMesCandidaturesProps) => {
  
  const handleRetirer = async (idCandidature: number) => {
    if (window.confirm("Êtes-vous sûr de vouloir retirer cette candidature ?")) {
      try {
        const response = await fetch(`http://localhost:3001/api/candidatures/${idCandidature}`, {
          method: 'DELETE'
        });

        if (response.ok) {
          setMesCandidatures(mesCandidatures.filter((c) => c.id !== idCandidature));
        } else {
          alert("Erreur lors de la suppression.");
        }
      } catch (error) {
        console.error("Erreur lors de la suppression :", error);
      }
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={styles.panelTitle}>Historique de mes candidatures</div>
      
      {!mesCandidatures || mesCandidatures.length === 0 ? (
        <div style={styles.panel}>Aucune candidature enregistrée pour le moment.</div>
      ) : (
        mesCandidatures.map((c: any) => {
          // Normalisation robuste du statut
          const statutBrut = (c.statut || '').toLowerCase().replace(' ', '_');
          const estEnAttente = statutBrut === 'en_attente' || statutBrut === 'en attente';
          
          const nomDuBien = c.bien_nom || 'Logement inconnu';

          return (
            <div key={c.id} style={styles.panel}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 15 }}>
                <div>
                  <div style={{ fontSize: 16, fontWeight: 600, color: '#fff' }}>{nomDuBien}</div>
                  <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.4)' }}>{c.adresse_bien || ''}</div>
                </div>
                
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 8 }}>
                  <div style={{
                    padding: '4px 12px', borderRadius: 20, fontSize: 11, fontWeight: 700,
                    background: c.statut === 'ACCEPTÉ' ? 'rgba(29,158,117,0.15)' : c.statut === 'REFUSÉ' ? 'rgba(226,75,74,0.15)' : 'rgba(212,160,23,0.15)',
                    color: c.statut === 'ACCEPTÉ' ? '#5DCAA5' : c.statut === 'REFUSÉ' ? '#F09595' : '#D4A017'
                  }}>
                    {c.statut?.toUpperCase() || 'EN ATTENTE'}
                  </div>
                  
                  {estEnAttente && (
                    <button 
                      onClick={() => handleRetirer(c.id)}
                      style={{ ...styles.btnOutlineSmall, borderColor: '#e24b4a', color: '#e24b4a', fontSize: 10, padding: '2px 8px', cursor: 'pointer' }}
                    >
                      Retirer
                    </button>
                  )}
                </div>
              </div>
              
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 15, borderTop: '1px solid rgba(255, 255, 255, 0.1)', paddingTop: 15 }}>
                <div><div style={{ fontSize: 9, color: '#888', textTransform: 'uppercase' }}>Profession</div><div style={{ fontSize: 12, color: '#fff' }}>{c.profession}</div></div>
                <div><div style={{ fontSize: 9, color: '#888', textTransform: 'uppercase' }}>Âge</div><div style={{ fontSize: 12, color: '#fff' }}>{c.age} ans</div></div>
                <div><div style={{ fontSize: 9, color: '#888', textTransform: 'uppercase' }}>Personnes</div><div style={{ fontSize: 12, color: '#fff' }}>{c.occupants}</div></div>
                <div><div style={{ fontSize: 9, color: '#888', textTransform: 'uppercase' }}>Durée</div><div style={{ fontSize: 12, color: '#fff' }}>{c.duree} mois</div></div>
              </div>
            </div>
          );
        })
      )}
    </div>
  );
};