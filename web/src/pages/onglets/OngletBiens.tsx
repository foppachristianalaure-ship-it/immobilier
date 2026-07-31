import React, { useState } from 'react';

export interface Bien {
  id: string;
  nom: string;
  adresse: string;
  loyer: string;
  type: string;
  description: string;
  url_image: string;
  statut: 'Disponible' | 'Loué';
  dateCreation?: string;
}

interface OngletBiensProps {
  biens: Bien[];
  onAdd: (nouveauBien: Omit<Bien, 'id' | 'statut' | 'dateCreation'>) => void;
  onEdit: (id: string, bienModifie: Partial<Bien>) => void;
  onDelete: (id: string) => void;
  styles: Record<string, React.CSSProperties>;
}

export const OngletBiens = ({ biens, onAdd, onEdit, onDelete, styles: s }: OngletBiensProps) => {
  const [rechercheBienPro, setRechercheBienPro] = useState('');
  const [triCritere, setTriCritere] = useState<'nom' | 'prix' | 'date'>('nom');
  const [triOrdre, setTriOrdre] = useState<'asc' | 'desc'>('asc');

  const [showForm, setShowForm] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [currentBienId, setCurrentBienId] = useState<string | null>(null);

  const [nom, setNom] = useState('');
  const [adresse, setAdresse] = useState('');
  const [loyer, setLoyer] = useState('');
  const [type, setType] = useState('Appartement');
  const [description, setDescription] = useState('');
  const [urlImage, setUrlImage] = useState('');

  const openCreateForm = () => {
    setIsEditing(false);
    setCurrentBienId(null);
    setNom(''); setAdresse(''); setLoyer(''); setType('Appartement'); setDescription(''); setUrlImage('');
    setShowForm(true);
  };

  const openEditForm = (bien: Bien) => {
    setIsEditing(true);
    setCurrentBienId(bien.id);
    setNom(bien.nom);
    setAdresse(bien.adresse);
    setLoyer(bien.loyer);
    setType(bien.type);
    setDescription(bien.description);
    setUrlImage(bien.url_image);
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nom || !adresse || !loyer) return;

    const bienData: Partial<Bien> = { 
      nom, adresse, loyer, type, description, url_image: urlImage, statut: 'Disponible' as const 
    };

    try {
      if (isEditing && currentBienId) {
        const response = await fetch(`http://localhost:3001/api/biens/${currentBienId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(bienData),
          credentials: 'include'
        });
        if (response.ok) {
          onEdit(currentBienId, bienData);
          setShowForm(false);
          window.location.reload();
        }
      } else {
        const response = await fetch('http://localhost:3001/api/biens', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(bienData),
          credentials: 'include'
        });
        if (response.ok) {
          setShowForm(false);
          window.location.reload();
        }
      }
    } catch (err) {
      console.error("Erreur lors de la soumission :", err);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Êtes-vous sûr de vouloir supprimer ce bien ?")) return;
    try {
      const response = await fetch(`http://localhost:3001/api/biens/${id}`, {
        method: 'DELETE',
        credentials: 'include'
      });
      if (response.ok) {
        onDelete(id);
        window.location.reload();
      }
    } catch (err) {
      console.error("Erreur lors de la suppression :", err);
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => setUrlImage(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  const biensFiltres = biens.filter(bien => 
    bien.nom.toLowerCase().includes(rechercheBienPro.toLowerCase()) || 
    bien.adresse.toLowerCase().includes(rechercheBienPro.toLowerCase())
  );

  const biensTries = [...biensFiltres].sort((a, b) => {
    let valA: any, valB: any;
    if (triCritere === 'nom') { valA = a.nom.toLowerCase(); valB = b.nom.toLowerCase(); }
    else if (triCritere === 'prix') { valA = parseInt(a.loyer) || 0; valB = parseInt(b.loyer) || 0; }
    else { valA = a.dateCreation ? new Date(a.dateCreation).getTime() : 0; valB = b.dateCreation ? new Date(b.dateCreation).getTime() : 0; }
    return triOrdre === 'asc' ? (valA > valB ? 1 : -1) : (valA < valB ? 1 : -1);
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Zone de recherche et tri */}
      <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', position: 'relative', flex: 1 }}>
          <i className="ti ti-search" style={{ position: 'absolute', left: 12, color: 'rgba(255,255,255,0.4)' }} />
          <input 
            type="text" 
            placeholder="Rechercher un bien..." 
            value={rechercheBienPro} 
            onChange={e => setRechercheBienPro(e.target.value)} 
            style={{ ...s.input, paddingLeft: 35, flex: 1 }} 
          />
        </div>
        <select onChange={e => setTriCritere(e.target.value as any)} style={s.input}>
          <option value="nom">Trier par Nom</option>
          <option value="prix">Trier par Prix</option>
          <option value="date">Trier par Date</option>
        </select>
        <button onClick={() => setTriOrdre(prev => prev === 'asc' ? 'desc' : 'asc')} style={s.btnGold}>
          <i className={`ti ti-sort-${triOrdre === 'asc' ? 'ascending' : 'descending'}`} />
        </button>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ fontSize: 14, color: 'rgba(255,255,255,0.6)' }}>{biensTries.length} propriété(s)</div>
        {!showForm && <button onClick={openCreateForm} style={s.btnGoldLarge || s.btnGold}><i className="ti ti-plus" /> Ajouter un bien</button>}
      </div>

      {showForm && (
        <div style={s.panelHighlight || s.panel}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <div style={s.panelTitle}><i className={isEditing ? "ti ti-edit" : "ti ti-plus"} /> {isEditing ? "Modifier" : "Créer"}</div>
            <button onClick={() => setShowForm(false)} style={s.btnCancel || s.btnReject}>Annuler</button>
          </div>
          <form onSubmit={handleSubmit} style={s.form}>
            <div style={s.formGrid || { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <input type="text" placeholder="Nom" value={nom} onChange={e => setNom(e.target.value)} style={s.input} required />
                <input type="text" placeholder="Adresse" value={adresse} onChange={e => setAdresse(e.target.value)} style={s.input} required />
                <input type="number" placeholder="Loyer" value={loyer} onChange={e => setLoyer(e.target.value)} style={s.input} required />
                <select value={type} onChange={e => setType(e.target.value)} style={s.input}>
                  <option value="Appartement">Appartement</option>
                  <option value="Studio">Studio</option>
                  <option value="Villa">Villa</option>
                  <option value="Chambre">Chambre</option>
                </select>
                <textarea placeholder="Description" value={description} onChange={e => setDescription(e.target.value)} style={s.textarea} rows={4} />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <input type="text" placeholder="URL Image" value={urlImage} onChange={e => setUrlImage(e.target.value)} style={s.input} />
                <label style={{ cursor: 'pointer', background: '#D4A017', padding: '6px 12px', borderRadius: 6, textAlign: 'center' }}>
                  Uploader local <input type="file" accept="image/*" onChange={handleImageUpload} style={{ display: 'none' }} />
                </label>
              </div>
            </div>
            <button type="submit" style={{ ...s.btnGold, width: '100%', marginTop: 20 }}>{isEditing ? "Enregistrer" : "Publier"}</button>
          </form>
        </div>
      )}

      <div style={s.panel}>
        <div style={s.panelTitle}><i className="ti ti-building" /> Vos propriétés</div>
        {biensTries.map(bien => (
          <div key={bien.id} style={{ display: 'flex', alignItems: 'center', gap: 16, padding: 16, borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
            <img src={bien.url_image || 'https://images.unsplash.com/photo-1564013799919-ab600027ffc6'} alt={bien.nom} style={{ width: 100, height: 80, objectFit: 'cover', borderRadius: 8 }} />
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 4 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontSize: 10, background: 'rgba(212,160,23,0.1)', color: '#D4A017', padding: '2px 8px', borderRadius: 4, fontWeight: 600 }}>{bien.type}</span>
                <span style={{ fontSize: 14, fontWeight: 600, color: '#fff' }}>{bien.nom}</span>
              </div>
              <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.5)' }}><i className="ti ti-map-pin" /> {bien.adresse}</div>
              <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.7)', fontStyle: 'italic', marginTop: 4 }}>{bien.description}</div>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 8 }}>
              <div style={{ fontSize: 16, fontWeight: 700, color: '#D4A017' }}>{parseInt(bien.loyer).toLocaleString()} FCFA</div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button onClick={() => openEditForm(bien)} style={s.btnEdit || s.btnGold}><i className="ti ti-edit" /></button>
                <button onClick={() => handleDelete(bien.id)} style={s.btnDelete || s.btnReject}><i className="ti ti-trash" /></button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default OngletBiens;