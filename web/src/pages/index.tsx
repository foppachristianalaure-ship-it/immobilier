import React from 'react';
import { useRouter } from 'next/router';

const HeroPage: React.FC = () => {
  const router = useRouter();

  return (
    <div style={styles.container}>
      {/* IMAGE DE FOND (image_ccd3d2.jpg) */}
        <div style={styles.backgroundContainer}>
        {/* Overlay pour la lisibilité */}
        <div style={styles.overlay}></div>
      </div>

      <nav style={styles.navbar}>
        <div style={styles.logo}>
          HOM<span style={styles.goldText}>.</span>
        </div>
        <div style={styles.authButtons}>
          <button 
            onClick={() => router.push('/login')} 
            style={styles.btnConnecter}
          >
            Se connecter
          </button>
          <button 
            onClick={() => router.push('/register')} 
            style={styles.btnSInscrire}
          >
            S'inscrire
          </button>
        </div>
      </nav>

      <main style={styles.mainContent}>
        <div style={styles.badge}>
          <span style={styles.dot}></span>
          IMMOBILIER PREMIUM · DAKAR
        </div>

        <h1 style={styles.title}>
          Votre clé pour un <br />
          <span style={styles.italicGold}>confort</span> absolu.
        </h1>

        <div style={styles.divider}></div>

        <p style={styles.description}>
          Découvrez une nouvelle façon de louer et gérer vos biens <br />
          immobiliers à Dakar. Sécurité, rapidité et élégance réunies sur <br />
          une seule plateforme.
        </p>

        <div style={styles.searchContainer}>
          <div style={styles.searchBox}>
            <span style={{ color: '#c5a059', marginRight: '15px' }}>🔍</span>
            <input 
              type="text" 
              placeholder="Où souhaitez-vous habiter ?" 
              style={styles.searchInput}
            />
            
             <button 
            onClick={() => router.push('/login')} 
            style={styles.btnExplorer}>
            Explorer
          </button>
          </div>
        </div>

        <div style={styles.statsContainer}>
          <div style={styles.statItem}>
            <span style={styles.statValue}>500+</span>
            <span style={styles.statLabel}>BIENS</span>
          </div>
          <div style={styles.vDivider}></div>
          <div style={styles.statItem}>
            <span style={styles.statValue}>1200</span>
            <span style={styles.statLabel}>CLIENTS</span>
          </div>
          <div style={styles.vDivider}></div>
          <div style={styles.statItem}>
            <span style={styles.statValue}>4.9★</span>
            <span style={styles.statLabel}>NOTE</span>
          </div>
        </div>
      </main>

      <footer style={styles.footer}>
        ESTM GÉNIE LOGICIEL 2026 — PROJET HOM
      </footer>
    </div>
  );
};

// TES STYLES ORIGINAUX RESTAURÉS
const styles: { [key: string]: React.CSSProperties } = {
  container: {
    backgroundColor: '#0f1218',
    color: '#ffffff',
    minHeight: '100vh',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    padding: '0 10%',
    fontFamily: 'sans-serif',
    position: 'relative',
    overflow: 'hidden',
  },
  backgroundContainer: {
    position: 'absolute',
    inset: 0,
    zIndex: 0,
  },
  backgroundImage: {
    width: '100%',
    height: '100%',
    objectFit: 'cover',
  },
  overlay: {
    position: 'absolute',
    inset: 0,
    background: 'rgba(15, 18, 24, 0.6)', // Garde l'esprit sombre de ton thème
  },
  navbar: {
    width: '100%',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '30px 0',
    zIndex: 10,
  },
  logo: {
    fontSize: '28px',
    fontWeight: 'bold',
    letterSpacing: '2px',
  },
  goldText: {
    color: '#c5a059',
  },
  authButtons: {
    display: 'flex',
    gap: '15px',
  },
  btnConnecter: {
    background: 'none',
    border: '1px solid rgba(255,255,255,0.2)',
    color: 'white',
    padding: '10px 20px',
    borderRadius: '8px',
    cursor: 'pointer',
  },
  btnSInscrire: {
    background: '#1a222c',
    border: '1px solid rgba(255,255,255,0.1)',
    color: 'white',
    padding: '10px 20px',
    borderRadius: '8px',
    fontWeight: 'bold',
    boxShadow: '0 4px 15px rgba(0,0,0,0.3)',
    cursor: 'pointer',
  },
  mainContent: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    textAlign: 'center',
    marginTop: '40px',
    zIndex: 10,
  },
  badge: {
    border: '1px solid #c5a059',
    borderRadius: '20px',
    padding: '8px 20px',
    fontSize: '11px',
    letterSpacing: '2px',
    color: '#c5a059',
    display: 'flex',
    alignItems: 'center',
    marginBottom: '30px',
    backgroundColor: 'rgba(197, 160, 89, 0.05)',
  },
  dot: {
    height: '6px',
    width: '6px',
    backgroundColor: '#c5a059',
    borderRadius: '50%',
    marginRight: '10px',
  },
  title: {
    fontSize: '64px',
    fontWeight: 'bold',
    margin: '0',
    lineHeight: '1.1',
  },
  italicGold: {
    color: '#c5a059',
    fontStyle: 'italic',
    fontFamily: 'serif',
  },
  divider: {
    width: '60px',
    height: '2px',
    background: 'linear-gradient(to right, transparent, #c5a059, transparent)',
    margin: '25px 0',
  },
  description: {
    color: '#a0a4ab',
    fontSize: '18px',
    lineHeight: '1.6',
    marginBottom: '40px',
  },
  searchContainer: {
    background: 'rgba(255, 255, 255, 0.05)',
    padding: '10px',
    borderRadius: '20px',
    border: '1px solid rgba(255, 255, 255, 0.1)',
    width: '100%',
    maxWidth: '600px',
    marginBottom: '50px',
  },
  searchBox: {
    display: 'flex',
    alignItems: 'center',
    background: '#252a34',
    padding: '8px 10px 8px 20px',
    borderRadius: '12px',
  },
  searchInput: {
    background: 'transparent',
    border: 'none',
    color: 'white',
    outline: 'none',
    flex: 1,
    fontSize: '16px',
  },
  btnExplorer: {
    background: '#343a44',
    color: 'white',
    border: '1px solid rgba(255,255,255,0.1)',
    padding: '12px 25px',
    borderRadius: '10px',
    fontWeight: '600',
    cursor: 'pointer',
  },
  statsContainer: {
    display: 'flex',
    alignItems: 'center',
    gap: '50px',
  },
  statItem: {
    display: 'flex',
    flexDirection: 'column',
  },
  statValue: {
    color: '#c5a059',
    fontSize: '28px',
    fontWeight: 'bold',
  },
  statLabel: {
    fontSize: '10px',
    color: '#5a5f69',
    letterSpacing: '1px',
    marginTop: '5px',
  },
  vDivider: {
    width: '1px',
    height: '40px',
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  footer: {
    padding: '40px 0',
    fontSize: '11px',
    letterSpacing: '2px',
    color: '#5a5f69',
    zIndex: 10,
  }
};

export default HeroPage;