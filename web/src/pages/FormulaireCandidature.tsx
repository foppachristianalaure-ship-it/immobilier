import React, { useState } from 'react';
import type { User } from './dashboard';

interface Bien {
  id: string;
  nom: string;
  adresse: string;
  loyer: string;
  type: string;
  description: string;
  statut: string;
}

interface FormulaireCandidatureProps {
  user: User;
  bien: Bien;
  onClose: () => void;
  onConfirm: (data: { 
    profession: string; 
    age: number; 
    occupants: number; 
    duree: number;
    dateDebut: string; 
  }) => void;
}

export default function FormulaireCandidature({ user, bien, onClose, onConfirm }: FormulaireCandidatureProps) {
  console.log("Contenu de l'objet user :", user);
  const [profession, setProfession] = useState('');
  const [age, setAge] = useState('');
  const [nombrePersonnes, setNombrePersonnes] = useState('1');
  const [dureeSouhaitee, setDureeSouhaitee] = useState('12');
  const [dateDebut, setDateDebut] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!dateDebut) return alert("Veuillez sélectionner une date d'aménagement.");

    onConfirm({
      profession,
      age: parseInt(age),
      occupants: parseInt(nombrePersonnes),
      duree: parseInt(dureeSouhaitee),
      dateDebut
    });
  };

  const aujourdhui = new Date().toISOString().split('T')[0];

  return (
    <div style={s.modalOverlay}>
      <div style={s.modalContainer}>
        <style>{`
          .form-input { width: 100%; background: #080e1a; border: 1px solid rgba(255,255,255,0.08); padding: 8px 12px; border-radius: 6px; color: #fff; font-size: 13px; font-family: 'Jost', sans-serif; outline: none; transition: border 0.2s; }
          .form-input:focus { border-color: #D4A017; }
          .form-label { font-size: 11px; text-transform: uppercase; letter-spacing: 1px; color: rgba(255,255,255,0.4); display: block; margin-bottom: 6px; }
          input[type="date"]::-webkit-calendar-picker-indicator { filter: invert(70%) sepia(90%) saturate(300%) hue-rotate(10deg); cursor: pointer; }
        `}</style>

        <div style={s.modalHeader}>
          <div>
            <div style={{ fontSize: 16, fontWeight: 600, color: '#fff' }}>Dossier de candidature</div>
            <div style={{ fontSize: 11, color: '#D4A017', marginTop: 2 }}>Bien ciblé : {bien.nom}</div>
          </div>
          <button onClick={onClose} style={s.btnCloseModal}>&times;</button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {/* SECTION INFOS PROFIL */}
          <div style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.04)', borderRadius: 8, padding: 12 }}>
            <div style={{ fontSize: 10, color: '#D4A017', fontWeight: 500, letterSpacing: 1, textTransform: 'uppercase', marginBottom: 8 }}>Informations Personnelles</div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, fontSize: 12 }}>
              <div><span style={{ color: 'rgba(255,255,255,0.3)' }}>Nom :</span> <span style={{ color: '#fff' }}>{user.nom || 'N/A'} {user.prenom || ''}</span></div>
              <div><span style={{ color: 'rgba(255,255,255,0.3)' }}>Tél :</span> <span style={{ color: '#fff' }}>{user.telephone || 'Non renseigné'}</span></div>
              <div style={{ gridColumn: 'span 2' }}><span style={{ color: 'rgba(255,255,255,0.3)' }}>E-mail :</span> <span style={{ color: '#fff' }}>{user.email || 'Non renseigné'}</span></div>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div>
              <label className="form-label">Profession</label>
              <input type="text" required placeholder="Ex: Ingénieur" className="form-input" value={profession} onChange={(e) => setProfession(e.target.value)} />
            </div>
            <div>
              <label className="form-label">Âge</label>
              <input type="number" required min="18" placeholder="Ex: 24" className="form-input" value={age} onChange={(e) => setAge(e.target.value)} />
            </div>
            <div>
              <label className="form-label">Futurs Occupants</label>
              <select className="form-input" value={nombrePersonnes} onChange={(e) => setNombrePersonnes(e.target.value)}>
                <option value="1">1 personne (Seul)</option>
                <option value="2">2 personnes (Couple)</option>
                <option value="3">3 personnes (Famille)</option>
              </select>
            </div>
            <div>
              <label className="form-label">Durée souhaitée</label>
              <select className="form-input" value={dureeSouhaitee} onChange={(e) => setDureeSouhaitee(e.target.value)}>
                <option value="3">3 mois</option>
                <option value="6">6 mois</option>
                <option value="12">12 mois</option>
              </select>
            </div>
            <div style={{ gridColumn: 'span 2' }}>
              <label className="form-label" style={{ color: '#D4A017' }}>Date d'aménagement</label>
              <input type="date" required min={aujourdhui} className="form-input" value={dateDebut} onChange={(e) => setDateDebut(e.target.value)} />
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 6 }}>
            <button type="button" onClick={onClose} style={{ background: 'transparent', border: 'none', color: 'rgba(255,255,255,0.4)', cursor: 'pointer' }}>Annuler</button>
            <button type="submit" style={{ background: '#D4A017', border: 'none', padding: '8px 16px', borderRadius: 6, fontWeight: 600, cursor: 'pointer' }}>Confirmer et Postuler</button>
          </div>
        </form>
      </div>
    </div>
  );
}

const s = {
  modalOverlay: { position: 'fixed' as const, top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.85)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 },
  modalContainer: { background: '#0b1220', border: '1px solid rgba(212,160,23,0.2)', borderRadius: 16, width: '100%', maxWidth: 480, padding: 22 },
  modalHeader: { display: 'flex', justifyContent: 'space-between', marginBottom: 16 },
  btnCloseModal: { background: 'none', border: 'none', color: '#fff', fontSize: 24, cursor: 'pointer' }
};