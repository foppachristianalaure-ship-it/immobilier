import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/router';

const DELAI_REDIRECTION_MS = 2500;

export default function OtpValidation({ email, idContrat }) {
  const router = useRouter();
  const [code, setCode] = useState('');
  const [message, setMessage] = useState('');
  const [statut, setStatut] = useState('idle'); // 'idle' | 'erreur' | 'succes'
  const [loading, setLoading] = useState(false);
  const redirectionProgrammee = useRef(false);

  // Redirection automatique vers le dashboard après un paiement validé —
  // cette page OTP est un passage transitoire, pas un endroit où rester.
  useEffect(() => {
    if (statut === 'succes' && !redirectionProgrammee.current) {
      redirectionProgrammee.current = true;
      const timer = setTimeout(() => {
        router.push('/dashboard');
      }, DELAI_REDIRECTION_MS);
      return () => clearTimeout(timer);
    }
  }, [statut, router]);

  const validerPaiement = async (e) => {
    e.preventDefault();
    if (loading) return;
    setLoading(true);
    setStatut('idle');
    setMessage('Validation en cours...');

    try {
      const res = await fetch('http://localhost:3001/api/paiement/valider-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, code, idContrat }),
      });

      const data = await res.json();

      if (res.ok) {
        setStatut('succes');
        setMessage(data.message || 'Paiement validé avec succès !');
      } else {
        setStatut('erreur');
        setMessage(data.message || 'Code invalide.');
      }
    } catch (err) {
      setStatut('erreur');
      setMessage('Erreur de connexion au serveur.');
    } finally {
      setLoading(false);
    }
  };

  const renvoyerCode = async () => {
    if (loading) return;
    setLoading(true);
    setStatut('idle');
    setMessage('Envoi du nouveau code...');

    try {
      const res = await fetch('http://localhost:3001/api/paiement/renvoyer-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });

      const data = await res.json();

      if (res.ok) {
        setStatut('idle');
        setMessage(data.message || 'Nouveau code envoyé.');
      } else {
        setStatut('erreur');
        setMessage(data.message || "Échec de l'envoi.");
      }
    } catch (err) {
      setStatut('erreur');
      setMessage('Erreur de connexion au serveur.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        maxWidth: 420,
        margin: '0 auto',
        background: '#0f1a2e',
        border: '1px solid rgba(212,160,23,0.25)',
        borderRadius: 16,
        padding: '36px 32px',
        fontFamily: "'Jost', sans-serif",
        boxShadow: '0 20px 60px rgba(0,0,0,0.35)',
      }}
    >
      <div style={{ textAlign: 'center', marginBottom: 24 }}>
        <div
          style={{
            width: 52,
            height: 52,
            borderRadius: 14,
            background: statut === 'succes' ? 'rgba(93,202,165,0.15)' : 'rgba(212,160,23,0.12)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 16px',
          }}
        >
          <i
            className={`ti ${statut === 'succes' ? 'ti-circle-check' : 'ti-shield-lock'}`}
            style={{ fontSize: 26, color: statut === 'succes' ? '#5DCAA5' : '#D4A017' }}
          />
        </div>
        <h3 style={{ color: '#fff', margin: '0 0 6px 0', fontFamily: "'Cormorant Garamond', serif", fontSize: 22, fontWeight: 600 }}>
          Validation du paiement
        </h3>
        <p style={{ color: 'rgba(255,255,255,0.5)', fontSize: 13, margin: 0, lineHeight: 1.6 }}>
          Un code à 6 chiffres a été envoyé à<br />
          <strong style={{ color: '#D4A017' }}>{email}</strong>
        </p>
      </div>

      {statut === 'succes' ? (
        <div style={{ textAlign: 'center' }}>
          <p style={{ color: '#5DCAA5', fontSize: 14, fontWeight: 600, marginBottom: 6 }}>{message}</p>
          <p style={{ color: 'rgba(255,255,255,0.35)', fontSize: 12 }}>Redirection vers votre tableau de bord...</p>
        </div>
      ) : (
        <form onSubmit={validerPaiement}>
          <input
            type="text"
            inputMode="numeric"
            maxLength={6}
            placeholder="• • • • • •"
            value={code}
            onChange={e => setCode(e.target.value.replace(/\D/g, ''))}
            required
            style={{
              width: '100%',
              boxSizing: 'border-box',
              background: 'rgba(255,255,255,0.05)',
              border: '1px solid rgba(212,160,23,0.3)',
              borderRadius: 10,
              color: '#fff',
              padding: '14px 16px',
              fontSize: 22,
              letterSpacing: 8,
              textAlign: 'center',
              outline: 'none',
              fontFamily: "'Jost', sans-serif",
            }}
          />

          <div style={{ display: 'flex', gap: 10, marginTop: 16 }}>
            <button
              type="submit"
              disabled={loading || code.length !== 6}
              style={{
                flex: 1,
                background: '#D4A017',
                color: '#080e1a',
                border: 'none',
                padding: '12px 16px',
                borderRadius: 8,
                fontWeight: 700,
                fontSize: 13,
                cursor: loading ? 'default' : 'pointer',
                opacity: loading || code.length !== 6 ? 0.6 : 1,
                fontFamily: "'Jost', sans-serif",
              }}
            >
              {loading ? 'Validation...' : 'Valider le paiement'}
            </button>

            <button
              type="button"
              onClick={renvoyerCode}
              disabled={loading}
              style={{
                background: 'transparent',
                border: '1px solid rgba(255,255,255,0.15)',
                color: 'rgba(255,255,255,0.6)',
                padding: '12px 16px',
                borderRadius: 8,
                fontSize: 12.5,
                cursor: loading ? 'default' : 'pointer',
                fontFamily: "'Jost', sans-serif",
                whiteSpace: 'nowrap',
              }}
            >
              Renvoyer le code
            </button>
          </div>

          {message && (
            <p
              style={{
                marginTop: 16,
                fontSize: 12.5,
                textAlign: 'center',
                color: statut === 'erreur' ? '#e07070' : 'rgba(255,255,255,0.45)',
              }}
            >
              {message}
            </p>
          )}
        </form>
      )}
    </div>
  );
}