import React, { useState, useEffect } from 'react';

const OngletMessages = ({ user }: { user: any }) => {
    const [contacts, setContacts] = useState([]);
    const [selectedContact, setSelectedContact] = useState<any>(null);
    const [messages, setMessages] = useState([]);
    const [contenu, setContenu] = useState('');
    
    const monId = Number(user?.id);

    useEffect(() => {
        fetch('http://localhost:3001/api/contacts-messagerie', { credentials: 'include' })
            .then(res => res.json())
            .then(data => setContacts(data))
            .catch(err => console.error(err));
    }, []);

    useEffect(() => {
        if (!selectedContact) return;
        const chargerMessages = () => {
            fetch(`http://localhost:3001/api/messages/${selectedContact.id}`, { credentials: 'include' })
                .then(res => res.json())
                .then(data => setMessages(data))
                .catch(err => console.error(err));
        };
        chargerMessages();
        const interval = setInterval(chargerMessages, 3000);
        return () => clearInterval(interval);
    }, [selectedContact]);

    const handleSend = async () => {
    if (!contenu.trim() || !selectedContact) return;
    
    try {
        const response = await fetch('http://localhost:3001/api/messages', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include', // <--- C'EST CETTE LIGNE QUI MANQUAIT
            body: JSON.stringify({ id_destinataire: selectedContact.id, contenu })
        });

        if (response.ok) {
            setContenu(''); // Vide le champ seulement si succès
        } else {
            console.error("Erreur lors de l'envoi, statut :", response.status);
        }
    } catch (err) {
        console.error("Erreur réseau :", err);
    }
};
    return (
        <div style={{ display: 'flex', height: '80vh', border: '1px solid #333', borderRadius: '8px', overflow: 'hidden', backgroundColor: '#0a1120', color: 'white' }}>
            {/* Colonne gauche */}
            <div style={{ width: '33%', borderRight: '1px solid #333', backgroundColor: '#0d1629', padding: '16px', overflowY: 'auto' }}>
                <h2 style={{ marginBottom: '16px', fontSize: '1.2rem' }}>Conversations</h2>
                {contacts.map((c: any) => (
                    <div 
                        key={c.id} 
                        onClick={() => setSelectedContact(c)}
                        style={{ padding: '12px', cursor: 'pointer', marginBottom: '8px', borderRadius: '6px', backgroundColor: selectedContact?.id === c.id ? '#1e3a8a' : '#162035' }}
                    >
                        {c.prenom} {c.nom}
                    </div>
                ))}
            </div>

            {/* Colonne droite */}
            <div style={{ width: '67%', display: 'flex', flexDirection: 'column' }}>
                {selectedContact ? (
                    <>
                        <div style={{ padding: '16px', borderBottom: '1px solid #333', fontWeight: 'bold', backgroundColor: '#0d1629' }}>
                            Discussion avec {selectedContact.prenom}
                        </div>
                        <div style={{ flex: 1, overflowY: 'auto', padding: '16px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                            {messages.map((m: any) => (
                                <div 
                                    key={m.idMessage} 
                                    style={{ 
                                        padding: '10px 15px', 
                                        borderRadius: '15px', 
                                        maxWidth: '70%', 
                                        alignSelf: Number(m.id_expediteur) === monId ? 'flex-end' : 'flex-start',
                                        backgroundColor: Number(m.id_expediteur) === monId ? '#2563eb' : '#374151',
                                        color: '#ffffff'
                                    }}
                                >
                                    {m.contenu}
                                </div>
                            ))}
                        </div>
                        <div style={{ padding: '16px', borderTop: '1px solid #333', display: 'flex', gap: '10px', backgroundColor: '#0d1629' }}>
                            <input 
                                value={contenu}
                                onChange={(e) => setContenu(e.target.value)}
                                style={{ flex: 1, padding: '10px', borderRadius: '5px', border: '1px solid #444', backgroundColor: '#000', color: '#fff' }}
                                placeholder="Votre message..."
                            />
                            <button onClick={handleSend} style={{ padding: '10px 20px', borderRadius: '5px', border: 'none', backgroundColor: '#2563eb', color: 'white', cursor: 'pointer' }}>
                                Envoyer
                            </button>
                        </div>
                    </>
                ) : (
                    <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#9ca3af' }}>
                        Sélectionnez un contact pour commencer à discuter
                    </div>
                )}
            </div>
        </div>
    );
};

export default OngletMessages;