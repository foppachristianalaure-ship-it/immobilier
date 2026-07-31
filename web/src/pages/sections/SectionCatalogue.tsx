import React, { useState, useEffect } from 'react';

interface Bien {
  id: string;
  nom: string;
  adresse: string;
  loyer: string;
  type: string;
  description: string;
  url_image?: string;
  statut: string;
}

interface Candidature {
  idBien: string;
  idLocataire: number;
}

interface SectionCatalogueProps {
  biensDisponibles: Bien[];
  mesCandidatures: Candidature[];
  userId: string;
  onPostuler: (bien: Bien) => void;
  styles: Record<string, React.CSSProperties>;
}

export const SectionCatalogue = ({ mesCandidatures, userId, onPostuler, styles }: SectionCatalogueProps) => {
  const [biensDisponibles, setBiensDisponibles] = useState<Bien[]>([]);
  const [loading, setLoading] = useState(true);
  const [recherche, setRecherche] = useState('');
  const [filtreType, setFiltreType] = useState('Tous');
  const [filtreStatut, setFiltreStatut] = useState('Tous');

  // Récupération des biens depuis la base de données SQL via l'API
  useEffect(() => {
    const fetchBiens = async () => {
      try {
        const response = await fetch('http://localhost:3001/api/catalogue-biens');
        const data = await response.json();
        setBiensDisponibles(data);
      } catch (err) {
        console.error("Erreur lors de la récupération des biens :", err);
      } finally {
        setLoading(false);
      }
    };
    fetchBiens();
  }, []);

  const biensFiltres = biensDisponibles.filter(bien => {
    const correspondRecherche = 
      bien.nom.toLowerCase().includes(recherche.toLowerCase()) ||
      bien.adresse.toLowerCase().includes(recherche.toLowerCase());
      
    const correspondType = filtreType === 'Tous' || bien.type === filtreType;
    const correspondStatut = filtreStatut === 'Tous' || bien.statut === filtreStatut;

    return correspondRecherche && correspondType && correspondStatut;
  });

  if (loading) return <div style={{ color: '#fff', textAlign: 'center', padding: 20 }}>Chargement du catalogue...</div>;

  return (
    <div style={styles.panel}>
      <div style={styles.panelTitle}>
        <i className="ti ti-building-community" /> Logements disponibles sur HOM ({biensFiltres.length})
      </div>
      
      <p style={{ fontSize: 12, color: 'rgba(255,255,255,0.4)', marginBottom: 16 }}>
        Dès qu'un propriétaire publie un bien immobilier sur la plateforme, il apparaît ici en temps réel pour tous les locataires.
      </p>

      {/* Barre de recherche et filtres */}
      <div style={{ display: 'flex', gap: 10, marginBottom: 20 }}>
        <div style={{ position: 'relative', flex: 2 }}>
          <i className="ti ti-search" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'rgba(255,255,255,0.3)', fontSize: 14 }} />
          <input
            type="text"
            placeholder="Rechercher par nom, quartier ou adresse..."
            value={recherche}
            onChange={(e) => setRecherche(e.target.value)}
            style={{ width: '100%', background: '#080e1a', border: '1px solid rgba(255,255,255,0.08)', padding: '10px 12px 10px 36px', borderRadius: 8, color: '#fff', fontSize: 12, outline: 'none' }}
          />
        </div>

        <select value={filtreType} onChange={(e) => setFiltreType(e.target.value)} style={{ flex: 1, background: '#080e1a', border: '1px solid rgba(255,255,255,0.08)', padding: '0 12px', borderRadius: 8, color: '#fff', fontSize: 12, cursor: 'pointer' }}>
          <option value="Tous">Tous les types</option>
          <option value="Appartement">Appartement</option>
          <option value="Studio">Studio</option>
          <option value="Villa">Villa</option>
          <option value="Chambre">Chambre</option>
        </select>

        <select value={filtreStatut} onChange={(e) => setFiltreStatut(e.target.value)} style={{ flex: 1, background: '#080e1a', border: '1px solid rgba(255,255,255,0.08)', padding: '0 12px', borderRadius: 8, color: '#fff', fontSize: 12, cursor: 'pointer' }}>
          <option value="Tous">Tous les statuts</option>
          <option value="Disponible">Disponible</option>
          <option value="Loué">Occupé / Loué</option>
        </select>
      </div>

      {/* Grille des biens */}
      {biensFiltres.length === 0 ? (
        <div style={{ padding: '40px 0', textAlign: 'center' }}>
          <i className="ti ti-building-broadcast-off" style={{ fontSize: 28, color: 'rgba(255,255,255,0.2)' }} />
          <p style={{ fontSize: 13, color: 'rgba(255,255,255,0.4)' }}>Aucun bien ne correspond à vos critères.</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
          {biensFiltres.map(bien => {
            // Remplacez la ligne 109 par celle-ci :
const aDejaPostule = (mesCandidatures || []).some(c => c.idBien === bien.id && c.idLocataire === Number(userId));
            
            return (
              <div key={bien.id} style={styles.catalogueCard}>
                <div style={{ width: '100%', height: 130, borderRadius: 8, overflow: 'hidden', marginBottom: 8, background: '#080e1a' }}>
                  <img 
                    src={bien.url_image || 'https://images.unsplash.com/photo-1564013799919-ab600027ffc6'} 
                    alt={bien.nom} 
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={styles.typeTag}>{bien.type}</span>
                  <span style={{ ...styles.dispoBadge, background: bien.statut === 'Disponible' ? 'rgba(29,158,117,0.12)' : 'rgba(226,75,74,0.12)', color: bien.statut === 'Disponible' ? '#5DCAA5' : '#F09595' }}>{bien.statut}</span>
                </div>
                <div style={styles.bienTitle}>{bien.nom}</div>
                <div style={styles.bienAddress}><i className="ti ti-map-pin" /> {bien.adresse}</div>
                <div style={styles.bienDesc}>{bien.description || 'Aucune description fournie.'}</div>
                
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 'auto', paddingTop: 10, borderTop: '1px solid rgba(255,255,255,0.04)' }}>
                  <div style={styles.bienPrice}>{parseInt(bien.loyer || '0').toLocaleString()} FCFA</div>
                  <button 
                    onClick={() => onPostuler(bien)} 
                    disabled={aDejaPostule || bien.statut !== 'Disponible'}
                    style={{ ...styles.btnOutlineSmall, ...(aDejaPostule || bien.statut !== 'Disponible' ? styles.btnDisabled : {}) }}
                  >
                    {bien.statut !== 'Disponible' ? 'Loué' : aDejaPostule ? '✓ Candidature envoyée' : 'Postuler'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};