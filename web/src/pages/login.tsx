import React, { useState } from 'react';
import { useRouter } from 'next/router';

const LoginPage: React.FC = () => {
  const router = useRouter();
  
  const [email, setEmail] = useState('');
  const [mot_de_passe, setMotDePasse] = useState(''); 
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const response = await fetch('http://localhost:3001/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, mot_de_passe }),
        credentials: 'include'
      });

      // On lit le statut AVANT de traiter le JSON
      console.log("Statut de la réponse :", response.status);

      const data = await response.json();
      console.log("Données reçues du serveur :", data);

      if (response.ok) {
        console.log("Connexion OK, redirection...");
        router.push('/dashboard');
      } else {
        // Affiche l'erreur renvoyée par le serveur
        console.warn("Erreur serveur :", data.message);
        setError(data.message || 'Identifiants incorrects.');
      }
    } catch (err) {
      console.error("Erreur bloquante :", err);
      setError('Impossible de joindre le serveur.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={styles.container}>
      <div style={styles.backgroundContainer}>
        <img src="/image_ccd3d2.jpg" alt="Background Hom" style={styles.backgroundImage}/>
        <div style={styles.overlay}></div>
      </div>

      <nav style={styles.navbar}>
        <div style={styles.logo}>HOM<span style={styles.goldText}>.</span></div>
        <button onClick={() => router.push('/')} style={styles.btnRetour}>← Retour</button>
      </nav>

      <main style={styles.mainContent}>
        <form onSubmit={handleLogin} style={styles.loginCard}>
          <div style={styles.badge}><span style={styles.dot}></span>ACCÈS SÉCURISÉ</div>
          <h1 style={styles.titleSmall}>Bienvenue,<br /><span style={styles.italicGold}>à vous.</span></h1>
          <p style={styles.descriptionSmall}>Connectez-vous à votre espace personnel.</p>
          
          {error && <div style={styles.errorMessage}>{error}</div>}
          
          <div style={styles.divider}></div>

          <div style={styles.formGroup}>
            <label style={styles.label}>ADRESSE E-MAIL</label>
            <div style={styles.inputBox}>
              <span style={{ color: '#c5a059', marginRight: '15px' }}>✉</span>
              <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="exemple@email.com" style={styles.inputField}/>
            </div>
          </div>

          <div style={styles.formGroup}>
            <label style={styles.label}>MOT DE PASSE</label>
            <div style={styles.inputBox}>
              <span style={{ color: '#c5a059', marginRight: '15px' }}>🔒</span>
              <input type="password" required value={mot_de_passe} onChange={(e) => setMotDePasse(e.target.value)} placeholder="••••••••" style={styles.inputField}/>
            </div>
          </div>

          <button type="submit" disabled={loading} style={styles.btnConnecter}>
            {loading ? 'VÉRIFICATION...' : 'SE CONNECTER →'}
          </button>
        </form>
      </main>

      <footer style={styles.footer}>ESTM GÉNIE LOGICIEL 2026 — PROJET HOM</footer>
    </div>
  );
};

const styles: { [key: string]: React.CSSProperties } = {
  container: { backgroundColor: '#0f1218', color: '#ffffff', minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '0 10%', fontFamily: 'sans-serif', position: 'relative', overflow: 'hidden' },
  backgroundContainer: { position: 'absolute', inset: 0, zIndex: 0 },
  backgroundImage: { width: '100%', height: '100%', objectFit: 'cover' },
  overlay: { position: 'absolute', inset: 0, background: 'rgba(15, 18, 24, 0.85)' },
  navbar: { width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '30px 0', zIndex: 10 },
  logo: { fontSize: '28px', fontWeight: 'bold', letterSpacing: '2px' },
  goldText: { color: '#c5a059' },
  btnRetour: { background: 'none', border: '1px solid rgba(255,255,255,0.2)', color: 'white', padding: '10px 20px', borderRadius: '8px', cursor: 'pointer' },
  mainContent: { flex: 1, display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 10, width: '100%' },
  loginCard: { background: 'rgba(255, 255, 255, 0.03)', backdropFilter: 'blur(10px)', border: '1px solid rgba(255, 255, 255, 0.1)', borderRadius: '24px', padding: '40px', width: '100%', maxWidth: '450px' },
  badge: { border: '1px solid #c5a059', borderRadius: '20px', padding: '6px 15px', fontSize: '10px', letterSpacing: '2px', color: '#c5a059', display: 'inline-flex', alignItems: 'center', marginBottom: '20px' },
  dot: { height: '6px', width: '6px', backgroundColor: '#c5a059', borderRadius: '50%', marginRight: '10px' },
  titleSmall: { fontSize: '36px', fontWeight: 'bold', margin: '0', lineHeight: '1.2' },
  italicGold: { color: '#c5a059', fontStyle: 'italic', fontFamily: 'serif' },
  descriptionSmall: { color: '#a0a4ab', fontSize: '14px', marginTop: '10px' },
  errorMessage: { color: '#ff4d4d', fontSize: '13px', marginTop: '15px', fontWeight: 'bold' },
  divider: { width: '40px', height: '2px', background: '#c5a059', margin: '20px 0' },
  formGroup: { marginBottom: '20px' },
  label: { display: 'block', fontSize: '10px', letterSpacing: '1px', color: '#5a5f69', marginBottom: '8px', fontWeight: 'bold' },
  inputBox: { display: 'flex', alignItems: 'center', background: 'rgba(255, 255, 255, 0.05)', padding: '12px 20px', borderRadius: '12px', border: '1px solid rgba(255, 255, 255, 0.1)' },
  inputField: { background: 'transparent', border: 'none', color: 'white', outline: 'none', flex: 1, fontSize: '14px' },
  btnConnecter: { width: '100%', background: '#1a222c', border: '1px solid rgba(255,255,255,0.1)', color: 'white', padding: '15px', borderRadius: '12px', fontWeight: 'bold', cursor: 'pointer', marginTop: '20px', letterSpacing: '1px' },
  footer: { padding: '30px 0', fontSize: '11px', letterSpacing: '2px', color: '#5a5f69', zIndex: 10 }
};

export default LoginPage;