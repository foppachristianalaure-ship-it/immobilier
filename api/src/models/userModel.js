const db = require('../config/db');

const User = {
    create: async (userData) => {
        const { nom, prenom, email, telephone, adresse, mot_de_passe, role } = userData;
        const sql = "INSERT INTO utilisateur (nom, prenom, email, telephone, adresse, mot_de_passe, role) VALUES (?, ?, ?, ?, ?, ?, ?)";
        return db.execute(sql, [nom, prenom, email, telephone, adresse, mot_de_passe, role]);
    },
    getAll: async () => {
    const sql = "SELECT id, nom, prenom, email, telephone, adresse, role, statutkyc FROM utilisateur";
    const [rows] = await db.execute(sql);
    return rows
},
    
    findByEmail: async (email) => {
        const sql = "SELECT * FROM utilisateur WHERE email = ?";
        const [rows] = await db.execute(sql, [email]);
        return rows[0];
    }

};

module.exports = User;