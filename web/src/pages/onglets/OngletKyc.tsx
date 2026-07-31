import React, { useState, useEffect } from 'react';
import { eventBus } from './eventBus';

interface Candidature {
  id: string;
  bien_id: string;
  locataire_id: string;
  date_postulation: string;
  statut: 'EN_ATTENTE' | 'ACCEPTE' | 'REFUSE';
  profession?: string;
  age?: number;
  occupants?: string;
  duree?: string;
  date_amenagement?: string;
  nomLocataire?: string;
  // Champs utilisés pour préremplir le contrat côté OngletContrats.
  // Vérifie que ton endpoint /api/admin/candidatures les renvoie bien.
  nom_locataire?: string;
  prenom_locataire?: string;
  email_locataire?: string;
  telephone_locataire?: string;
}

interface Bien {
  id: string;
  nom: string;
}

export const OngletKyc = ({ styles: s }: { styles: any }) => {
  const [candidatures, setCandidatures] = useState<Candidature[]>([]);
  const [biens, setBiens] = useState<Bien[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [resCand, resBiens] = await Promise.all([
          fetch('http://localhost:3001/api/admin/candidatures', { credentials: 'include' }),
          fetch('http://localhost:3001/api/admin/biens-complets', { credentials: 'include' })
        ]);
        setCandidatures(await resCand.json());
        setBiens(await resBiens.json());
      } catch (err) {
        console.error("Erreur chargement données:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const handleTraitement = async (id: string, nouveauStatut: string) => {
    const cand = candidatures.find(c => c.id === id);
    if (!cand) return;

    // Cas ACCEPTE : on ne crée PAS le contrat ici. On redirige vers l'onglet
    // Contrats avec les infos de la candidature pré-remplies ; c'est le clic
    // sur "Valider" là-bas qui écrira réellement en base.
    if (nouveauStatut === 'ACCEPTE') {
      eventBus.dispatch('CANDIDATURE_ACCEPTEE', cand);
      eventBus.dispatch('NAVIGUER_ONGLET', { onglet: 'contrats' });
      return;
    }

    // Cas REFUSE : mise à jour directe du statut via la route transactionnelle
    // existante (elle gère déjà REFUSE sans créer de contrat).
    try {
      const response = await fetch(`http://localhost:3001/api/traiter-candidature-et-generer-contrat/${id}`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ statut: nouveauStatut }),
      });

      if (!response.ok) throw new Error("Erreur serveur");

      setCandidatures(cands => cands.map(c => c.id === id ? { ...c, statut: nouveauStatut as any } : c));
    } catch (err) {
      alert("Erreur lors de la mise à jour");
      console.error(err);
    }
  };

  if (loading) return <div style={{ color: '#fff', padding: 20 }}>Chargement des dossiers...</div>;

  return (
    <div style={s.panel}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <h2 style={s.panelTitle}>Dossiers KYC</h2>
        <button style={{ background: 'transparent', border: '1px solid #333', color: '#fff', padding: '5px 15px', borderRadius: 4 }}>
          <i className="ti ti-bell" /> Notifications
        </button>
      </div>

      <p style={{ color: '#aaa', fontSize: 14, marginBottom: 20 }}>
        Cliquez sur "Accepter" pour passer à l'onglet Contrats et finaliser le bail avant validation en base.
      </p>

      <div style={{ display: 'flex', gap: 15, marginBottom: 20 }}>
        <input type="text" placeholder="Rechercher un locataire par son nom..." style={{ ...s.input, flex: 2 }} />
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 15 }}>
        {candidatures.map((cand) => {
          const bien = biens.find(b => String(b.id) === String(cand.bien_id));

          return (
            <div key={cand.id} style={{ ...s.candCard, border: '1px solid #D4A017', padding: 20, borderRadius: 8 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                <span style={{color: '#fff', fontSize: 16, fontWeight: 600 }}>{cand.nomLocataire || "Locataire : " + cand.nom_locataire + " " + cand.prenom_locataire}</span>
                <span style={{ background: '#5e756f', color: '#5DCAA5', padding: '4px 12px', borderRadius: 4, fontSize: 12 }}>{cand.statut}</span>
              </div>

              <div style={{ color: '#aaa', fontSize: 13, marginBottom: 20 }}>
                Bien visé : <span style={{ color: '#fff' }}>{bien?.nom || 'Non spécifié'}</span>
              </div>
               <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px 40px', background: 'rgba(0,0,0,0.2)', padding: 20, borderRadius: 8 }}>
                <div>
                  <div style={{ color: '#aaa', fontSize: 10, textTransform: 'uppercase' }}>Profession :</div>
                  <div style={{ color: '#cdb8b8', fontWeight: 600 }}>{cand.profession || 'Non renseigné'}</div>
                </div>
                <div>
                  <div style={{ color: '#aaa', fontSize: 10, textTransform: 'uppercase' }}>Âge du locataire :</div>
                  <div style={{ color: '#cdb8b8', fontWeight: 600 }}>{cand.age ? cand.age + ' ans' : 'N/A'}</div>
                </div>
                <div>
                  <div style={{ color: '#aaa', fontSize: 10, textTransform: 'uppercase' }}>Nombre d'occupants :</div>
                  <div style={{ color: '#cdb8b8', fontWeight: 600 }}>{cand.occupants || 'Non renseigné'}</div>
                </div>
                <div>
                  <div style={{ color: '#aaa', fontSize: 10, textTransform: 'uppercase' }}>Durée de bail souhaitée :</div>
                  <div style={{ color: '#D4A017', fontWeight: 600 }}>{cand.duree || 'N/A'}</div>
                </div>
                <div>
                  <div style={{ color: '#aaa', fontSize: 10, textTransform: 'uppercase' }}>Date d'aménagement ciblée :</div>
                  <div style={{ color: '#5DCAA5', fontWeight: 600 }}>{cand.date_amenagement || 'Non définie'}</div>
                </div>
              </div>

              {cand.statut === 'EN_ATTENTE' && (
                <div style={{ display: 'flex', gap: 10, marginTop: 20 }}>
                  <button onClick={() => handleTraitement(cand.id, 'REFUSE')} style={{ background: '#F09595', border: 'none', padding: '8px 16px', borderRadius: 4, cursor: 'pointer' }}>
                    Rejeter
                  </button>
                  <button onClick={() => handleTraitement(cand.id, 'ACCEPTE')} style={{ background: '#5DCAA5', border: 'none', padding: '8px 16px', borderRadius: 4, cursor: 'pointer' }}>
                    Accepter
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default OngletKyc;
