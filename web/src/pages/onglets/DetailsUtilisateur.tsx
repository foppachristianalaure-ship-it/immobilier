import React, { useEffect, useState } from 'react';

export const DetailsUtilisateur = ({ user, onClose }: { user: any, onClose: () => void }) => {
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    fetch(`http://localhost:3001/api/admin/utilisateur-details/${user.id}`)
      .then(res => res.json())
      .then(json => setData(json))
      .catch(err => console.error("Erreur chargement détails:", err));
  }, [user.id]);

  return (
    <div style={s.overlay} onClick={onClose}>
      <div style={s.modal} onClick={e => e.stopPropagation()}>
        <h3 style={{ color: '#D4A017', marginBottom: 20 }}>Dossier : {user.prenom} {user.nom}</h3>
        
        {!data ? <p>Chargement des données...</p> : (
          <div style={{ color: '#fff', fontSize: 13 }}>
            <p><strong>Email:</strong> {data.email}</p>
            <p><strong>Rôle:</strong> {data.role}</p>
            
            <hr style={{ border: '0', borderTop: '1px solid #1a2234', margin: '20px 0' }}/>
            
            {/* Affichage des détails pour LOCATAIRE */}
            {data.role === 'LOCATAIRE' && (
              <>
                <p><strong>Demandes ({data.demandes?.length || 0}) :</strong></p>
                {data.demandes?.map((d: any, i: number) => <div key={i}>• {d.nom_bien} ({d.statut})</div>)}
                
                <p style={{marginTop: 15}}><strong>Contrats ({data.contrats?.length || 0}) :</strong></p>
                {data.contrats?.map((c: any, i: number) => <div key={i}>• {c.nom_bien}</div>)}
              </>
            )}
            
            {/* Affichage des détails pour PROPRIÉTAIRE */}
            {data.role === 'PROPRIETAIRE' && (
              <>
                <p><strong>Biens mis en ligne ({data.biens_pro?.length || 0}) :</strong></p>
                {data.biens_pro?.map((b: any, i: number) => <div key={i}>• {b.nom}</div>)}
              </>
            )}
          </div>
        )}
        <button onClick={onClose} style={s.btn}>Fermer</button>
      </div>
    </div>
  );
};

const s: any = {
  overlay: { position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.85)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000 },
  modal: { background: '#080e1a', padding: 30, borderRadius: 12, border: '1px solid #D4A017', width: '400px', maxHeight: '80vh', overflowY: 'auto' },
  btn: { background: '#D4A017', border: 'none', padding: '8px 16px', borderRadius: 6, cursor: 'pointer', marginTop: 20, color: '#000', fontWeight: 'bold', width: '100%' }
};

export default DetailsUtilisateur;