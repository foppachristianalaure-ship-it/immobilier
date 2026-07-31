import React, { useEffect, useState, useRef } from 'react';
import { useTheme } from '@/context/ThemeContext';
import { creerStyles } from '@/styles/homStyles';

const API_BASE = 'http://localhost:3001/api';

interface Notif {
  idNotification: number;
  titre: string;
  message: string;
  dateEnvoi: string;
  statut: 'NON_LU' | 'LU';
  type: string;
}

interface OngletNotificationsProps {
  proprietaireId: number;
  onLu?: () => void;
}

export default function OngletNotifications({ proprietaireId, onLu }: OngletNotificationsProps) {
  const { theme } = useTheme();
  const s = creerStyles(theme);

  const [notifications, setNotifications] = useState<Notif[]>([]);
  const [chargement, setChargement] = useState(true);
  const marquageEffectue = useRef(false);

  useEffect(() => {
    marquageEffectue.current = false;
    setChargement(true);

    fetch(`${API_BASE}/notifications/${proprietaireId}`)
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) setNotifications(data);
      })
      .catch(err => console.error("Erreur notifications:", err))
      .finally(() => setChargement(false));
  }, [proprietaireId]);

  // Marque tout comme lu une fois la liste affichée — le passage sur cet
  // onglet EST l'action de lecture. On garde volontairement l'affichage
  // (bordure dorée) basé sur le statut au moment du chargement, pour que
  // l'utilisateur voie encore ce qui était nouveau pendant cette visite.
  useEffect(() => {
    if (chargement || marquageEffectue.current) return;
    const yADuNonLu = notifications.some(n => n.statut === 'NON_LU');
    if (!yADuNonLu) return;

    marquageEffectue.current = true;
    fetch(`${API_BASE}/notifications/${proprietaireId}/marquer-lues`, { method: 'PUT' })
      .then(() => onLu?.())
      .catch(err => console.error('Erreur marquage lu:', err));
  }, [chargement, notifications, proprietaireId, onLu]);

  const nonLues = notifications.filter(n => n.statut === 'NON_LU').length;

  return (
    <div>
      <h3 style={{ marginBottom: 16, color: s.statVal.color as string, fontFamily: "'Cormorant Garamond', serif", fontWeight: 600, fontSize: 18, display: 'flex', alignItems: 'center', gap: 8 }}>
        <i className="ti ti-bell" style={{ color: '#D4A017' }} />
        Vos demandes et alertes ({notifications.length})
        {nonLues > 0 && (
          <span style={{ background: 'rgba(212,160,23,0.15)', color: '#D4A017', fontSize: 11, fontWeight: 700, padding: '2px 9px', borderRadius: 20 }}>
            {nonLues} nouvelle{nonLues > 1 ? 's' : ''}
          </span>
        )}
      </h3>

      {chargement ? (
        <div style={{ padding: 30, textAlign: 'center', color: s.statSub.color as string }}>
          <i className="ti ti-loader animate-spin" style={{ fontSize: 22, display: 'block', marginBottom: 8, color: '#D4A017' }} />
          Chargement...
        </div>
      ) : notifications.length === 0 ? (
        <div style={s.panel}>
          <div style={{ padding: 30, textAlign: 'center', color: s.statSub.color as string }}>
            <i className="ti ti-bell-off" style={{ fontSize: 28, display: 'block', marginBottom: 10, color: 'rgba(212,160,23,0.25)' }} />
            Aucune notification pour le moment.
          </div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {notifications.map(notif => (
            <div
              key={notif.idNotification}
              style={{
                ...s.panel,
                borderLeft: notif.statut === 'NON_LU' ? '4px solid #D4A017' : `4px solid ${(s.panel.border as string).split(' ').pop()}`,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, gap: 12 }}>
                <strong style={{ fontSize: 13.5, color: s.statVal.color as string }}>{notif.titre}</strong>
                <span style={{ fontSize: 11, color: s.statSub.color as string, whiteSpace: 'nowrap' }}>
                  {new Date(notif.dateEnvoi).toLocaleDateString('fr-FR')}
                </span>
              </div>
              <p style={{ fontSize: 13, color: s.statSub.color as string, margin: 0, whiteSpace: 'pre-line', lineHeight: 1.5 }}>
                {notif.message}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}