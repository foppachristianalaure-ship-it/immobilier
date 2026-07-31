import React, { useState, useEffect } from 'react';

const API_BASE = 'http://localhost:3001/api';
const FICHIERS_BASE = 'http://localhost:3001/';

export const OngletDocuments = ({ user }: { user: any }) => {
  const [selfie, setSelfie] = useState<File | null>(null);
  const [piece, setPiece] = useState<File | null>(null);
  const [apercuSelfie, setApercuSelfie] = useState<string | null>(null);
  const [apercuPiece, setApercuPiece] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [statut, setStatut] = useState<string | null>(null);
  const [selfiePathEnvoye, setSelfiePathEnvoye] = useState<string | null>(null);
  const [piecePathEnvoyee, setPiecePathEnvoyee] = useState<string | null>(null);

  useEffect(() => {
    fetch(`${API_BASE}/kyc-status/${user.id}`)
      .then((res) => res.json())
      .then((data) => {
        setStatut(data.statut);
        setSelfiePathEnvoye(data.selfie_path || null);
        setPiecePathEnvoyee(data.piece_id_path || null);
      })
      .catch((err) => console.error("Erreur chargement statut", err));
  }, [user.id]);

  // Génère un aperçu local dès qu'un fichier est choisi, et libère la
  // mémoire de l'aperçu précédent pour éviter les fuites.
  const choisirSelfie = (fichier: File | null) => {
    if (apercuSelfie) URL.revokeObjectURL(apercuSelfie);
    setSelfie(fichier);
    setApercuSelfie(fichier ? URL.createObjectURL(fichier) : null);
  };

  const choisirPiece = (fichier: File | null) => {
    if (apercuPiece) URL.revokeObjectURL(apercuPiece);
    setPiece(fichier);
    setApercuPiece(fichier ? URL.createObjectURL(fichier) : null);
  };

  useEffect(() => {
    return () => {
      if (apercuSelfie) URL.revokeObjectURL(apercuSelfie);
      if (apercuPiece) URL.revokeObjectURL(apercuPiece);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleUpload = async () => {
    if (!selfie || !piece) {
      alert("Veuillez sélectionner les deux fichiers.");
      return;
    }

    setLoading(true);
    const formData = new FormData();
    formData.append('userId', user.id.toString());
    formData.append('selfie', selfie);
    formData.append('piece', piece);

    try {
      const response = await fetch(`${API_BASE}/upload-kyc`, {
        method: 'POST',
        body: formData,
      });

      const data = await response.json();
      if (response.ok) {
        setStatut('EN_ATTENTE');
        setMessage("Succès : Documents envoyés et en attente de vérification.");
      } else {
        setMessage("Erreur : " + data.message);
      }
    } catch (err) {
      setMessage("Une erreur est survenue lors de l'envoi.");
    } finally {
      setLoading(false);
    }
  };

  const carteImage = (label: string, url: string) => (
    <div>
      <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.5)', marginBottom: 6 }}>{label}</div>
      <img
        src={url}
        alt={label}
        style={{ width: '100%', maxWidth: 220, borderRadius: 8, border: '1px solid rgba(255,255,255,0.15)', display: 'block' }}
      />
    </div>
  );

  // AFFICHAGE SI STATUT DÉJÀ ENREGISTRÉ (en attente uniquement — un dossier
  // refusé retombe plus bas sur le formulaire pour permettre un nouvel envoi)
  if (statut && statut !== 'NON_ENVOYE' && statut !== 'REFUSE' && statut !== 'VALIDE') {
    return (
      <div style={{ padding: '20px', background: '#0b1220', borderRadius: '12px', color: '#fff', border: '1px solid rgba(255,255,255,0.1)' }}>
        <h3>État de votre dossier</h3>
        <p>Votre statut actuel est : <strong style={{ color: '#D4A017' }}>{statut}</strong></p>
        <p style={{ fontSize: '14px', opacity: 0.7, marginBottom: 20 }}>Merci de patienter pendant la vérification par notre équipe.</p>

        {(selfiePathEnvoye || piecePathEnvoyee) && (
          <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap' }}>
            {selfiePathEnvoye && carteImage('Selfie envoyé', `${FICHIERS_BASE}${selfiePathEnvoye}`)}
            {piecePathEnvoyee && carteImage("Pièce d'identité envoyée", `${FICHIERS_BASE}${piecePathEnvoyee}`)}
          </div>
        )}
      </div>
    );
  }

  if (statut === 'VALIDE') {
    return (
      <div style={{ padding: '20px', background: '#0b1220', borderRadius: '12px', color: '#fff', border: '1px solid rgba(255,255,255,0.1)' }}>
        <h3>État de votre dossier</h3>
        <p>Votre statut actuel est : <strong style={{ color: '#D4A017' }}>{statut}</strong></p>
        <p style={{ fontSize: '14px', opacity: 0.7, marginBottom: 20 }}>Merci d'avoir soumis vos documents.</p>

        {(selfiePathEnvoye || piecePathEnvoyee) && (
          <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap' }}>
            {selfiePathEnvoye && carteImage('Selfie envoyé', `${FICHIERS_BASE}${selfiePathEnvoye}`)}
            {piecePathEnvoyee && carteImage("Pièce d'identité envoyée", `${FICHIERS_BASE}${piecePathEnvoyee}`)}
          </div>
        )}
      </div>
    );
  }

  // AFFICHAGE DU FORMULAIRE SI NON ENVOYÉ
  return (
    <div style={{ padding: '20px', background: '#0b1220', borderRadius: '12px', color: '#fff', border: '1px solid rgba(255,255,255,0.1)' }}>
      <h3>Mes Documents</h3>
      <p style={{ fontSize: '14px', color: 'rgba(255,255,255,0.6)', marginBottom: '20px' }}>
        Soumettez vos justificatifs pour la validation de votre profil.
      </p>

      <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap' }}>
        <div style={{ marginBottom: '15px', flex: '1 1 220px' }}>
          <label>Selfie :</label>
          <input
            type="file"
            accept="image/*"
            onChange={(e) => choisirSelfie(e.target.files?.[0] || null)}
            style={{ display: 'block', marginTop: '5px', marginBottom: 10 }}
          />
          {apercuSelfie && (
            <img
              src={apercuSelfie}
              alt="Aperçu selfie"
              style={{ width: '100%', maxWidth: 220, borderRadius: 8, border: '1px solid rgba(255,255,255,0.15)', display: 'block' }}
            />
          )}
        </div>

        <div style={{ marginBottom: '20px', flex: '1 1 220px' }}>
          <label>Pièce d'identité :</label>
          <input
            type="file"
            accept="image/*"
            onChange={(e) => choisirPiece(e.target.files?.[0] || null)}
            style={{ display: 'block', marginTop: '5px', marginBottom: 10 }}
          />
          {apercuPiece && (
            <img
              src={apercuPiece}
              alt="Aperçu pièce d'identité"
              style={{ width: '100%', maxWidth: 220, borderRadius: 8, border: '1px solid rgba(255,255,255,0.15)', display: 'block' }}
            />
          )}
        </div>
      </div>

      <button onClick={handleUpload} disabled={loading} style={{ padding: '10px 20px', cursor: 'pointer', background: '#D4A017', border: 'none', borderRadius: '4px', fontWeight: 600 }}>
        {loading ? "Envoi..." : "Envoyer les documents"}
      </button>

      {message && <p style={{ marginTop: '15px' }}>{message}</p>}
    </div>
  );
};
export default OngletDocuments;