import React, { useState } from 'react';

interface Props {
  bienSelectionne: {
    id: string | number;
    nom: string;
    proprietaire_id: number;
  };
  onSuccess?: () => void;
}

export default function FormulairePostulerDirect({ bienSelectionne, onSuccess }: Props) {
  const [formData, setFormData] = useState({
    nom: '',
    prenom: '',
    email: '',
    telephone: '',
    adresse: '',
    mot_de_passe: ''
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const payload = {
      ...formData,
      bien_id: bienSelectionne.id,
      bien_nom: bienSelectionne.nom,
      proprietaire_id: bienSelectionne.proprietaire_id
    };

    try {
      const response = await fetch('http://localhost:3001/api/postuler-direct', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const data = await response.json();

      if (response.ok && data.success) {
        alert("✨ Inscription réussie et candidature transmise au propriétaire !");
        if (onSuccess) onSuccess();
      } else {
        alert(`❌ Erreur : ${data.message}`);
      }
    } catch (error) {
      console.error(error);
      alert("❌ Impossible de joindre le serveur back-end.");
    }
  };

  return (
    <div style={{ background: 'rgba(255,255,255,0.05)', padding: '20px', borderRadius: '8px', color: '#fff' }}>
      <h3>Postuler pour : <span style={{ color: '#D4A017' }}>{bienSelectionne.nom}</span></h3>
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginTop: '15px' }}>
        <input type="text" name="prenom" placeholder="Prénom" onChange={handleChange} required style={{ padding: '10px', borderRadius: '4px', border: '1px solid #333', background: '#000', color: '#fff' }} />
        <input type="text" name="nom" placeholder="Nom" onChange={handleChange} required style={{ padding: '10px', borderRadius: '4px', border: '1px solid #333', background: '#000', color: '#fff' }} />
        <input type="email" name="email" placeholder="Email" onChange={handleChange} required style={{ padding: '10px', borderRadius: '4px', border: '1px solid #333', background: '#000', color: '#fff' }} />
        <input type="tel" name="telephone" placeholder="Téléphone" onChange={handleChange} required style={{ padding: '10px', borderRadius: '4px', border: '1px solid #333', background: '#000', color: '#fff' }} />
        <input type="text" name="adresse" placeholder="Adresse actuelle" onChange={handleChange} required style={{ padding: '10px', borderRadius: '4px', border: '1px solid #333', background: '#000', color: '#fff' }} />
        <input type="password" name="mot_de_passe" placeholder="Mot de passe" onChange={handleChange} required style={{ padding: '10px', borderRadius: '4px', border: '1px solid #333', background: '#000', color: '#fff' }} />
        
        <button type="submit" style={{ background: '#D4A017', color: '#000', padding: '12px', border: 'none', borderRadius: '4px', fontWeight: 'bold', cursor: 'pointer' }}>
          Créer mon compte & Postuler direct
        </button>
      </form>
    </div>
  );
}