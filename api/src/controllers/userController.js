const User = require('../models/userModel');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

exports.register = async (req, res) => {
    try {
        // Ajout de 'adresse' dans la déstructuration
        const { nom, prenom, email, telephone, adresse, mot_de_passe, role } = req.body;
        
        // Hachage du mot de passe
        const hashedPwd = await bcrypt.hash(mot_de_passe, 10);
        
        // On envoie toutes les données, y compris l'adresse, au modèle
        await User.create({ 
            nom, 
            prenom, 
            email, 
            telephone, 
            adresse, 
            mot_de_passe: hashedPwd, 
            role 
        });
        
        res.status(201).json({ message: "Utilisateur créé avec succès (statut KYC: EN_ATTENTE par défaut)" });
    } catch (error) {
    console.error("ERREUR BACKEND :", error); // Ajoute ceci pour voir l'erreur dans ton terminal
    res.status(500).json({ message: error.message });
}
};

exports.login = async (req, res) => {
    try {
        const { email, mot_de_passe } = req.body;

        const user = await User.findByEmail(email);
        if (!user) {
            return res.status(401).json({ message: "Email ou mot de passe incorrect." });
        }

        const isMatch = await bcrypt.compare(mot_de_passe, user.mot_de_passe);
        if (!isMatch) {
            return res.status(401).json({ message: "Email ou mot de passe incorrect." });
        }

        const token = jwt.sign(
            { id: user.id, email: user.email, role: user.role }, 
            process.env.JWT_SECRET,
            { expiresIn: '24h' }
        );

        res.json({
            message: "Connexion réussie !",
            token: token,
            user: {
                id: user.id,
                nom: user.nom,
                prenom: user.prenom,
                email: user.email,
                telephone: user.telephone,
                adresse: user.adresse ,
                mot_de_passe: user.mot_de_passe,
                role: user.role,
            
                
            }
        });

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};
exports.getAllUsers = async (req, res) => {

    try {

        const users = await User.getAll();

        res.json(users);

    } catch (error) {

        res.status(500).json({ error: error.message });

    }

};
