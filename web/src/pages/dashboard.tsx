import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import { ThemeProvider } from '@/context/ThemeContext';
import DashboardLocataire from './dashboardloc';
import DashboardProprietaire from './dashboardpro';
import DashboardGestionnaire from './dashboardgest';


export interface User {
  id: string;
  nom: string;
  prenom: string;
  email: string;
  role: 'PROPRIETAIRE' | 'LOCATAIRE' | 'GESTIONNAIRE';
  telephone?: string;
  adresse?: string;
}
const Dashboard = () => {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Appel API pour vérifier la session
    fetch('http://localhost:3001/api/me', {
      method: 'GET',
      headers: { 
        'Content-Type': 'application/json'
      },
      // C'est ici que le cookie est enfin inclus dans la requête
      credentials: 'include' 
    })
      .then((res) => {
        if (!res.ok) throw new Error('Non authentifié');
        return res.json();
      })
      .then((data) => {
        console.log("Utilisateur bien récupéré :", data.user);
        setUser(data.user);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Erreur de session :", err);
        router.push('/login');
      });
  }, [router]);

  if (loading) {
    return (
      <div style={styles.loading}>
        <div style={styles.loadingInner}>
          <span style={styles.loadingLogo}>HOM<span style={{ color: '#D4A017' }}>.</span></span>
          <span style={styles.loadingText}>Vérification en cours…</span>
        </div>
      </div>
    );
  }

  if (!user) return null;
  const content = (() => {
    switch (user.role) {
      case 'PROPRIETAIRE':
        return <DashboardProprietaire user={user} />;
      case 'LOCATAIRE':
        return <DashboardLocataire user={user} />;
      case 'GESTIONNAIRE':
        return <DashboardGestionnaire user={user} />;
      default:
        return <div>Erreur : Rôle non reconnu</div>;
    }
  })();

  return <ThemeProvider>{content}</ThemeProvider>;
};

const styles: Record<string, React.CSSProperties> = {
  loading: { backgroundColor: '#080e1a', height: '100vh', display: 'flex', justifyContent: 'center', alignItems: 'center' },
  loadingInner: { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14 },
  loadingLogo: { fontFamily: "'Cormorant Garamond', serif", fontSize: 32, fontWeight: 600, color: '#fff', letterSpacing: 4, textTransform: 'uppercase' },
  loadingText: { fontSize: 11, color: 'rgba(255,255,255,0.3)', letterSpacing: 3, textTransform: 'uppercase' },
};

export default Dashboard;