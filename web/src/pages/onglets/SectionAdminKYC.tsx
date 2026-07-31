import React, { useEffect, useState } from 'react';

export const SectionAdminKYC = () => {
  const [demandes, setDemandes] = useState<any[]>([]);
  const [motifsRefus, setMotifsRefus] = useState<Record<number, string>>({});

  useEffect(() => {
    fetch('http://localhost:3001/api/admin/demandes-kyc')
      .then(res => res.json())
      .then(data => setDemandes(data))
      .catch(err => console.error("Erreur chargement:", err));
  }, []);

 const handleStatut = async (userId: number, nouveauStatut: string) => {
  const motif = motifsRefus[userId] || 'Aucun motif précisé';
  
  try {
    const response = await fetch('http://localhost:3001/api/admin/update-kyc', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId, nouveauStatut, motif })
    });
    
    const result = await response.json(); // Lire la réponse du serveur
    
    if (response.ok) {
      setDemandes(demandes.filter(d => d.id !== userId));
    } else {
      console.error("Erreur serveur:", result.message);
      alert("Erreur: " + result.message);
    }
  } catch (err) {
    console.error("Erreur réseau:", err);
  }
};

  return (
    <div style={{ padding: '20px', color: '#fff' }}>
      <h3 style={{ color: '#D4A017', marginBottom: 20 }}>Dossiers en attente de vérification</h3>
      {demandes.length === 0 ? (
        <p style={{ color: 'rgba(255,255,255,0.4)' }}>Aucun dossier en attente.</p>
      ) : (
        demandes.map((d) => (
          <div key={d.id} style={{ background: 'rgba(255,255,255,0.03)', padding: '20px', marginBottom: '20px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.06)' }}>
            <div style={{ marginBottom: 15 }}>
              <strong style={{ display: 'block', fontSize: 16 }}>{d.prenom} {d.nom}</strong>
              <span style={{ fontSize: 12, color: 'rgba(255,255,255,0.4)' }}>{d.email}</span>
            </div>
            
            {/* Affichage des images */}
            <div style={{ display: 'flex', gap: '20px', marginBottom: '20px' }}>
              <div>
                <p style={{ fontSize: 10, color: '#D4A017', marginBottom: 5, textTransform: 'uppercase' }}>Selfie :</p>
                <img 
                  src={`http://localhost:3001/${d.selfie_path.replace(/\\/g, '/')}`} 
                  alt="Selfie" 
                  style={{ width: '150px', height: '150px', objectFit: 'cover', borderRadius: '8px', cursor: 'pointer' }}
                  onClick={() => window.open(`http://localhost:3001/${d.selfie_path.replace(/\\/g, '/')}`, '_blank')}
                />
              </div>
              <div>
                <p style={{ fontSize: 10, color: '#D4A017', marginBottom: 5, textTransform: 'uppercase' }}>Pièce d'identité :</p>
                <img 
                  src={`http://localhost:3001/${d.piece_id_path.replace(/\\/g, '/')}`} 
                  alt="Pièce ID" 
                  style={{ width: '150px', height: '150px', objectFit: 'cover', borderRadius: '8px', cursor: 'pointer' }}
                  onClick={() => window.open(`http://localhost:3001/${d.piece_id_path.replace(/\\/g, '/')}`, '_blank')}
                />
              </div>
            </div>

            <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
              <button 
                onClick={() => handleStatut(d.id, 'VALIDE')} 
                style={{ background: '#1d9e75', border: 'none', color: '#fff', padding: '8px 16px', borderRadius: 6, cursor: 'pointer' }}
              >
                Valider
              </button>

              <input 
                placeholder="Motif si refus..." 
                onChange={(e) => setMotifsRefus({...motifsRefus, [d.id]: e.target.value})}
                style={{ background: '#080e1a', border: '1px solid #1a2234', color: '#fff', padding: '8px 10px', borderRadius: 6, flex: 1 }}
              />

              <button 
                onClick={() => handleStatut(d.id, 'REFUSE')} 
                style={{ background: 'transparent', border: '1px solid #c0392b', color: '#F09595', padding: '8px 16px', borderRadius: 6, cursor: 'pointer' }}
              >
                Refuser
              </button>
            </div>
          </div>
        ))
      )}
    </div>
  );
};
export default SectionAdminKYC;