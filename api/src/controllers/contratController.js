const Contrat = require('../models/contratModel');

exports.creerContrat = async (req, res) => {
  try {
    const { date_debut, date_fin, montant_loyer, statut, id_locataire, id_bien } = req.body;
    
    await Contrat.create({ 
      date_debut, date_fin, montant_loyer, statut, id_locataire, id_bien 
    });
    
    res.status(201).json({ message: "Contrat créé dans la base de données SQL !" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};