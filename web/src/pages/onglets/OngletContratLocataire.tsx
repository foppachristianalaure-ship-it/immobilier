import React, { useState, useEffect } from 'react';

const OngletContratLocataire = ({ user }: { user: any }) => {
    const [contrat, setContrat] = useState<any>(null);
    const [chargement, setChargement] = useState(true);

    // Récupérer le contrat partagé uniquement
    useEffect(() => {
        fetch('http://localhost:3001/api/contrat-partage', { credentials: 'include' })
            .then(res => res.ok ? res.json() : null)
            .then(data => {
                setContrat(data);
                setChargement(false);
            })
            .catch(() => setChargement(false));
    }, []);

    const telechargerContrat = async (idContrat: string) => {
        try {
            const res = await fetch(`http://localhost:3001/api/telecharger-contrat/${idContrat}`, {
                credentials: 'include'
            });
            if (!res.ok) throw new Error("Accès refusé");
            
            const blob = await res.blob();
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `Contrat_Bail_${idContrat}.pdf`;
            document.body.appendChild(a);
            a.click();
            a.remove();
        } catch (err) {
            alert("Erreur lors du téléchargement du contrat.");
        }
    };

    return (
        <div style={{ padding: '20px', color: 'white', backgroundColor: '#0a1120', borderRadius: '8px', border: '1px solid #333' }}>
            <h2 style={{ marginBottom: '20px', fontSize: '1.5rem' }}>Mon Contrat de Bail</h2>
            {chargement ? <p>Chargement...</p> : contrat ? (
                <div style={{ backgroundColor: '#0d1629', padding: '20px', borderRadius: '8px', border: '1px solid #333' }}>
                    <p style={{ marginBottom: '10px' }}><strong>Bien :</strong> {contrat.adresse_bien}</p>
                    <p style={{ marginBottom: '10px' }}><strong>Loyer :</strong> {contrat.montant_loyer} FCFA</p>
                    <p style={{ marginBottom: '10px' }}><strong>Statut :</strong> <span style={{ color: '#22c55e' }}>Partagé par le propriétaire</span></p>
                    <button 
                        onClick={() => telechargerContrat(contrat.id)}
                        style={{ marginTop: '15px', backgroundColor: '#2563eb', padding: '10px 20px', borderRadius: '5px', color: 'white', border: 'none', cursor: 'pointer' }}
                    >
                        Télécharger le PDF
                    </button>
                </div>
            ) : (
                <p style={{ color: '#9ca3af' }}>Aucun contrat partagé par votre propriétaire pour le moment.</p>
            )}
        </div>
    );
};

export default OngletContratLocataire;