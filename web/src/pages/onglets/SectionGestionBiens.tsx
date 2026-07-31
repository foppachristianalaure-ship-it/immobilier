import React, { useState, useEffect } from 'react';

// Interface correspondant à la structure de données attendue
interface Bien {
  id: string;
  nom: string;
  adresse: string;
  loyer: string;
  type: string;
  description: string;
  url_image?: string;
  statut: string;
  proprio_nom?: string;
  proprio_prenom?: string;
  proprio_email?: string;
  proprio_telephone?: string;
}

export const SectionGestionBiens = () => {
  const [biens, setBiens] = useState<Bien[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Appel à la route backend que nous avons définie
    fetch('http://localhost:3001/api/admin/biens-complets')
      .then(res => res.json())
      .then(data => {
        // Sécurité : on s'assure de toujours travailler avec un tableau
        setBiens(Array.isArray(data) ? data : []);
      })
      .catch(err => console.error("Erreur récupération biens:", err))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div style={{ color: '#fff', padding: 20 }}>Chargement du parc immobilier...</div>;

  return (
    <div style={styles.container}>
      <h2 style={styles.title}>Parc Immobilier HOM</h2>
      
      {biens.length === 0 ? (
        <p style={{ color: '#aaa' }}>Aucun bien trouvé dans la base de données.</p>
      ) : (
        <div style={styles.grid}>
          {biens.map(bien => (
            <div key={bien.id} style={styles.card}>
              <div style={styles.imageContainer}>
                <img 
                  src={bien.url_image || 'https://images.unsplash.com/photo-1564013799919-ab600027ffc6'} 
                  alt={bien.nom} 
                  style={styles.image} 
                />
              </div>

              <div style={styles.cardContent}>
                <h3 style={styles.bienTitle}>{bien.nom}</h3>
                <p style={styles.address}><i className="ti ti-map-pin" /> {bien.adresse}</p>

                {/* Bloc d'informations Propriétaire */}
                <div style={styles.proprioBox}>
                  <div style={styles.proprioLabel}>PROPRIÉTAIRE</div>
                  <div style={styles.proprioInfo}><i className="ti ti-user" /> {bien.proprio_prenom} {bien.proprio_nom}</div>
                  <div style={styles.proprioInfo}><i className="ti ti-mail" /> {bien.proprio_email}</div>
                  <div style={styles.proprioInfo}><i className="ti ti-phone" /> {bien.proprio_telephone || 'Non renseigné'}</div>
                </div>

                <div style={styles.footer}>
                  <span style={styles.price}>{parseInt(bien.loyer || '0').toLocaleString()} FCFA</span>
                  <span style={{ 
                    ...styles.status, 
                    color: bien.statut === 'Disponible' ? '#5DCAA5' : '#F09595' 
                  }}>
                    {bien.statut}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

// Styles optimisés pour ton dashboard
const styles: any = {
  container: { padding: '20px' },
  title: { color: '#D4A017', fontFamily: "'Cormorant Garamond'", fontSize: 24, marginBottom: 20 },
  grid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 20 },
  card: { background: '#080e1a', borderRadius: 12, border: '1px solid rgba(212,160,23,0.1)', overflow: 'hidden' },
  imageContainer: { width: '100%', height: 160, overflow: 'hidden' },
  image: { width: '100%', height: '100%', objectFit: 'cover' },
  cardContent: { padding: 16 },
  bienTitle: { color: '#fff', margin: '0 0 8px 0', fontSize: 16 },
  address: { color: '#aaa', fontSize: 12, marginBottom: 12 },
  proprioBox: { background: 'rgba(212,160,23,0.05)', padding: 12, borderRadius: 8, border: '1px solid rgba(212,160,23,0.1)' },
  proprioLabel: { color: '#D4A017', fontSize: 10, fontWeight: 'bold', marginBottom: 6 },
  proprioInfo: { fontSize: 12, color: '#fff', marginBottom: 4, display: 'flex', alignItems: 'center', gap: 6 },
  footer: { marginTop: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid #1a2234', paddingTop: 12 },
  price: { color: '#fff', fontWeight: 'bold' },
  status: { fontSize: 11, fontWeight: 'bold' }
};

export default SectionGestionBiens;