import React, { useState, useEffect } from 'react';
import { useTheme } from '@/context/ThemeContext';
import { creerStyles } from '@/styles/homStyles';

const API_BASE = 'http://localhost:3001/api';

// Champs de saisie volontairement clairs, quel que soit le thème actif —
// un fond très sombre sur un input est difficile à lire pour un formulaire
// de profil, donc on fixe ces couleurs indépendamment de creerStyles(theme).
const inputClair: React.CSSProperties = {
  display: 'block',
  width: '100%',
  boxSizing: 'border-box',
  padding: '10px 12px',
  borderRadius: 8,
  border: '1px solid #d8d3c8',
  background: '#ffffff',
  color: '#1a1a1a',
  fontSize: 13,
  fontFamily: "'Jost', sans-serif",
  outline: 'none',
};

const label: React.CSSProperties = {
  display: 'block',
  fontSize: 11,
  fontWeight: 600,
  textTransform: 'uppercase',
  letterSpacing: 0.5,
  marginBottom: 6,
};

export const Parametres = () => {
  const { theme, toggleTheme } = useTheme();
  const s = creerStyles(theme);

  const [nom, setNom] = useState('');
  const [prenom, setPrenom] = useState('');
  const [email, setEmail] = useState('');
  const [telephone, setTelephone] = useState('');
  const [adresse, setAdresse] = useState('');

  const [chargement, setChargement] = useState(true);
  const [enregistrementEnCours, setEnregistrementEnCours] = useState(false);
  const [message, setMessage] = useState<{ type: 'succes' | 'erreur'; texte: string } | null>(null);

  const [ancienMotDePasse, setAncienMotDePasse] = useState('');
  const [nouveauMotDePasse, setNouveauMotDePasse] = useState('');
  const [confirmationMotDePasse, setConfirmationMotDePasse] = useState('');
  const [motDePasseEnCours, setMotDePasseEnCours] = useState(false);
  const [messageMotDePasse, setMessageMotDePasse] = useState<{ type: 'succes' | 'erreur'; texte: string } | null>(null);

  useEffect(() => {
    fetch(`${API_BASE}/me`, { credentials: 'include' })
      .then(res => {
        if (!res.ok) throw new Error(`Erreur ${res.status}`);
        return res.json();
      })
      .then(data => {
        const u = data.user || data;
        setNom(u.nom || '');
        setPrenom(u.prenom || '');
        setEmail(u.email || '');
        setTelephone(u.telephone || '');
        setAdresse(u.adresse || '');
      })
      .catch(err => {
        console.error('Erreur chargement profil:', err);
        setMessage({ type: 'erreur', texte: "Impossible de charger vos informations." });
      })
      .finally(() => setChargement(false));
  }, []);

  const enregistrer = async () => {
    if (!nom.trim() || !prenom.trim() || !email.trim()) {
      setMessage({ type: 'erreur', texte: 'Nom, prénom et email sont requis.' });
      return;
    }

    setEnregistrementEnCours(true);
    setMessage(null);
    try {
      const res = await fetch(`${API_BASE}/user/update-profile`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nom, prenom, email, telephone, adresse }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || `Erreur ${res.status}`);
      setMessage({ type: 'succes', texte: data.message || 'Profil mis à jour avec succès.' });
    } catch (err: any) {
      console.error('Erreur mise à jour profil:', err);
      setMessage({ type: 'erreur', texte: err.message || "La mise à jour a échoué." });
    } finally {
      setEnregistrementEnCours(false);
    }
  };

  const changerMotDePasse = async () => {
    if (!ancienMotDePasse || !nouveauMotDePasse || !confirmationMotDePasse) {
      setMessageMotDePasse({ type: 'erreur', texte: 'Tous les champs sont requis.' });
      return;
    }
    if (nouveauMotDePasse !== confirmationMotDePasse) {
      setMessageMotDePasse({ type: 'erreur', texte: 'La confirmation ne correspond pas au nouveau mot de passe.' });
      return;
    }
    if (nouveauMotDePasse.length < 6) {
      setMessageMotDePasse({ type: 'erreur', texte: 'Le nouveau mot de passe doit faire au moins 6 caractères.' });
      return;
    }

    setMotDePasseEnCours(true);
    setMessageMotDePasse(null);
    try {
      const res = await fetch(`${API_BASE}/user/changer-mot-de-passe`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ancienMotDePasse, nouveauMotDePasse }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || `Erreur ${res.status}`);
      setMessageMotDePasse({ type: 'succes', texte: data.message || 'Mot de passe mis à jour avec succès.' });
      setAncienMotDePasse('');
      setNouveauMotDePasse('');
      setConfirmationMotDePasse('');
    } catch (err: any) {
      console.error('Erreur changement mot de passe:', err);
      setMessageMotDePasse({ type: 'erreur', texte: err.message || "Le changement a échoué." });
    } finally {
      setMotDePasseEnCours(false);
    }
  };

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr', gap: 20, alignItems: 'start', maxWidth: 920 }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={s.panel}>
        <h3 style={{ margin: '0 0 16px 0', color: s.pageTitle.color as string, fontFamily: "'Cormorant Garamond', serif", fontWeight: 600 }}>
          Mon Profil
        </h3>

        {chargement ? (
          <div style={{ fontSize: 13, color: s.statSub.color as string }}>Chargement de vos informations...</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div>
                <label style={{ ...label, color: s.statLabel.color as string }}>Prénom</label>
                <input style={inputClair} value={prenom} onChange={e => setPrenom(e.target.value)} placeholder="Prénom" />
              </div>
              <div>
                <label style={{ ...label, color: s.statLabel.color as string }}>Nom</label>
                <input style={inputClair} value={nom} onChange={e => setNom(e.target.value)} placeholder="Nom" />
              </div>
            </div>

            <div>
              <label style={{ ...label, color: s.statLabel.color as string }}>Adresse email</label>
              <input style={inputClair} type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="email@exemple.com" />
            </div>

            <div>
              <label style={{ ...label, color: s.statLabel.color as string }}>Téléphone</label>
              <input style={inputClair} value={telephone} onChange={e => setTelephone(e.target.value)} placeholder="Ex : 77 123 45 67" />
            </div>

            <div>
              <label style={{ ...label, color: s.statLabel.color as string }}>Adresse</label>
              <input style={inputClair} value={adresse} onChange={e => setAdresse(e.target.value)} placeholder="Adresse complète" />
            </div>

            <button
              onClick={enregistrer}
              disabled={enregistrementEnCours}
              style={{
                marginTop: 4, padding: '10px 20px', borderRadius: 8, border: 'none', cursor: enregistrementEnCours ? 'default' : 'pointer',
                background: '#D4A017', color: '#080e1a', fontWeight: 700, fontFamily: "'Jost', sans-serif", fontSize: 13,
                opacity: enregistrementEnCours ? 0.6 : 1,
              }}
            >
              {enregistrementEnCours ? 'Enregistrement...' : 'Mettre à jour'}
            </button>

            {message && (
              <div
                style={{
                  fontSize: 12.5, padding: '9px 12px', borderRadius: 7,
                  background: message.type === 'succes' ? 'rgba(93,202,165,0.12)' : 'rgba(224,112,112,0.12)',
                  color: message.type === 'succes' ? '#5DCAA5' : '#e07070',
                }}
              >
                {message.texte}
              </div>
            )}
          </div>
        )}
      </div>

      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={s.panel}>
        <h3 style={{ margin: '0 0 16px 0', color: s.pageTitle.color as string, fontFamily: "'Cormorant Garamond', serif", fontWeight: 600 }}>
          Mot de passe
        </h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div>
            <label style={{ ...label, color: s.statLabel.color as string }}>Ancien mot de passe</label>
            <input
              style={inputClair}
              type="password"
              value={ancienMotDePasse}
              onChange={e => setAncienMotDePasse(e.target.value)}
              placeholder="Votre mot de passe actuel"
            />
          </div>
          <div>
            <label style={{ ...label, color: s.statLabel.color as string }}>Nouveau mot de passe</label>
            <input
              style={inputClair}
              type="password"
              value={nouveauMotDePasse}
              onChange={e => setNouveauMotDePasse(e.target.value)}
              placeholder="Au moins 6 caractères"
            />
          </div>
          <div>
            <label style={{ ...label, color: s.statLabel.color as string }}>Confirmer le nouveau mot de passe</label>
            <input
              style={inputClair}
              type="password"
              value={confirmationMotDePasse}
              onChange={e => setConfirmationMotDePasse(e.target.value)}
              placeholder="Ressaisissez le nouveau mot de passe"
            />
          </div>

          <button
            onClick={changerMotDePasse}
            disabled={motDePasseEnCours}
            style={{
              marginTop: 4, padding: '10px 20px', borderRadius: 8, border: 'none', cursor: motDePasseEnCours ? 'default' : 'pointer',
              background: '#D4A017', color: '#080e1a', fontWeight: 700, fontFamily: "'Jost', sans-serif", fontSize: 13,
              opacity: motDePasseEnCours ? 0.6 : 1,
            }}
          >
            {motDePasseEnCours ? 'Mise à jour...' : 'Changer le mot de passe'}
          </button>

          {messageMotDePasse && (
            <div
              style={{
                fontSize: 12.5, padding: '9px 12px', borderRadius: 7,
                background: messageMotDePasse.type === 'succes' ? 'rgba(93,202,165,0.12)' : 'rgba(224,112,112,0.12)',
                color: messageMotDePasse.type === 'succes' ? '#5DCAA5' : '#e07070',
              }}
            >
              {messageMotDePasse.texte}
            </div>
          )}
        </div>
      </div>

      <div style={s.panel}>
        <h3 style={{ margin: '0 0 14px 0', color: s.pageTitle.color as string, fontFamily: "'Cormorant Garamond', serif", fontWeight: 600 }}>
          Apparence
        </h3>
        <p style={{ fontSize: 13, color: s.statSub.color as string, marginBottom: 14 }}>
          Mode actuel : <strong>{theme === 'clair' ? 'Clair' : 'Sombre'}</strong>
        </p>
        <button
          onClick={toggleTheme}
          style={{ padding: '10px 20px', borderRadius: 6, border: 'none', cursor: 'pointer', background: '#D4A017', color: '#080e1a', fontWeight: 600, fontFamily: "'Jost', sans-serif" }}
        >
          Passer en mode {theme === 'clair' ? 'Sombre' : 'Clair'}
        </button>
      </div>
      </div>
    </div>
  );
};

export default Parametres;