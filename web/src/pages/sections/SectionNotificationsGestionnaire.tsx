import React, { useState, useEffect, useCallback } from 'react';

const API_BASE = 'http://localhost:3001/api';

interface Destinataire {
  id: string;
  nom: string;
  prenom: string;
  email: string;
  role: 'LOCATAIRE' | 'PROPRIETAIRE';
}

const s = {
  panel: { background: '#fff', border: '1px solid #ececf3', borderRadius: 12, padding: 22, boxShadow: '0 1px 3px rgba(20,20,40,0.04)' },
  input: { background: '#fff', border: '1px solid #ececf3', color: '#1a1f2b', padding: '10px 12px', borderRadius: 8, fontSize: 13, outline: 'none', width: '100%', boxSizing: 'border-box' as const },
  label: { display: 'block', fontSize: 11, color: '#9ca3af', marginBottom: 6, fontWeight: 600, textTransform: 'uppercase' as const, letterSpacing: 0.5 },
};

export default function SectionNotificationsGestionnaire() {
  const [mode, setMode] = useState<'particuliere' | 'generale'>('particuliere');
  const [destinataires, setDestinataires] = useState<Destinataire[]>([]);
  const [chargementDestinataires, setChargementDestinataires] = useState(true);
  const [recherche, setRecherche] = useState('');
  const [destinataireChoisi, setDestinataireChoisi] = useState<Destinataire | null>(null);
  const [cibleRole, setCibleRole] = useState<'TOUS' | 'LOCATAIRE' | 'PROPRIETAIRE'>('TOUS');
  const [titre, setTitre] = useState('');
  const [message, setMessage] = useState('');
  const [envoiEnCours, setEnvoiEnCours] = useState(false);
  const [confirmation, setConfirmation] = useState<string | null>(null);

  useEffect(() => {
    fetch(`${API_BASE}/gestionnaire/destinataires`, { credentials: 'include' })
      .then(res => res.json())
      .then(data => setDestinataires(Array.isArray(data) ? data : []))
      .catch(err => console.error('Erreur chargement destinataires:', err))
      .finally(() => setChargementDestinataires(false));
  }, []);

  const resultatsRecherche = destinataires.filter(d => {
    const terme = recherche.trim().toLowerCase();
    if (!terme) return false;
    return `${d.prenom} ${d.nom} ${d.email}`.toLowerCase().includes(terme);
  }).slice(0, 6);

  const nbCibleGenerale = cibleRole === 'TOUS'
    ? destinataires.length
    : destinataires.filter(d => d.role === cibleRole).length;

  const envoyer = useCallback(async () => {
    if (!titre.trim() || !message.trim()) {
      alert('Merci de renseigner un titre et un message.');
      return;
    }
    if (mode === 'particuliere' && !destinataireChoisi) {
      alert('Merci de choisir un destinataire.');
      return;
    }

    setEnvoiEnCours(true);
    setConfirmation(null);
    try {
      const res = await fetch(`${API_BASE}/gestionnaire/notifier`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          destinataire_id: mode === 'particuliere' ? destinataireChoisi?.id : undefined,
          cible_role: mode === 'generale' ? cibleRole : undefined,
          titre,
          message,
        }),
      });
      if (!res.ok) throw new Error(`Erreur ${res.status}`);
      const data = await res.json();
      setConfirmation(`Notification envoyée à ${data.nbDestinataires} destinataire(s).`);
      setTitre('');
      setMessage('');
      setDestinataireChoisi(null);
      setRecherche('');
    } catch (err) {
      console.error('Erreur envoi notification:', err);
      alert("L'envoi a échoué. Veuillez réessayer.");
    } finally {
      setEnvoiEnCours(false);
    }
  }, [mode, destinataireChoisi, cibleRole, titre, message]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18, maxWidth: 560 }}>
      <div style={s.panel}>
        <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
          <button
            onClick={() => setMode('particuliere')}
            style={{
              flex: 1, padding: '10px 14px', borderRadius: 8, fontSize: 12.5, fontWeight: 600, cursor: 'pointer',
              border: mode === 'particuliere' ? '1px solid #D4A017' : '1px solid #ececf3',
              background: mode === 'particuliere' ? 'rgba(212,160,23,0.08)' : '#fff',
              color: mode === 'particuliere' ? '#D4A017' : '#6b7280',
            }}
          >
            <i className="ti ti-user" style={{ marginRight: 6 }} /> Notification particulière
          </button>
          <button
            onClick={() => setMode('generale')}
            style={{
              flex: 1, padding: '10px 14px', borderRadius: 8, fontSize: 12.5, fontWeight: 600, cursor: 'pointer',
              border: mode === 'generale' ? '1px solid #D4A017' : '1px solid #ececf3',
              background: mode === 'generale' ? 'rgba(212,160,23,0.08)' : '#fff',
              color: mode === 'generale' ? '#D4A017' : '#6b7280',
            }}
          >
            <i className="ti ti-speakerphone" style={{ marginRight: 6 }} /> Notification générale
          </button>
        </div>

        {mode === 'particuliere' ? (
          <div style={{ marginBottom: 16 }}>
            <label style={s.label}>Destinataire</label>
            {destinataireChoisi ? (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: '#f5f6fa', border: '1px solid #ececf3', borderRadius: 8, padding: '10px 12px' }}>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 600, color: '#1a1f2b' }}>{destinataireChoisi.prenom} {destinataireChoisi.nom}</div>
                  <div style={{ fontSize: 11.5, color: '#9ca3af' }}>{destinataireChoisi.email} · {destinataireChoisi.role === 'PROPRIETAIRE' ? 'Propriétaire' : 'Locataire'}</div>
                </div>
                <button onClick={() => setDestinataireChoisi(null)} style={{ background: 'none', border: 'none', color: '#9ca3af', cursor: 'pointer', fontSize: 18 }}>×</button>
              </div>
            ) : (
              <>
                <input
                  value={recherche}
                  onChange={e => setRecherche(e.target.value)}
                  placeholder={chargementDestinataires ? 'Chargement...' : 'Rechercher par nom ou email...'}
                  style={s.input}
                  disabled={chargementDestinataires}
                />
                {resultatsRecherche.length > 0 && (
                  <div style={{ border: '1px solid #ececf3', borderRadius: 8, marginTop: 6, overflow: 'hidden' }}>
                    {resultatsRecherche.map(d => (
                      <div
                        key={d.id}
                        onClick={() => { setDestinataireChoisi(d); setRecherche(''); }}
                        style={{ padding: '10px 12px', cursor: 'pointer', borderBottom: '1px solid #f0f1f5', fontSize: 12.5 }}
                        onMouseEnter={e => (e.currentTarget.style.background = '#f5f6fa')}
                        onMouseLeave={e => (e.currentTarget.style.background = '#fff')}
                      >
                        <span style={{ fontWeight: 600, color: '#1a1f2b' }}>{d.prenom} {d.nom}</span>
                        <span style={{ color: '#9ca3af', marginLeft: 8 }}>{d.email} · {d.role === 'PROPRIETAIRE' ? 'Propriétaire' : 'Locataire'}</span>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        ) : (
          <div style={{ marginBottom: 16 }}>
            <label style={s.label}>Diffuser à</label>
            <select value={cibleRole} onChange={e => setCibleRole(e.target.value as any)} style={s.input}>
              <option value="TOUS">Tous les utilisateurs ({destinataires.length})</option>
              <option value="LOCATAIRE">Tous les locataires ({destinataires.filter(d => d.role === 'LOCATAIRE').length})</option>
              <option value="PROPRIETAIRE">Tous les propriétaires ({destinataires.filter(d => d.role === 'PROPRIETAIRE').length})</option>
            </select>
            <div style={{ fontSize: 11.5, color: '#9ca3af', marginTop: 6 }}>
              Cette notification sera envoyée à {nbCibleGenerale} destinataire(s).
            </div>
          </div>
        )}

        <div style={{ marginBottom: 16 }}>
          <label style={s.label}>Titre</label>
          <input value={titre} onChange={e => setTitre(e.target.value)} placeholder="Ex : Maintenance prévue ce week-end" style={s.input} />
        </div>

        <div style={{ marginBottom: 18 }}>
          <label style={s.label}>Message</label>
          <textarea
            value={message}
            onChange={e => setMessage(e.target.value)}
            rows={5}
            placeholder="Votre message..."
            style={{ ...s.input, resize: 'vertical', fontFamily: "'Jost', sans-serif" }}
          />
        </div>

        <button
          onClick={envoyer}
          disabled={envoiEnCours}
          style={{
            width: '100%', background: '#D4A017', color: '#fff', border: 'none', padding: '12px 20px', borderRadius: 8,
            fontWeight: 700, fontSize: 13.5, cursor: envoiEnCours ? 'default' : 'pointer', opacity: envoiEnCours ? 0.6 : 1,
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
          }}
        >
          <i className="ti ti-send" style={{ fontSize: 16 }} />
          {envoiEnCours ? 'Envoi en cours...' : mode === 'particuliere' ? 'Envoyer au destinataire' : `Envoyer à ${nbCibleGenerale} destinataire(s)`}
        </button>

        {confirmation && (
          <div style={{ marginTop: 14, background: '#dcfce7', color: '#16a34a', padding: '10px 14px', borderRadius: 8, fontSize: 12.5, fontWeight: 500 }}>
            <i className="ti ti-circle-check" style={{ marginRight: 6 }} /> {confirmation}
          </div>
        )}
      </div>

      <div style={{ fontSize: 11.5, color: '#9ca3af', lineHeight: 1.6 }}>
        Le message apparaît sous le nom <strong>Gestionnaire-Hom</strong> chez le destinataire, qui peut y répondre directement depuis sa messagerie.
      </div>
    </div>
  );
}