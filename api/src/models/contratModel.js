const db = require('../config/db'); // Ton fichier de connexion à la BDD

const Contrat = {
  create: async (data) => {
    const query = `
      INSERT INTO contrat_de_bail 
      (date_debut, date_fin, montant_loyer, statut, id_locataire, id_bien) 
      VALUES (?, ?, ?, ?, ?, ?)
    `;
    const [result] = await db.execute(query, [
      data.date_debut, 
      data.date_fin, 
      data.montant_loyer, 
      data.statut, 
      data.id_locataire, 
      data.id_bien
    ]);
    return result;
  }
};

module.exports = Contrat;