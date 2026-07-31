import React, { useState } from 'react';
import { useRouter } from 'next/router';

const RegisterPage: React.FC = () => {
  const router = useRouter();
  const [formData, setFormData] = useState({
    nom: '', prenom: '', email: '', telephone: '', adresse: '', 
    mot_de_passe: '', confirmation_mot_de_passe: '', role: 'LOCATAIRE'
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    // 1. Vérification côté Front-end
    if (formData.mot_de_passe !== formData.confirmation_mot_de_passe) {
      setError("Les mots de passe ne correspondent pas.");
      return;
    }

    setLoading(true);

    try {
      // On envoie formData au backend
      const response = await fetch('http://localhost:3001/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      const data = await response.json();
      if (response.ok) {
        alert("Inscription réussie ! Connectez-vous.");
        router.push('/login');
      } else {
        setError(data.message || "Erreur d'inscription.");
      }
    } catch (err) {
      setError("Le serveur est injoignable.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={styles.container}>
      {/* ... (background identique) ... */}
      <div style={styles.backgroundContainer}>
        <img src="/image_ccd3d2.jpg" alt="BG" style={styles.backgroundImage} />
        <div style={styles.overlay}></div>
      </div>

      <main style={styles.mainContent}>
        <form onSubmit={handleRegister} style={styles.loginCard}>
          <h1 style={styles.titleSmall}>Créer un <span style={styles.italicGold}>Compte.</span></h1>
          {error && <p style={styles.errorMessage}>{error}</p>}

          <div style={styles.scrollArea}>
            {/* ... (champs Nom, Prénom, Email, Tel, Adresse, Rôle identiques) ... */}
            <div style={styles.row}>
              <div style={styles.formGroup}>
                <label style={styles.label}>NOM</label>
                <input name="nom" required onChange={handleChange} style={styles.inputFieldSimple} />
              </div>
              <div style={styles.formGroup}>
                <label style={styles.label}>PRÉNOM</label>
                <input name="prenom" required onChange={handleChange} style={styles.inputFieldSimple} />
              </div>
            </div>

            <div style={styles.formGroup}>
              <label style={styles.label}>E-MAIL</label>
              <input name="email" type="email" required onChange={handleChange} style={styles.inputFieldSimple} />
            </div>

            <div style={styles.formGroup}>
              <label style={styles.label}>TÉLÉPHONE</label>
              <input name="telephone" required onChange={handleChange} style={styles.inputFieldSimple} />
            </div>

            <div style={styles.formGroup}>
              <label style={styles.label}>ADRESSE</label>
              <input name="adresse" required onChange={handleChange} style={styles.inputFieldSimple} />
            </div>

            <div style={styles.formGroup}>
              <label style={styles.label}>RÔLE</label>
              <select name="role" onChange={handleChange} style={styles.selectField}>
                <option value="LOCATAIRE">Locataire</option>
                <option value="PROPRIETAIRE">Propriétaire</option>
                
              </select>
            </div>

            {/* Nouveau Champ Mot de Passe */}
            <div style={styles.formGroup}>
              <label style={styles.label}>MOT DE PASSE</label>
              <input name="mot_de_passe" type="password" required onChange={handleChange} style={styles.inputFieldSimple} />
            </div>
            
            {/* Nouveau Champ Confirmation */}
            <div style={styles.formGroup}>
              <label style={styles.label}>CONFIRMER MOT DE PASSE</label>
              <input name="confirmation_mot_de_passe" type="password" required onChange={handleChange} style={styles.inputFieldSimple} />
            </div>
          </div>

          <button type="submit" disabled={loading} style={styles.btnConnecter}>
            {loading ? 'INSCRIPTION...' : "S'INSCRIRE →"}
          </button>
        </form>
      </main>
    </div>
  );
};



const styles: { [key: string]: React.CSSProperties } = {
  container: { backgroundColor: '#0f1218', color: '#fff', minHeight: '100vh', position: 'relative', display: 'flex', justifyContent: 'center' },
  backgroundContainer: { position: 'absolute', inset: 0, zIndex: 0 },
  backgroundImage: { width: '100%', height: '100%', objectFit: 'cover' },
  overlay: { position: 'absolute', inset: 0, background: 'rgba(15, 18, 24, 0.85)' },
  mainContent: { zIndex: 10, display: 'flex', alignItems: 'center', width: '100%', maxWidth: '500px', padding: '20px' },
  loginCard: { background: 'rgba(255, 255, 255, 0.03)', backdropFilter: 'blur(10px)', border: '1px solid rgba(255, 255, 255, 0.1)', borderRadius: '24px', padding: '30px', width: '100%' },
  titleSmall: { fontSize: '28px', marginBottom: '20px' },
  italicGold: { color: '#c5a059', fontStyle: 'italic' },
  scrollArea: { maxHeight: '60vh', overflowY: 'auto', paddingRight: '10px' },
  row: { display: 'flex', gap: '10px' },
  formGroup: { marginBottom: '15px', flex: 1 },
  label: { fontSize: '10px', color: '#5a5f69', marginBottom: '5px', display: 'block' },
  inputFieldSimple: { width: '100%', background: 'rgba(255, 255, 255, 0.05)', border: '1px solid rgba(255, 255, 255, 0.1)', padding: '10px', borderRadius: '8px', color: 'white' },
  selectField: { width: '100%', background: '#1a222c', color: 'white', padding: '10px', borderRadius: '8px', border: '1px solid #c5a059' },
  btnConnecter: { width: '100%', background: '#c5a059', color: '#0f1218', padding: '15px', borderRadius: '12px', fontWeight: 'bold', cursor: 'pointer', marginTop: '10px' },
  errorMessage: { color: '#ff4d4d', fontSize: '12px', marginBottom: '10px' }
};

export default RegisterPage;