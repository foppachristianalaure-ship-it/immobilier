import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import OtpValidation from '../components/OtpValidation';

export default function PageValidationOtp() {
  const router = useRouter();
  const { idContrat } = router.query;

  const [email, setEmail] = useState('');
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState(null);

  useEffect(() => {
    if (!router.isReady) return;

    if (!idContrat) {
      setErreur("Référence de contrat manquante dans le lien de validation. Réessayez depuis votre espace paiements.");
      setChargement(false);
      return;
    }

    fetch(`http://localhost:3001/api/paiement/get-email/${idContrat}`)
      .then(res => {
        if (!res.ok) throw new Error(`Erreur ${res.status}`);
        return res.json();
      })
      .then(data => {
        if (!data.email) throw new Error('Email introuvable');
        setEmail(data.email);
      })
      .catch(err => {
        console.error('Erreur récupération email', err);
        setErreur("Impossible de retrouver vos informations pour ce paiement. Réessayez depuis votre espace paiements.");
      })
      .finally(() => setChargement(false));
  }, [router.isReady, idContrat]);

  return (
    <div
      style={{
        minHeight: '100vh',
        background: '#0b1220',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '40px 20px',
        fontFamily: "'Jost', sans-serif",
      }}
    >
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@400;600&family=Jost:wght@300;400;500;600&display=swap');
        @import url('https://cdn.jsdelivr.net/npm/@tabler/icons-webfont@latest/tabler-icons.min.css');
      `}</style>

      <div style={{ width: '100%', maxWidth: 420 }}>
        <div style={{ textAlign: 'center', marginBottom: 28 }}>
          <div style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 22, fontWeight: 600, color: '#fff', letterSpacing: 3, textTransform: 'uppercase' }}>
            HOM<span style={{ color: '#D4A017' }}>.</span>loc
          </div>
        </div>

        {chargement ? (
          <div style={{ textAlign: 'center', color: 'rgba(255,255,255,0.4)' }}>
            <i className="ti ti-loader animate-spin" style={{ fontSize: 26, display: 'block', marginBottom: 12, color: '#D4A017' }} />
            Chargement de vos informations...
          </div>
        ) : erreur ? (
          <div
            style={{
              background: '#0f1a2e',
              border: '1px solid rgba(224,112,112,0.3)',
              borderRadius: 16,
              padding: '32px 28px',
              textAlign: 'center',
            }}
          >
            <i className="ti ti-alert-triangle" style={{ fontSize: 30, color: '#e07070', display: 'block', marginBottom: 14 }} />
            <p style={{ color: 'rgba(255,255,255,0.6)', fontSize: 13.5, lineHeight: 1.6, margin: 0 }}>{erreur}</p>
          </div>
        ) : (
          <OtpValidation email={email} idContrat={idContrat} />
        )}
      </div>
    </div>
  );
}