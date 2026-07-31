const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');
const multer = require('multer');
const path = require('path');
const nodemailer = require('nodemailer');
const fs = require('fs');
const PDFDocument = require('pdfkit');

//const path = './quittances';
require('dotenv').config();

const app = express();
const JWT_SECRET = 'estm_2026_hom_secret'; // Centralisé ici
// Configuration du transporteur pour l'envoi d'e-mails
const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: { 
        user: process.env.EMAIL_USER, 
        pass: process.env.EMAIL_PASS
    }
});
// Vérification de la configuration du transporteur
transporter.verify((error, success) => {
    if (error) {
        console.error("Erreur de configuration Email :", error);
    } else {
        console.log("Le serveur est prêt à envoyer des emails pour Hom.loc !");
    }
})
function verifierContratsExpirants() {
    const sql = `
        SELECT
            c.id AS id_contrat,
            c.date_fin,
            loc.id AS id_locataire,
            loc.email AS email_locataire,
            loc.nom AS nom_locataire,
            b.nom AS nom_bien,
            b.id_proprietaire,
            prop.email AS email_proprietaire
        FROM contrat_de_bail c
        JOIN bien_immobilier b ON c.id_bien = b.id
        JOIN utilisateur loc ON c.id_locataire = loc.id
        JOIN utilisateur prop ON b.id_proprietaire = prop.id
        WHERE c.statut = 'VALIDE'
          AND c.rappel_fin_envoye = 0
          AND DATEDIFF(c.date_fin, CURDATE()) <= 5
          AND DATEDIFF(c.date_fin, CURDATE()) >= 0
    `;
 
    db.query(sql, async (err, contrats) => {
        if (err) return console.error("Erreur vérification contrats expirants:", err);
 
        for (const c of contrats) {
            const dateFinFr = new Date(c.date_fin).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
 
            // Email au locataire
            try {
                await transporter.sendMail({
                    from: '"Hom.loc" <noreply@homloc.com>',
                    to: c.email_locataire,
                    subject: 'Votre contrat de bail arrive à échéance',
                    text: `Bonjour ${c.nom_locataire}, votre contrat de bail pour "${c.nom_bien}" se termine le ${dateFinFr}. Contactez votre propriétaire si vous souhaitez le renouveler.`
                });
            } catch (mailErr) {
                console.error("Erreur envoi email fin de contrat (locataire):", mailErr);
            }
 
            // Notification in-app au locataire
            db.query(
                `INSERT INTO notification (id_utilisateur, titre, message, dateEnvoi, statut, type) VALUES (?, ?, ?, NOW(), 'NON_LU', 'FIN_CONTRAT')`,
                [c.id_locataire, 'Fin de contrat approche', `Votre bail pour "${c.nom_bien}" se termine le ${dateFinFr}.`]
            );
 
            // Notification in-app au propriétaire (pour anticiper le renouvellement)
            db.query(
                `INSERT INTO notification (id_utilisateur, titre, message, dateEnvoi, statut, type) VALUES (?, ?, ?, NOW(), 'NON_LU', 'FIN_CONTRAT')`,
                [c.id_proprietaire, 'Fin de contrat approche', `Le bail de ${c.nom_locataire} pour "${c.nom_bien}" se termine le ${dateFinFr}.`]
            );
 
            // On marque comme envoyé pour ne pas spammer les jours suivants
            db.query(`UPDATE contrat_de_bail SET rappel_fin_envoye = 1 WHERE id = ?`, [c.id_contrat]);
        }
    });
}

// --- MIDDLEWARES ---
app.use(cors({
    origin: ['http://localhost:3000', 'http://localhost:50763'],
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    exposedHeaders: ['set-cookie']
}));
app.use(express.json());
app.use(cookieParser());
app.use(express.urlencoded({ extended: true }));

// --- BASE DE DONNÉES ---
const db = mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    port: 3307
});

// --- MIDDLEWARE AUTH ---
const verifyToken = (req, res, next) => {
    // Vérifie d'abord le header Authorization, puis le cookie
    const authHeader = req.headers['authorization'];
    const token = authHeader ? authHeader.split(' ')[1] : req.cookies.token;
    
    if (!token) return res.status(401).json({ message: "Non autorisé" });

    jwt.verify(token, JWT_SECRET, (err, decoded) => {
        if (err) return res.status(403).json({ message: "Token invalide" });
        req.user = decoded;
        next();
    });
};

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, 'uploads/'); // Assurez-vous que le dossier 'uploads' existe à la racine
    },
    filename: (req, file, cb) => {
        // Nom unique : timestamp + extension originale
        cb(null, Date.now() + path.extname(file.originalname));
    }
});

const upload = multer({ storage: storage });

// Rendre le dossier 'uploads' accessible depuis le web (pour afficher les photos)
app.use('/uploads', express.static('uploads'));
// Middleware pour logger les requêtes entrantes
//app.use((req, res, next) => {
  //  console.log(`Requête reçue : ${req.method} ${req.url}`);
   // next();
//});

// --- ROUTES ---

// LOGIN CORRIGÉ
app.post('/api/login', (req, res) => {
    const { email, mot_de_passe } = req.body;
    const sql = "SELECT id, nom, prenom, email, role, mot_de_passe FROM utilisateur WHERE email = ?";
    
    db.query(sql, [email], async (err, result) => {
        if (err) return res.status(500).json({ message: "Erreur serveur" });
        if (result.length === 0) return res.status(401).json({ message: "Email ou mot de passe incorrect" });

        const user = result[0];
        const match = await bcrypt.compare(mot_de_passe, user.mot_de_passe);
        if (!match) return res.status(401).json({ message: "Email ou mot de passe incorrect" });

        const token = jwt.sign({ id: user.id, role: user.role }, JWT_SECRET, { expiresIn: '8h' });

        res.cookie('token', token, { 
            httpOnly: true, 
            secure: false, 
            sameSite: 'strict',
            maxAge: 8 * 60 * 60 * 1000 
        });
        
        // AJOUTE LE TOKEN DANS LA RÉPONSE
        res.status(200).json({ success: true, role: user.role, token: token });
    });
});
app.get('/api/me', verifyToken, (req, res) => {
    const sql = "SELECT id, nom, prenom, email, telephone, adresse, role FROM utilisateur WHERE id = ?";
    db.query(sql, [req.user.id], (err, results) => {
        if (err) return res.status(500).json({ message: "Erreur serveur" });
        if (results.length === 0) return res.status(404).json({ message: "Utilisateur non trouvé" });
        res.json({ user: results[0] });
    });
});

// Route pour récupérer tous les utilisateurs inscrits
app.get('/api/users', (req, res) => {
    const sql = "SELECT id, nom, prenom, email, telephone, adresse, role FROM utilisateur";
    
    db.query(sql, (err, results) => {
        if (err) {
            console.error(err);
            return res.status(500).json({ message: "Erreur lors de la récupération" });
        }
        res.status(200).json(results);
    });
});

// Route pour récupérer les biens immobiliers liés à l'utilisateur connecté
app.get('/api/mes-biens', verifyToken, (req, res) => {
    // On récupère uniquement les biens de l'utilisateur connecté
    const id_proprietaire = req.user.id; 
    
    const sql = "SELECT * FROM bien_immobilier WHERE id_proprietaire = ?";
    db.query(sql, [id_proprietaire], (err, results) => {
        if (err) {
            console.error("Erreur SQL :", err);
            return res.status(500).json({ message: "Erreur serveur" });
        }
        res.json(results); // Envoie la liste des biens au front
    });
});


//route enregistrement d'un utilisateur (locataire ou propriétaire)

app.post('/api/register', async (req, res) => {
    const { nom, prenom, email, telephone, adresse, mot_de_passe, confirmation_mot_de_passe, role } = req.body;
    const roleFormat = role ? role.toUpperCase() : '';

    if (mot_de_passe !== confirmation_mot_de_passe) {
        return res.status(400).json({ message: "Les mots de passe ne correspondent pas." });
    }

    db.getConnection((err, connection) => {
        if (err) return res.status(500).json({ message: "Erreur connexion" });

        connection.beginTransaction(async (err) => {
            if (err) { connection.release(); return res.status(500).json({ message: "Erreur transaction" }); }

            try {
                const hashedPassword = await bcrypt.hash(mot_de_passe, 10);
                
                // 1. Insertion Parent (avec adresse et mot_de_passe)
                const sqlUser = `INSERT INTO utilisateur (nom, prenom, email, telephone, adresse, mot_de_passe, role) 
                                 VALUES (?, ?, ?, ?, ?, ?, ?)`;
                
                connection.query(sqlUser, [nom, prenom, email, telephone, adresse, hashedPassword, roleFormat], (err, result) => {
                    if (err) {
                        return connection.rollback(() => { connection.release(); res.status(500).json({ message: "Erreur user: " + err.message }); });
                    }

                    const userId = result.insertId;
                    let sqlChild;
                    let paramsChild = [userId];

                    // 2. Choix de la table enfant avec les noms de colonnes exacts
                    if (roleFormat === 'PROPRIETAIRE') {
                        sqlChild = "INSERT INTO proprietaire (id_utilisateur, revenu_totaux, nombre_de_biens) VALUES (?, 0, 0)";
                    } else if (roleFormat === 'LOCATAIRE') {
                        // Correction ici : statut_paiement avec un 'i'
                        sqlChild = "INSERT INTO locataire (id_utilisateur, date_entree, caution, statut_paiement) VALUES (?, NULL, 0, 'NON_PAYE')";
                    } else {
                        sqlChild = "INSERT INTO gestionnaire (id_utilisateur, commission, nombre_de_bien_gere) VALUES (?, 0, 0)";
                    }

                    // 3. Insertion Enfant
                    connection.query(sqlChild, paramsChild, (err) => {
                        if (err) {
                            return connection.rollback(() => { connection.release(); res.status(500).json({ message: "Erreur enfant: " + err.message }); });
                        }

                        connection.commit((err) => {
                            if (err) return connection.rollback(() => { connection.release(); res.status(500).json({ message: "Erreur commit" }); });
                            connection.release();
                            res.status(201).json({ success: true, message: "Inscription complète réussie !" });
                        });
                    });
                });
            } catch (error) {
                connection.rollback(() => { connection.release(); res.status(500).json({ message: "Erreur serveur" }); });
            }
        });
    });
});
function syncStatutBiens() {
    const sqlLouer = `
        UPDATE bien_immobilier 
        SET statut = 'LOUE' 
        WHERE id IN (
            SELECT DISTINCT id_bien 
            FROM contrat_de_bail 
            WHERE statut = 'VALIDE'
        )`;

    db.query(sqlLouer, (err, r1) => {
        if (err) return console.error("Erreur sync biens loués:", err);

        const sqlLiberer = `
            UPDATE bien_immobilier 
            SET statut = 'DISPONIBLE' 
            WHERE id NOT IN (
                SELECT DISTINCT id_bien 
                FROM contrat_de_bail 
                WHERE statut = 'VALIDE'
            )
            AND statut = 'LOUE'`;

        db.query(sqlLiberer, (err2, r2) => {
            if (err2) return console.error("Erreur sync biens disponibles:", err2);
            console.log(`✅ Sync biens : ${r1.affectedRows} loué(s), ${r2.affectedRows} libéré(s)`);
        });
    });
}


app.listen(3001, () => {
  console.log('Serveur Back-end Hom sur http://localhost:3001');
  syncStatutBiens();
});
// Route pour ajouter un bien immobilier lié à l'utilisateur connecté
setInterval(syncStatutBiens, 60 * 60 * 1000);
app.post('/api/biens', verifyToken, (req, res) => {
    // Récupération des données du frontend
    const { nom, adresse, loyer, type, description, url_image, statut } = req.body;
    const id_proprietaire = req.user.id; 

    // Requête SQL avec toutes les colonnes nécessaires
    const sql = `INSERT INTO bien_immobilier 
                 (nom, adresse, loyer, type, description, url_image, statut, id_proprietaire) 
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?)`;
    
    db.query(sql, [nom, adresse, loyer, type, description, url_image, statut, id_proprietaire], (err, result) => {
        if (err) {
            console.error("Erreur insertion bien :", err);
            return res.status(500).json({ error: "Erreur lors de l'enregistrement en base" });
        }
        res.status(201).json({ message: "Bien ajouté avec succès !" });
    });
});

// recuperer les biens immobilier pour le catalogue
app.get('/api/biens', (req, res) => {
    const sql = "SELECT * FROM bien_immobilier";
    db.query(sql, (err, results) => {
        if (err) return res.status(500).json({ error: "Erreur serveur" });
        res.json(results);
    });
});

// Route pour modifier un bien immobilier (avec vérification de l'appartenance)
app.put('/api/biens/:id', verifyToken, (req, res) => {
    const { id } = req.params;
    const id_proprietaire = req.user.id;
    const champsAutorises = ['nom', 'adresse', 'loyer', 'type', 'description', 'url_image', 'statut'];

    const misesAJour = Object.keys(req.body).filter(k => champsAutorises.includes(k));
    if (misesAJour.length === 0) {
        return res.status(400).json({ message: "Aucun champ valide à mettre à jour" });
    }

    const setClause = misesAJour.map(k => `${k} = ?`).join(', ');
    const valeurs = misesAJour.map(k => req.body[k]);

    const sql = `UPDATE bien_immobilier SET ${setClause} WHERE id = ? AND id_proprietaire = ?`;

    db.query(sql, [...valeurs, id, id_proprietaire], (err, result) => {
        if (err) return res.status(500).json({ error: "Erreur lors de la modification" });
        if (result.affectedRows === 0) return res.status(404).json({ message: "Bien non trouvé ou accès refusé" });
        res.json({ message: "Bien mis à jour avec succès" });
    });
});
// Route pour supprimer un bien immobilier (avec vérification de l'appartenance)
app.delete('/api/biens/:id', verifyToken, (req, res) => {
    const { id } = req.params;
    const id_proprietaire = req.user.id;

    const sql = "DELETE FROM bien_immobilier WHERE id = ? AND id_proprietaire = ?";

    db.query(sql, [id, id_proprietaire], (err, result) => {
        if (err) return res.status(500).json({ error: "Erreur lors de la suppression" });
        if (result.affectedRows === 0) return res.status(404).json({ message: "Bien non trouvé ou accès refusé" });
        
        res.json({ message: "Bien supprimé avec succès" });
    });
});

// Route pour récupérer le catalogue des biens immobilier
app.get('/api/catalogue-biens', (req, res) => {
    const sql = "SELECT * FROM bien_immobilier";
    db.query(sql, (err, results) => {
        if (err) {
            return res.status(500).json({ error: "Erreur de récupération des biens" });
        }
        res.json(results);
    });
});

app.post('/api/postuler-direct', async (req, res) => {
    const { 
        nom, prenom, email, telephone, adresse, mot_de_passe, 
        bien_id, bien_nom, proprietaire_id,
        profession, age, occupants, duree, date_amenagement 
    } = req.body;

    const checkEmailSql = "SELECT id FROM utilisateur WHERE email = ?";
    db.query(checkEmailSql, [email], async (errEmail, resEmail) => {
        if (errEmail) return res.status(500).json({ message: "Erreur serveur." });
        
        let locataireId;

        if (resEmail.length === 0) {
            const hash = await bcrypt.hash(mot_de_passe, 10);
            const insertUserSql = `INSERT INTO utilisateur (nom, prenom, email, telephone, adresse, mot_de_passe, role, statutkyc) 
                                   VALUES (?, ?, ?, ?, ?, ?, 'LOCATAIRE', 'EN_ATTENTE')`;

            db.query(insertUserSql, [nom, prenom, email, telephone, adresse, hash], (errUser, resUser) => {
                if (errUser) return res.status(500).json({ message: "Erreur création compte." });
                locataireId = resUser.insertId;
                creerCandidatureEtNotification(locataireId);
            });
        } else {
            locataireId = resEmail[0].id;
            creerCandidatureEtNotification(locataireId);
        }

        function creerCandidatureEtNotification(idLocataire) {
            // CORRECTION ICI : Noms de colonnes alignés avec 'desc candidature'
            const insertCandSql = `INSERT INTO candidature 
                (bien_id, locataire_id, profession, age, occupants, duree, date_amenagement) 
                VALUES (?, ?, ?, ?, ?, ?, ?)`;
            
            db.query(insertCandSql, [bien_id, idLocataire, profession, age, occupants, duree, date_amenagement], (errCand) => {
                if (errCand) {
                    console.error("Erreur insertion candidature :", errCand);
                    return res.status(500).json({ message: "Erreur lors de la création de la candidature." });
                }

                const titreNotification = `Candidature - ${bien_nom}`;
                const messageNotification = `Le candidat ${prenom} ${nom} a postulé. Profession : ${profession}, Âge : ${age}, Durée : ${duree}.`;

                const insertNotifSql = `INSERT INTO notification (id_utilisateur, titre, message, dateEnvoi, statut, type) 
                                        VALUES (?, ?, ?, NOW(), 'NON_LU', 'CANDIDATURE')`;
                
                const destinataire = proprietaire_id || 1;

                db.query(insertNotifSql, [destinataire, titreNotification, messageNotification], (errNotif) => {
                    if (errNotif) {
                        console.error("Erreur notification :", errNotif);
                        return res.status(500).json({ message: "Erreur notification propriétaire." });
                    }
                    
                    return res.status(201).json({
                        success: true,
                        message: "Candidature enregistrée avec succès !"
                    });
                });
            });
        }
    });
});


// Route pour supprimer une candidature et notifier le propriétaire
app.delete('/api/candidatures/:id', (req, res) => {
    const candidatureId = req.params.id;

    // 1. D'abord, on récupère les infos pour la notification (propriétaire et bien)
    const sqlSelect = `SELECT c.bien_id, b.proprietaire_id, b.nom as bien_nom 
                       FROM candidature c 
                       JOIN bien_immobilier b ON c.bien_id = b.id 
                       WHERE c.id = ?`;

    db.query(sqlSelect, [candidatureId], (err, results) => {
        if (err || results.length === 0) return res.status(500).json({ message: "Erreur" });

        const { bien_nom, proprietaire_id } = results[0];

        // 2. On supprime la candidature
        const sqlDelete = "DELETE FROM candidature WHERE id = ?";
        db.query(sqlDelete, [candidatureId], (errDel) => {
            if (errDel) return res.status(500).json({ message: "Erreur lors de la suppression" });

            // 3. ON AJOUTE LA NOTIFICATION ICI
            const insertNotif = `INSERT INTO notification (id_utilisateur, titre, message, dateEnvoi, statut, type) 
                                 VALUES (?, ?, ?, NOW(), 'NON_LU', 'ANNULATION')`;
            const msg = `La candidature pour le bien "${bien_nom}" a été retirée par le locataire.`;
            
            db.query(insertNotif, [proprietaire_id, "Candidature retirée", msg], () => {
                res.status(200).json({ success: true, message: "Candidature retirée et propriétaire averti." });
            });
        });
    });
});
// visibilite des candidatures pour le locataire
app.get('/api/mes-candidatures-locataire/:id', (req, res) => {
    const locataireId = req.params.id;
    
    // On intègre les alias ici, à l'intérieur de la variable sql
    const sql = `SELECT c.*, c.bien_id AS idBien, c.locataire_id AS idLocataire, b.nom AS bien_nom 
                 FROM candidature c 
                 JOIN bien_immobilier b ON c.bien_id = b.id 
                 WHERE c.locataire_id = ?`;
    
    db.query(sql, [locataireId], (err, results) => {
        if (err) return res.status(500).json({ error: "Erreur BDD" });
        res.json(results);
    });
});

// Route pour récupérer les candidatures reçues par un propriétaire
app.get('/api/mes-candidatures', verifyToken, (req, res) => {
    const id_proprietaire = req.user.id;

    const sql = `
        SELECT c.*, b.nom AS nom_bien, u.nom AS nom_locataire, u.email 
        FROM candidature c
        JOIN bien_immobilier b ON c.bien_id = b.id
        JOIN utilisateur u ON c.locataire_id = u.id
        WHERE b.id_proprietaire = ?`;

    db.query(sql, [id_proprietaire], (err, results) => {
        if (err) return res.status(500).json({ message: "Erreur lors de la récupération" });
        res.json(results);
    });
});

// === ROUTE : RÉCUPÉRER LES NOTIFICATIONS D'UN UTILISATEUR ===
app.get('/api/notifications/:id_utilisateur', (req, res) => {
  const { id_utilisateur } = req.params;

  // Requête SQL basée exactement sur la structure de ta table
  const query = `
    SELECT idNotification, titre, message, dateEnvoi, statut, type, id_utilisateur 
    FROM notification 
    WHERE id_utilisateur = ? 
    ORDER BY dateEnvoi DESC
  `;

  db.query(query, [id_utilisateur], (err, results) => {
    if (err) {
      console.error("❌ Erreur SQL lors de la récupération des notifications :", err.message);
      return res.status(500).json({ error: "Erreur interne du serveur lors de la récupération des notifications." });
    }

    // Renvoie le tableau de résultats au format JSON (Même s'il est vide [])
    res.json(results);
  });
});

// === ROUTE : UPLOAD KYC (Selfie + Pièce d'identité) ===
app.post('/api/upload-kyc', upload.fields([
    { name: 'selfie', maxCount: 1 },
    { name: 'piece', maxCount: 1 }
]), (req, res) => {
    // Vérification : est-ce que les fichiers sont bien là ?
    if (!req.files || !req.files['selfie'] || !req.files['piece']) {
        return res.status(400).json({ message: "Veuillez fournir un selfie et une pièce d'identité." });
    }

    const { userId } = req.body;
    const selfiePath = req.files['selfie'][0].path;
    const piecePath = req.files['piece'][0].path;

    // Mise à jour de l'utilisateur en base de données
    const sql = `UPDATE utilisateur 
                 SET selfie_path = ?, piece_id_path = ?, statutkyc = 'EN_ATTENTE' 
                 WHERE id = ?`;

    db.query(sql, [selfiePath, piecePath, userId], (err, result) => {
        if (err) {
            console.error("Erreur SQL :", err);
            return res.status(500).json({ message: "Erreur serveur lors de la sauvegarde." });
        }
        res.status(200).json({ message: "Documents envoyés avec succès !" });
    });
});


// 1. Récupérer toutes les candidatures
app.get('/api/admin/candidatures', verifyToken, (req, res) => {
    const userId = req.user.id; // ID du propriétaire connecté

    const sql = `
        SELECT c.*, 
               u.nom AS nom_locataire,
               u.prenom AS prenom_locataire,
               u.email AS email_locataire,
               u.telephone AS telephone_locataire
        FROM candidature c 
        JOIN bien_immobilier b ON c.bien_id = b.id  -- Correction ici : c.bien_id
        LEFT JOIN utilisateur u ON c.locataire_id = u.id
        WHERE b.id_proprietaire = ?`; 

    db.query(sql, [userId], (err, results) => {
        if (err) {
            console.error("Erreur SQL :", err);
            return res.status(500).json({ error: err.message });
        }
        res.json(results);
    });
});

// === ROUTE : RÉCUPÉRER LE STATUT KYC D'UN UTILISATEUR ===
app.get('/api/kyc-status/:userId', (req, res) => {
    const { userId } = req.params;
    const sql = "SELECT statutkyc, selfie_path, piece_id_path FROM utilisateur WHERE id = ?";
 
    db.query(sql, [userId], (err, results) => {
        if (err) return res.status(500).json({ message: "Erreur serveur" });
        if (results.length === 0) return res.status(404).json({ message: "Utilisateur non trouvé" });
 
        res.status(200).json({
            statut: results[0].statutkyc,
            selfie_path: results[0].selfie_path,
            piece_id_path: results[0].piece_id_path,
        });
    });
});

// === ROUTE : MODIFIER LE STATUT KYC (Admin) ===
app.post('/api/admin/update-kyc', (req, res) => {
    const { userId, nouveauStatut, motif } = req.body;

    // 1. Mise à jour du statut uniquement (sans kyc_motif)
    const sql = "UPDATE utilisateur SET statutkyc = ? WHERE id = ?";
    
    db.query(sql, [nouveauStatut, userId], (err, result) => {
        if (err) return res.status(500).json({ message: "Erreur mise à jour statut" });

        // 2. Si c'est un refus, on envoie le motif via une notification
        if (nouveauStatut === 'REFUSE') {
            const sqlNotif = `INSERT INTO notification (id_utilisateur, titre, message, dateEnvoi, statut, type) 
                              VALUES (?, ?, ?, NOW(), 'NON_LU', 'REFUS_KYC')`;
            const titre = "Dossier KYC refusé";
            const message = `Votre dossier a été refusé. Motif : ${motif}`;
            
            db.query(sqlNotif, [userId, titre, message], (errNotif) => {
                if (errNotif) console.error("Erreur envoi notification refus");
            });
        }
        
        res.status(200).json({ success: true });
    });
});
// === ROUTE : RÉCUPÉRER LES DEMANDES KYC POUR L'ADMIN ===
app.get('/api/admin/demandes-kyc', (req, res) => {
    // On sélectionne les infos utiles pour l'admin
    const sql = `
        SELECT id, nom, prenom, email, selfie_path, piece_id_path 
        FROM utilisateur 
        WHERE statutkyc = 'EN_ATTENTE'
    `;
    
    db.query(sql, (err, results) => {
        if (err) {
            console.error("Erreur récupération demandes:", err);
            return res.status(500).json({ message: "Erreur serveur" });
        }
        res.json(results);
    });
});
//liste des biens complets avec les infos du propriétaire pour l'admin
app.get('/api/admin/biens-complets', (req, res) => {
    // On utilise bien 'bien_immobilier' comme nom de table
    const sql = `
        SELECT b.*, 
               u.nom as proprio_nom, 
               u.prenom as proprio_prenom, 
               u.email as proprio_email,
               u.telephone as proprio_telephone
        FROM bien_immobilier b 
        LEFT JOIN utilisateur u ON b.id_proprietaire = u.id
    `;
    
    db.query(sql, (err, results) => {
        if (err) {
            console.error("Erreur SQL lors du fetch des biens :", err);
            return res.status(500).json({ error: "Erreur serveur" });
        }
        res.json(results || []);
    });
});

// === ROUTE : RÉCUPÉRER LES DÉTAILS D'UN UTILISATEUR POUR L'ADMIN ===
app.get('/api/admin/utilisateur-details/:id', async (req, res) => {
    const userId = req.params.id;

    try {
        // 1. Récupérer l'utilisateur
        const user = await new Promise((resolve, reject) => {
            db.query("SELECT * FROM utilisateur WHERE id = ?", [userId], (err, res) => err ? reject(err) : resolve(res[0]));
        });

        // 2. Récupérer les données liées (selon le rôle)
        let data = { ...user, demandes: [], contrats: [], biens_pro: [] };

        if (user.role === 'LOCATAIRE') {
            data.demandes = await new Promise(r => db.query("SELECT c.*, b.nom as nom_bien FROM candidature c JOIN bien_immobilier b ON c.idBien = b.id WHERE c.idLocataire = ?", [userId], (err, res) => r(res)));
            data.contrats = await new Promise(r => db.query("SELECT ct.*, b.nom as nom_bien FROM contrat_de_bail ct JOIN bien_immobilier b ON ct.id_bien = b.id WHERE ct.id_locataire = ?", [userId], (err, res) => r(res)));
        } else if (user.role === 'PROPRIETAIRE') {
            data.biens_pro = await new Promise(r => db.query("SELECT * FROM bien_immobilier WHERE id_proprietaire = ?", [userId], (err, res) => r(res)));
        }

        res.json(data);
    } catch (err) {
        res.status(500).json({ error: "Erreur lors de la récupération" });
    }
});

// Route pour traiter une candidature et générer un contrat si accepté

app.post('/api/traiter-candidature-et-generer-contrat/:id', (req, res) => {
    const { id } = req.params;
    const { statut, date_debut, duree_mois, montant_loyer, id_locataire, id_bien } = req.body;

    db.getConnection((err, connection) => {
        if (err) return res.status(500).json({ error: "Erreur de connexion serveur." });

        connection.beginTransaction((err) => {
            if (err) {
                connection.release();
                return res.status(500).json({ error: "Erreur transaction." });
            }

            const sqlCandidature = "UPDATE candidature SET statut = ? WHERE id = ?";
            connection.query(sqlCandidature, [statut, id], (err) => {
                if (err) {
                    return connection.rollback(() => {
                        connection.release();
                        res.status(500).json({ error: err.message });
                    });
                }

                if (statut === 'ACCEPTE') {
                    const sqlContrat = `INSERT INTO contrat_de_bail 
                        (date_debut, date_fin, montant_loyer, statut, id_locataire, id_bien) 
                        VALUES (?, DATE_ADD(?, INTERVAL ? MONTH), ?, 'VALIDE', ?, ?)`;

                    connection.query(sqlContrat, [date_debut, date_debut, duree_mois, montant_loyer, id_locataire, id_bien], (err) => {
                        if (err) {
                            console.error("ERREUR SQL DÉTAILLÉE :", err);
                            return connection.rollback(() => {
                                connection.release();
                                res.status(500).json({ error: "Erreur création contrat.", details: err.message });
                            });
                        }

                        // ✅ Marquer le bien comme LOUE automatiquement
                        const sqlUpdateBien = "UPDATE bien_immobilier SET statut = 'LOUE' WHERE id = ?";
                        connection.query(sqlUpdateBien, [id_bien], (errBien) => {
                            if (errBien) {
                                console.error("Erreur mise à jour statut bien:", errBien);
                            }

                            connection.commit((err) => {
                                if (err) {
                                    return connection.rollback(() => {
                                        connection.release();
                                        res.status(500).json({ error: "Erreur commit." });
                                    });
                                }
                                connection.release();
                                res.status(201).json({ success: true, message: "Candidature validée, contrat généré et bien marqué comme loué." });
                            });
                        });
                    });

                } else {
                    connection.commit(() => {
                        connection.release();
                        res.json({ success: true, message: "Candidature refusée." });
                    });
                }
            });
        });
    });
});
// Route pour récupérer les contrats d'un utilisateur
app.get('/api/contrats/:id_utilisateur', (req, res) => {
    const { id_utilisateur } = req.params;

    const sql = `
        SELECT 
            c.id, c.statut, c.reference_contrat,
            b.nom AS nom_bien, b.prix AS loyer,
            p.nom AS proprietaire_nom, p.email AS proprietaire_email,
            u.nom AS locataire_nom
        FROM contrat_de_bail c
        JOIN bien_immobilier b ON c.id_bien = b.id
        JOIN utilisateur u ON c.id_locataire = u.id
        JOIN utilisateur p ON b.id_proprietaire = p.id
        WHERE c.id_locataire = ?`;

    db.query(sql, [id_utilisateur], (err, results) => {
        if (err) return res.status(500).json({ message: "Erreur lors de la récupération des contrats" });
        res.status(200).json(results);
    });
});
// Nouvelle route pour vérifier si la messagerie est autorisée entre deux personnes
app.get('/api/contacts-messagerie', verifyToken, (req, res) => {
    const userId = req.user.id;
 
    const sql = `
        SELECT DISTINCT u.id, u.nom, u.prenom
        FROM utilisateur u
        JOIN candidature c ON (c.locataire_id = u.id OR c.bien_id IN (SELECT id FROM bien_immobilier WHERE id_proprietaire = u.id))
        JOIN bien_immobilier b ON c.bien_id = b.id
        WHERE (c.locataire_id = ? OR b.id_proprietaire = ?)
        AND c.statut = 'ACCEPTE'
        AND u.id != ?
 
        UNION
 
        SELECT DISTINCT u.id, '' AS nom, 'Gestionnaire-Hom' AS prenom
        FROM utilisateur u
        JOIN message m ON (
            (m.id_expediteur = u.id AND m.id_destinataire = ?)
            OR (m.id_destinataire = u.id AND m.id_expediteur = ?)
        )
        WHERE u.role = 'GESTIONNAIRE'`;
 
    db.query(sql, [userId, userId, userId, userId, userId], (err, results) => {
        if (err) {
            console.error(err);
            return res.status(500).json({ error: "Erreur lors de la récupération des contacts" });
        }
        res.json(results);
    });
});
// Route pour récupérer les contrats liés à l'utilisateur connecté (propriétaire ou locataire)
app.get('/api/mes-contrats', verifyToken, (req, res) => {
    const userId = req.user.id;

    const sql = `
    SELECT 
        c.id AS id_contrat,
        c.id_bien,
        c.id_locataire,
        c.date_debut,
        c.date_fin,
        TIMESTAMPDIFF(MONTH, c.date_debut, c.date_fin) AS duree_mois,
        c.montant_loyer,
        c.statut,
        loc.nom AS nom_locataire,
        loc.prenom AS prenom_locataire,
        prop.nom AS nom_proprietaire,
        prop.prenom AS prenom_proprietaire
    FROM contrat_de_bail c
    LEFT JOIN bien_immobilier b ON c.id_bien = b.id
    LEFT JOIN utilisateur loc ON c.id_locataire = loc.id
    LEFT JOIN utilisateur prop ON b.id_proprietaire = prop.id
    WHERE b.id_proprietaire = ? OR c.id_locataire = ?
    ORDER BY c.date_debut DESC`;

    db.query(sql, [userId, userId], (err, results) => {
        if (err) {
            console.error("Erreur récupération contrats:", err);
            return res.status(500).json({ error: "Erreur serveur" });
        }
        res.json(results);
    });
});

// 4) Modifier un contrat (propriétaire uniquement, vérifie l'appartenance)
app.put('/api/contrat-bail/:id', verifyToken, (req, res) => {
    const { id } = req.params;
    const { montant_loyer, duree_mois, date_debut } = req.body;
    const id_proprietaire = req.user.id;

    const sqlCheck = `
        SELECT c.id FROM contrat_de_bail c
        JOIN bien_immobilier b ON c.id_bien = b.id
        WHERE c.id = ? AND b.id_proprietaire = ?`;

    db.query(sqlCheck, [id, id_proprietaire], (err, rows) => {
        if (err) return res.status(500).json({ error: "Erreur serveur" });
        if (rows.length === 0) return res.status(404).json({ message: "Contrat non trouvé ou accès refusé" });

        const sqlUpdate = `
            UPDATE contrat_de_bail 
            SET montant_loyer = ?, date_debut = ?, date_fin = DATE_ADD(?, INTERVAL ? MONTH)
            WHERE id = ?`;

        db.query(sqlUpdate, [montant_loyer, date_debut, date_debut, duree_mois, id], (errUpd) => {
            if (errUpd) return res.status(500).json({ error: "Erreur lors de la modification" });
            res.json({ message: "Contrat mis à jour avec succès" });
        });
    });
});

// 5) Supprimer un contrat (propriétaire uniquement, vérifie l'appartenance)
app.delete('/api/contrat-bail/:id', verifyToken, (req, res) => {
    const { id } = req.params;
    const id_proprietaire = req.user.id;

    const sqlCheck = `
        SELECT c.id FROM contrat_de_bail c
        JOIN bien_immobilier b ON c.id_bien = b.id
        WHERE c.id = ? AND b.id_proprietaire = ?`;

    db.query(sqlCheck, [id, id_proprietaire], (err, rows) => {
        if (err) return res.status(500).json({ error: "Erreur serveur" });
        if (rows.length === 0) return res.status(404).json({ message: "Contrat non trouvé ou accès refusé" });

        db.query("DELETE FROM contrat_de_bail WHERE id = ?", [id], (errDel) => {
            if (errDel) return res.status(500).json({ error: "Erreur lors de la suppression" });
            res.json({ message: "Contrat supprimé avec succès" });
        });
    });
});

// Route pour envoyer un message entre deux utilisateurs (locataire et propriétaire)
app.post('/api/messages', verifyToken, (req, res) => {
    const { id_destinataire, contenu } = req.body;
    const id_expediteur = req.user.id;
    const estGestionnaire = req.user.role === 'GESTIONNAIRE';
 
    const envoyerMessage = () => {
        const insertSql = "INSERT INTO message (id_expediteur, id_destinataire, contenu) VALUES (?, ?, ?)";
        db.query(insertSql, [id_expediteur, id_destinataire, contenu], (err, result) => {
            if (err) return res.status(500).json({ error: "Erreur lors de l'envoi" });
 
            const titreNotif = estGestionnaire ? 'Nouveau message de Gestionnaire-Hom' : null;
 
            db.query("SELECT nom, prenom FROM utilisateur WHERE id = ?", [id_expediteur], (errU, userRows) => {
                const expediteurNom = estGestionnaire
                    ? 'Gestionnaire-Hom'
                    : (errU || !userRows || userRows.length === 0) ? 'Un utilisateur' : `${userRows[0].prenom} ${userRows[0].nom}`;
                const extrait = contenu.length > 100 ? contenu.slice(0, 100) + '…' : contenu;
 
                db.query(
                    `INSERT INTO notification (id_utilisateur, titre, message, dateEnvoi, statut, type)
                     VALUES (?, ?, ?, NOW(), 'NON_LU', 'MESSAGE')`,
                    [id_destinataire, titreNotif || `Nouveau message de ${expediteurNom}`, extrait],
                    (errNotif) => { if (errNotif) console.error("Erreur notification message:", errNotif); }
                );
            });
 
            res.status(201).json({ success: true });
        });
    };
 
    if (estGestionnaire) {
        // Pas de vérification de contrat pour le gestionnaire
        return envoyerMessage();
    }
 
    // Sécurité normale locataire <-> propriétaire : contrat valide requis
    const checkSql = `SELECT c.id FROM contrat_de_bail c
                      JOIN bien_immobilier b ON c.id_bien = b.id
                      WHERE ((c.id_locataire = ? AND b.id_proprietaire = ?) 
                      OR (c.id_locataire = ? AND b.id_proprietaire = ?))
                      AND c.statut = 'VALIDE'`;
 
    db.query(checkSql, [id_expediteur, id_destinataire, id_destinataire, id_expediteur], (err, results) => {
        if (err || results.length === 0) {
            return res.status(403).json({ error: "Messagerie non autorisée" });
        }
        envoyerMessage();
    });
});

// Route pour récupérer les messages entre deux utilisateurs
app.get('/api/messages/:id_contact', verifyToken, (req, res) => {
    const myId = req.user.id;
    const { id_contact } = req.params;
 
    const sql = `
        SELECT m.*, u.nom AS nom_expediteur_reel, u.prenom AS prenom_expediteur_reel, u.role AS role_expediteur
        FROM message m
        JOIN utilisateur u ON m.id_expediteur = u.id
        WHERE (m.id_expediteur = ? AND m.id_destinataire = ?) 
           OR (m.id_expediteur = ? AND m.id_destinataire = ?)
        ORDER BY m.dateEnvoi ASC`;
 
    db.query(sql, [myId, id_contact, id_contact, myId], (err, results) => {
        if (err) return res.status(500).json({ error: "Erreur serveur" });
 
        const messagesAvecNom = results.map(m => ({
            ...m,
            nom_expediteur: m.role_expediteur === 'GESTIONNAIRE'
                ? 'Gestionnaire-Hom'
                : `${m.prenom_expediteur_reel} ${m.nom_expediteur_reel}`,
        }));
 
        res.json(messagesAvecNom);
    });
});
 
//Liste des destinataires possibles pour le gestionnaire (locataires +
//      propriétaires), pour le sélecteur "notification particulière".
app.get('/api/gestionnaire/destinataires', verifyToken, verifierGestionnaire, (req, res) => {
    const sql = `SELECT id, nom, prenom, email, role FROM utilisateur WHERE role IN ('LOCATAIRE', 'PROPRIETAIRE') ORDER BY nom`;
    db.query(sql, (err, results) => {
        if (err) return res.status(500).json({ error: "Erreur serveur" });
        res.json(results);
    });
});

app.post('/api/gestionnaire/notifier', verifyToken, verifierGestionnaire, (req, res) => {
    const { destinataire_id, cible_role, titre, message } = req.body;
    const id_expediteur = req.user.id;
 
    if (!titre || !message) {
        return res.status(400).json({ message: "Titre et message requis" });
    }
 
    const envoyerA = (ids) => {
        if (ids.length === 0) {
            return res.status(400).json({ message: "Aucun destinataire trouvé" });
        }
 
        const contenuMessage = `${titre}\n\n${message}`;
 
        ids.forEach(id_destinataire => {
            db.query(
                "INSERT INTO message (id_expediteur, id_destinataire, contenu) VALUES (?, ?, ?)",
                [id_expediteur, id_destinataire, contenuMessage],
                (errMsg) => { if (errMsg) console.error("Erreur envoi message gestionnaire:", errMsg); }
            );
 
            db.query(
                `INSERT INTO notification (id_utilisateur, titre, message, dateEnvoi, statut, type)
                 VALUES (?, ?, ?, NOW(), 'NON_LU', 'GESTIONNAIRE')`,
                [id_destinataire, `Message de Gestionnaire-Hom : ${titre}`, message],
                (errNotif) => { if (errNotif) console.error("Erreur notification gestionnaire:", errNotif); }
            );
        });
 
        res.status(201).json({ success: true, nbDestinataires: ids.length });
    };
 
    // Notification particulière : un destinataire précis
    if (destinataire_id) {
        return envoyerA([destinataire_id]);
    }
 
    // Notification générale : diffusion par rôle (ou tout le monde)
    const sqlCibles = cible_role && cible_role !== 'TOUS'
        ? "SELECT id FROM utilisateur WHERE role = ?"
        : "SELECT id FROM utilisateur WHERE role IN ('LOCATAIRE', 'PROPRIETAIRE')";
    const params = cible_role && cible_role !== 'TOUS' ? [cible_role] : [];
 
    db.query(sqlCibles, params, (err, rows) => {
        if (err) return res.status(500).json({ error: "Erreur serveur" });
        envoyerA(rows.map(r => r.id));
    });
});
 

//
app.post('/api/contrat-bail/:id/partager', verifyToken, (req, res) => {
    const { id } = req.params;
    const id_proprietaire = req.user.id;

    const sqlInfo = `
        SELECT c.id_locataire, b.nom AS nom_bien
        FROM contrat_de_bail c
        JOIN bien_immobilier b ON c.id_bien = b.id
        WHERE c.id = ? AND b.id_proprietaire = ?`;

    db.query(sqlInfo, [id, id_proprietaire], (err, rows) => {
        if (err) return res.status(500).json({ error: "Erreur serveur" });
        if (rows.length === 0) return res.status(404).json({ message: "Contrat non trouvé ou accès refusé" });

        const { id_locataire, nom_bien } = rows[0];
        const titre = "Votre contrat de bail est disponible";
        const message = `Le contrat de bail pour « ${nom_bien} » a été partagé par votre propriétaire. Consultez votre espace Hom pour le télécharger.`;

        const sqlNotif = `INSERT INTO notification (id_utilisateur, titre, message, dateEnvoi, statut, type)
                          VALUES (?, ?, ?, NOW(), 'NON_LU', 'CONTRAT')`;

        db.query(sqlNotif, [id_locataire, titre, message], (errNotif) => {
            if (errNotif) return res.status(500).json({ error: "Erreur lors de l'envoi de la notification" });
            res.status(201).json({ success: true, message: "Contrat partagé avec le locataire." });
        });
    });
});

// Route pour récupérer le prochain mois de paiement pour un contrat donné
app.get('/api/paiement/prochain-mois/:idContrat', (req, res) => {
    const { idContrat } = req.params;
    // On cherche le dernier paiement validé pour ce contrat
    const sql = `
        SELECT MAX(mois_concerne) as dernier_paye 
        FROM paiement 
        WHERE id_contrat = ? AND statut = 'VALIDÉ'
    `;
    
    db.query(sql, [idContrat], (err, results) => {
        // Logique : si aucun paiement, le mois est le mois de la date_debut
        // Sinon, c'est le mois suivant le 'dernier_paye'
        res.json({ prochainMois: calculMoisSuivant(results[0].dernier_paye) });
    });
});
// Route complète pour initier le paiement PayTech
app.post('/api/paiement/initier', verifyToken, async (req, res) => {
    const { idContrat } = req.body;

    // 1. Récupération du montant du loyer depuis votre BDD
    const sql = "SELECT montant_loyer FROM contrat_de_bail WHERE id = ? AND id_locataire = ?";
    db.query(sql, [idContrat, req.user.id], async (err, results) => {
        if (err || results.length === 0) {
            return res.status(404).json({ error: "Contrat introuvable ou accès refusé" });
        }

        const montant = results[0].montant_loyer;

        try {
            // 2. Appel à l'API PayTech
            const response = await fetch('https://paytech.sn/api/payment/request-payment', {
                method: 'POST',
                headers: {
                    'API_KEY': process.env.PAYTECH_API_KEY,
                    'API_SECRET': process.env.PAYTECH_API_SECRET,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    item_name: "Loyer mensuel",
                    item_price: montant,
                    ref_command: `CMD_${idContrat}_${Date.now()}`,
                    env: "test",
                    command_name: "Paiement de loyer",
                    ipn_url: "https://grew-hydrated-duke.ngrok-free.dev/api/paiement/webhook",
                    success_url: `https://grew-hydrated-duke.ngrok-free.dev/validation-otp?idContrat=${idContrat}`,
                    cancel_url: `https://grew-hydrated-duke.ngrok-free.dev/paiement-annule`,
                })
            });

            // 3. Traitement sécurisé de la réponse
            const textResponse = await response.text();
            
            try {
                const data = JSON.parse(textResponse);
                
                if (data.success === 1) {
                    return res.json({ redirect_url: data.redirect_url });
                } else {
                    console.error("Erreur PayTech (détails):", data);
                    return res.status(500).json({ error: "Erreur PayTech", details: data });
                }
            } catch (jsonErr) {
                // Si ce n'est pas du JSON, on logue la réponse brute (souvent du HTML d'erreur)
                console.error("Réponse brute non-JSON reçue de PayTech:", textResponse);
                return res.status(500).json({ error: "Réponse invalide du serveur de paiement." });
            }

        } catch (error) {
            console.error("Erreur serveur lors de la requête PayTech:", error);
            res.status(500).json({ error: "Erreur serveur interne lors du paiement" });
        }
    });
});

// Route pour gérer le webhook de PayTech
app.post('/api/paiement/webhook', async (req, res) => {
    // 1. Récupération flexible des données
    const data = req.body && Object.keys(req.body).length > 0 ? req.body : req.query;
    console.log("Données reçues dans le webhook :", data);

    // 2. Vérification que c'est bien une vente réussie
    if (data.type_event === 'sale_complete') {
        const { ref_command, item_price, token } = data;
        const idContrat = ref_command.split('_')[1];

        // 3. Vérifier si cette transaction (token) a déjà été traitée
        const sqlCheck = "SELECT id FROM paiement WHERE referenceTransaction = ?";
        db.query(sqlCheck, [token], (err, checkResults) => {
            if (err) { console.error("Erreur BDD Check:", err); return res.status(500).send("Erreur BDD"); }
            if (checkResults.length > 0) return res.status(200).send("Transaction déjà traitée");

            // 4. Récupérer l'email du locataire
            const sqlEmail = `
                SELECT u.email 
                FROM locataire l
                JOIN utilisateur u ON l.id_utilisateur = u.id
                JOIN contrat_de_bail c ON l.id_utilisateur = c.id_locataire
                WHERE c.id = ?`;
                console.log("Requête SQL pour récupérer l'email :", sqlEmail, "avec idContrat =", idContrat);
         db.query(sqlEmail, [idContrat], async (err, results) => {
                if (err || results.length === 0) { console.error("Erreur Email:", err); return res.status(500).send("Email non trouvé"); }

                const emailLocataire = results[0].email;
                const codeOTP = Math.floor(100000 + Math.random() * 900000).toString();
                const expiration = new Date(Date.now() + 15 * 60000);

                // 5. Enregistrer OTP et Paiement
                db.query("INSERT INTO otp_codes (email, code, date_expiration) VALUES (?, ?, ?)", [emailLocataire, codeOTP, expiration], (err) => {
                    if (err) { console.error("Erreur OTP:", err); return res.status(500).send("Erreur OTP"); }

                    const sqlInsertPaiement = `INSERT INTO paiement (montant, date_paiement, modePaiement, statut, referenceTransaction, id_contrat, otp_valide) VALUES (?, NOW(), 'PayTech', 'EN_ATTENTE_OTP', ?, ?, 0)`;
                    db.query(sqlInsertPaiement, [item_price, token, idContrat], async (err) => {
                        if (err) { console.error("Erreur Paiement:", err); return res.status(500).send("Erreur Paiement"); }

                        // 6. Envoi de l'email
                        try {
                            await transporter.sendMail({
                                from: '"Hom.loc" <noreply@homloc.com>',
                                to: emailLocataire,
                                subject: 'Validation de votre paiement de loyer',
                                text: `Votre code de validation est : ${codeOTP}. Il est valide 15 minutes.`
                            });
                            res.status(200).send("Succès");
                        } catch (mailError) {
                            res.status(200).send("Succès (Email non envoyé)");
                        }
                    });
                });
            });
        });
    } else {
        res.status(200).send("Événement ignoré");
    }
});
// Route pour valider le code OTP saisi par l'utilisateur
app.post('/api/paiement/valider-otp', express.json(), async (req, res) => {
    const { email, code, idContrat } = req.body;

    if (!email || !code || !idContrat) return res.status(400).send({ message: "Données incomplètes" });

    // 1. Vérification OTP
    const sqlVerif = "SELECT * FROM otp_codes WHERE email = ? AND code = ? AND date_expiration > NOW() LIMIT 1";
    
    db.query(sqlVerif, [email, code], (err, results) => {
        if (err || results.length === 0) return res.status(400).send({ message: "Code invalide ou expiré" });

        // 2. Validation du paiement
        const sqlUpdate = "UPDATE paiement SET statut = 'VALIDÉ', otp_valide = 1 WHERE id_contrat = ? AND statut = 'EN_ATTENTE_OTP' ORDER BY date_paiement DESC LIMIT 1";
        
        db.query(sqlUpdate, [idContrat], async (err) => {
            if (err) return res.status(500).send({ message: "Erreur validation paiement" });

            // 3. Nettoyage OTP
            db.query("DELETE FROM otp_codes WHERE email = ?", [email]);

            // 4. Récupération infos pour la quittance
const sqlInfos = `
    SELECT loc.nom AS nom_locataire, loc.prenom AS prenom_locataire, p.montant,
           b.nom AS nom_bien, b.id_proprietaire
    FROM paiement p
    JOIN contrat_de_bail c ON p.id_contrat = c.id
    JOIN utilisateur loc ON c.id_locataire = loc.id
    JOIN bien_immobilier b ON c.id_bien = b.id
    WHERE p.id_contrat = ? AND p.statut = 'VALIDÉ'
    ORDER BY p.date_paiement DESC LIMIT 1`;
            
            db.query(sqlInfos, [idContrat], async (err, results) => {
                if (err || results.length === 0) return res.status(200).send({ message: "Paiement validé, mais erreur génération quittance" });

                const data = { idContrat, nom: results[0].nom_locataire, prenom: results[0].prenom_locataire, montant: results[0].montant };
                const fileName = `quittance_${idContrat}_${Date.now()}.pdf`;
                const filePath = `./quittances/${fileName}`;

                // 5. Génération PDF
                const doc = new PDFDocument();
                doc.pipe(fs.createWriteStream(filePath));
                doc.fontSize(20).text('QUITTANCE DE LOYER - HOM.LOC', { align: 'center' });
                doc.moveDown();
                doc.fontSize(12).text(`Date : ${new Date().toLocaleDateString()}`);
                doc.text(`Locataire : ${data.nom} ${data.prenom}`);
                doc.text(`Montant : ${data.montant} FCFA`);
                doc.text(`Référence Contrat : ${idContrat}`);
                doc.end();

                // 6. Envoi par Email
                try {
                    await transporter.sendMail({
                        from: '"Hom.loc" <noreply@homloc.com>',
                        to: email,
                        subject: 'Votre quittance de loyer',
                        text: 'Bonjour, veuillez trouver ci-joint votre quittance de loyer.',
                        attachments: [{ filename: 'quittance.pdf', path: filePath }]
                    });
                    res.status(200).send({ message: "Paiement validé et quittance envoyée par email !" });
                } catch (mailErr) {
                    res.status(200).send({ message: "Paiement validé, mais échec envoi email." });
                }
            });
        });
    });
});
// Route pour renvoyer un nouveau code OTP
app.post('/api/paiement/renvoyer-otp', async (req, res) => {
    const { email } = req.body;

    // Log pour voir si l'email arrive bien depuis le frontend
    console.log("Requête de renvoi OTP reçue pour l'email :", email);

    if (!email) {
        return res.status(400).json({ message: "Email manquant dans la requête." });
    }

    // 1. Générer le code
const nouveauCode = Math.floor(100000 + Math.random() * 900000).toString();

// 2. Calculer l'expiration avec le décalage local (Dakar)
const dateExpiration = new Date(Date.now() + 15 * 60000);

// On formate manuellement pour éviter le problème UTC de toISOString
const pad = (n) => (n < 10 ? '0' + n : n);
const nouvelleExpiration = 
    dateExpiration.getFullYear() + '-' +
    pad(dateExpiration.getMonth() + 1) + '-' +
    pad(dateExpiration.getDate()) + ' ' +
    pad(dateExpiration.getHours()) + ':' +
    pad(dateExpiration.getMinutes()) + ':' +
    pad(dateExpiration.getSeconds());

console.log("Expiration calculée pour MySQL :", nouvelleExpiration);
    // 2. Mettre à jour le code existant dans la base
    const sqlUpdate = "UPDATE otp_codes SET code = ?, date_expiration = ? WHERE email = ?";
    
    db.query(sqlUpdate, [nouveauCode, nouvelleExpiration, email], async (err, result) => {
        if (err) {
            console.error("Erreur SQL lors de la mise à jour OTP :", err);
            return res.status(500).json({ message: "Erreur serveur lors de la mise à jour." });
        }

        // Vérifier si l'email existait vraiment
        if (result.affectedRows === 0) {
            console.warn("Aucun enregistrement OTP trouvé pour l'email :", email);
            return res.status(404).json({ message: "Aucun code OTP trouvé pour cet email." });
        }

        // 3. Renvoyer l'email
        try {
            console.log("Tentative d'envoi mail pour :", email);
            await transporter.sendMail({
                from: '"Hom.loc" <noreply@homloc.com>',
                to: email,
                subject: 'Nouveau code de validation',
                text: `Votre nouveau code est : ${nouveauCode}. Il est valide 15 minutes.`
            });
            console.log("Email envoyé avec succès.");
            res.status(200).json({ message: "Nouveau code envoyé avec succès !" });
        } catch (mailError) {
            console.error("Erreur lors de l'envoi de l'email :", mailError);
            res.status(500).json({ message: "Erreur lors de l'envoi de l'email." });
        }
    });
});


// Rapport locataires actifs pour le propriétaire
app.get('/api/proprietaire/rapports/locataires', verifyToken, (req, res) => {
    const id_proprietaire = req.user.id;
    
    const sqlTotal = `SELECT COUNT(DISTINCT c.id_locataire) AS total 
                      FROM contrat_de_bail c
                      JOIN bien_immobilier b ON c.id_bien = b.id
                      WHERE b.id_proprietaire = ?`;
    
    const sqlActifs = `SELECT COUNT(DISTINCT c.id_locataire) AS actifs 
                       FROM contrat_de_bail c
                       JOIN bien_immobilier b ON c.id_bien = b.id
                       WHERE b.id_proprietaire = ? AND c.statut = 'VALIDE'`;

    db.query(sqlTotal, [id_proprietaire], (err, r1) => {
        if (err) return res.status(500).json({ error: "Erreur serveur" });
        db.query(sqlActifs, [id_proprietaire], (err2, r2) => {
            if (err2) return res.status(500).json({ error: "Erreur serveur" });
            const total = r1[0].total;
            const actifs = r2[0].actifs;
            res.json({ total, actifs, inactifs: total - actifs });
        });
    });
});

// Rapport paiements pour le propriétaire
app.get('/api/proprietaire/rapports/paiements', verifyToken, (req, res) => {
    const id_proprietaire = req.user.id;

    const sqlContrats = `
        SELECT c.id, c.date_debut,
               (SELECT COUNT(*) FROM paiement p WHERE p.id_contrat = c.id AND p.statut = 'VALIDÉ') AS mois_payes
        FROM contrat_de_bail c
        JOIN bien_immobilier b ON c.id_bien = b.id
        WHERE b.id_proprietaire = ? AND c.statut = 'VALIDE'`;

    db.query(sqlContrats, [id_proprietaire], (err, contrats) => {
        if (err) return res.status(500).json({ error: "Erreur serveur" });

        const JOUR_MS = 24 * 60 * 60 * 1000;
        let aJour = 0, enRetard = 0;

        contrats.forEach(c => {
            const debut = new Date(c.date_debut).getTime();
            const periodesEcoulees = Math.floor((Date.now() - debut) / (30 * JOUR_MS)) + 1;
            if (c.mois_payes >= periodesEcoulees) aJour++;
            else enRetard++;
        });

        res.json({ total: contrats.length, aJour, enRetard });
    });
});
app.get('/api/proprietaire/rapports/biens', verifyToken, (req, res) => {
    const id_proprietaire = req.user.id;

    const sqlTotal = `
        SELECT COUNT(*) AS total 
        FROM bien_immobilier 
        WHERE id_proprietaire = ?`;

    const sqlOccupes = `
        SELECT COUNT(DISTINCT c.id_bien) AS occupes
        FROM contrat_de_bail c
        JOIN bien_immobilier b ON c.id_bien = b.id
        WHERE b.id_proprietaire = ? AND c.statut = 'VALIDE'`;

    db.query(sqlTotal, [id_proprietaire], (err, r1) => {
        if (err) {
            console.error("Erreur sqlTotal:", err);
            return res.status(500).json({ error: "Erreur serveur" });
        }

        db.query(sqlOccupes, [id_proprietaire], (err2, r2) => {
            if (err2) {
                console.error("Erreur sqlOccupes:", err2);
                return res.status(500).json({ error: "Erreur serveur" });
            }

            const total = Number(r1[0].total) || 0;
            const occupes = Math.min(Number(r2[0].occupes) || 0, total);
            const disponibles = total - occupes;

            console.log("Rapport biens:", { total, occupes, disponibles });

            res.json({ total, occupes, disponibles });
        });
    });
});

// Route pour récupérer l'email associé à un contrat
app.get('/api/paiement/get-email/:idContrat', (req, res) => {
    const { idContrat } = req.params;
    const sql = `
        SELECT u.email
        FROM utilisateur u
        JOIN contrat_de_bail c ON u.id = c.id_locataire
        WHERE c.id = ?
        LIMIT 1
    `;
 
    db.query(sql, [idContrat], (err, results) => {
        if (err) return res.status(500).send("Erreur serveur");
        if (results.length === 0) return res.status(404).send("Contrat non trouvé");
 
        res.json({ email: results[0].email });
    });
});
// Route pour récupérer le statut du paiement pour un contrat donné
app.get('/api/paiement/statut/:idContrat', verifyToken, (req, res) => {
    const { idContrat } = req.params;
    const id_locataire = req.user.id;
 
    const sqlContrat = "SELECT date_debut, montant_loyer FROM contrat_de_bail WHERE id = ? AND id_locataire = ?";
    db.query(sqlContrat, [idContrat, id_locataire], (err, rowsContrat) => {
        if (err) return res.status(500).json({ error: "Erreur serveur" });
        if (rowsContrat.length === 0) return res.status(404).json({ message: "Contrat non trouvé ou accès refusé" });
 
        const { date_debut, montant_loyer } = rowsContrat[0];
 
        const sqlPaiements = "SELECT COUNT(*) AS mois_payes FROM paiement WHERE id_contrat = ? AND statut = 'VALIDÉ'";
        db.query(sqlPaiements, [idContrat], (errP, rowsP) => {
            if (errP) return res.status(500).json({ error: "Erreur serveur" });
 
            const moisPayes = rowsP[0].mois_payes || 0;
            const JOUR_MS = 24 * 60 * 60 * 1000;
            const debutContrat = new Date(date_debut);
 
            // Période actuellement due : la première période de 30 jours non payée
            const debutPeriode = new Date(debutContrat.getTime() + moisPayes * 30 * JOUR_MS);
            const finPeriode = new Date(debutPeriode.getTime() + 30 * JOUR_MS);
            const aujourdHui = new Date();
            const peutPayer = aujourdHui >= debutPeriode;
 
            res.json({
                moisPayes,
                numeroPeriode: moisPayes + 1,
                periodeDebut: debutPeriode.toISOString().split('T')[0],
                periodeFin: finPeriode.toISOString().split('T')[0],
                peutPayer,
                montant: montant_loyer,
            });
        });
    });
});
// Route pour récupérer les quittances d'un locataire
app.get('/api/paiement/mes-quittances', verifyToken, (req, res) => {
    const id_locataire = req.user.id;
 
    const sql = `
        SELECT
            p.id AS id_paiement,
            p.montant,
            p.date_paiement,
            p.modePaiement,
            p.referenceTransaction,
            p.id_contrat,
            c.date_debut,
            loc.nom AS nom_locataire,
            loc.prenom AS prenom_locataire,
            prop.nom AS nom_proprietaire,
            prop.prenom AS prenom_proprietaire
        FROM paiement p
        JOIN contrat_de_bail c ON p.id_contrat = c.id
        JOIN utilisateur loc ON c.id_locataire = loc.id
        JOIN bien_immobilier b ON c.id_bien = b.id
        JOIN utilisateur prop ON b.id_proprietaire = prop.id
        WHERE c.id_locataire = ? AND p.statut = 'VALIDÉ'
        ORDER BY p.date_paiement ASC`;
 
    db.query(sql, [id_locataire], (err, results) => {
        if (err) {
            console.error("Erreur récupération quittances:", err);
            return res.status(500).json({ error: "Erreur serveur" });
        }
        res.json(results);
    });
});

app.get('/api/paiement/mes-paiements-recus', verifyToken, (req, res) => {
    const id_proprietaire = req.user.id;
 
    const sql = `
        SELECT
            p.id AS id_paiement,
            p.montant,
            p.date_paiement,
            p.modePaiement,
            p.referenceTransaction,
            p.id_contrat,
            c.id_bien,
            b.nom AS nom_bien,
            b.adresse AS adresse_bien,
            loc.id AS id_locataire,
            loc.nom AS nom_locataire,
            loc.prenom AS prenom_locataire,
            loc.email AS email_locataire
        FROM paiement p
        JOIN contrat_de_bail c ON p.id_contrat = c.id
        JOIN bien_immobilier b ON c.id_bien = b.id
        JOIN utilisateur loc ON c.id_locataire = loc.id
        WHERE b.id_proprietaire = ? AND p.statut = 'VALIDÉ'
        ORDER BY p.date_paiement DESC`;
 
    db.query(sql, [id_proprietaire], (err, results) => {
        if (err) {
            console.error("Erreur récupération paiements reçus:", err);
            return res.status(500).json({ error: "Erreur serveur" });
        }
        res.json(results);
    });
});
 
// 12) Créer une réclamation (locataire) — liée à un bien, notifie le
//     propriétaire de ce bien.
app.post('/api/reclamations', verifyToken, (req, res) => {
    const { bien_id, titre, message } = req.body;
    const locataire_id = req.user.id;
 
    if (!bien_id || !titre || !message) {
        return res.status(400).json({ message: "Champs manquants (bien_id, titre, message requis)" });
    }
 
    const sqlBien = "SELECT id_proprietaire, nom FROM bien_immobilier WHERE id = ?";
    db.query(sqlBien, [bien_id], (err, rows) => {
        if (err) return res.status(500).json({ error: "Erreur serveur" });
        if (rows.length === 0) return res.status(404).json({ message: "Bien introuvable" });
 
        const { id_proprietaire, nom: nom_bien } = rows[0];
 
        const sqlInsert = `INSERT INTO reclamation (bien_id, locataire_id, titre, message, statut, date_creation)
                            VALUES (?, ?, ?, ?, 'OUVERTE', NOW())`;
        db.query(sqlInsert, [bien_id, locataire_id, titre, message], (errIns, result) => {
            if (errIns) return res.status(500).json({ error: "Erreur lors de la création de la réclamation" });
 
            const titreNotif = `Nouvelle réclamation — ${nom_bien}`;
            const extrait = message.length > 120 ? message.slice(0, 120) + '…' : message;
            const messageNotif = `${titre} : ${extrait}`;
 
            const sqlNotif = `INSERT INTO notification (id_utilisateur, titre, message, dateEnvoi, statut, type)
                              VALUES (?, ?, ?, NOW(), 'NON_LU', 'RECLAMATION')`;
            db.query(sqlNotif, [id_proprietaire, titreNotif, messageNotif], (errNotif) => {
                if (errNotif) console.error("Erreur notification réclamation:", errNotif);
                res.status(201).json({ success: true, id: result.insertId });
            });
        });
    });
});
 
// 13) Réclamations du locataire connecté (ses propres réclamations + réponses reçues)
app.get('/api/reclamations/mes-reclamations', verifyToken, (req, res) => {
    const locataire_id = req.user.id;
    const sql = `
        SELECT r.*, b.nom AS nom_bien, b.adresse AS adresse_bien
        FROM reclamation r
        JOIN bien_immobilier b ON r.bien_id = b.id
        WHERE r.locataire_id = ?
        ORDER BY r.date_creation DESC`;
 
    db.query(sql, [locataire_id], (err, results) => {
        if (err) return res.status(500).json({ error: "Erreur serveur" });
        res.json(results);
    });
});
 
// 14) Réclamations reçues par le propriétaire, tous biens confondus
app.get('/api/reclamations/recues', verifyToken, (req, res) => {
    const id_proprietaire = req.user.id;
    const sql = `
        SELECT r.*, b.nom AS nom_bien, b.adresse AS adresse_bien,
               loc.nom AS nom_locataire, loc.prenom AS prenom_locataire, loc.email AS email_locataire
        FROM reclamation r
        JOIN bien_immobilier b ON r.bien_id = b.id
        JOIN utilisateur loc ON r.locataire_id = loc.id
        WHERE b.id_proprietaire = ?
        ORDER BY r.date_creation DESC`;
 
    db.query(sql, [id_proprietaire], (err, results) => {
        if (err) return res.status(500).json({ error: "Erreur serveur" });
        res.json(results);
    });
});
 
// 15) Répondre à une réclamation (propriétaire uniquement, vérifie l'appartenance
//     du bien concerné), notifie le locataire de la réponse.
app.post('/api/reclamations/:id/repondre', verifyToken, (req, res) => {
    const { id } = req.params;
    const { reponse, nouveauStatut } = req.body;
    const id_proprietaire = req.user.id;
 
    if (!reponse) return res.status(400).json({ message: "La réponse ne peut pas être vide" });
 
    const sqlCheck = `
        SELECT r.locataire_id, r.titre, b.nom AS nom_bien, b.id_proprietaire
        FROM reclamation r
        JOIN bien_immobilier b ON r.bien_id = b.id
        WHERE r.id = ?`;
 
    db.query(sqlCheck, [id], (err, rows) => {
        if (err) return res.status(500).json({ error: "Erreur serveur" });
        if (rows.length === 0 || rows[0].id_proprietaire !== id_proprietaire) {
            return res.status(404).json({ message: "Réclamation non trouvée ou accès refusé" });
        }
 
        const { locataire_id, titre, nom_bien } = rows[0];
        const statutFinal = nouveauStatut || 'RESOLUE';
 
        const sqlUpdate = `UPDATE reclamation SET reponse_proprietaire = ?, statut = ?, date_reponse = NOW() WHERE id = ?`;
        db.query(sqlUpdate, [reponse, statutFinal, id], (errUpd) => {
            if (errUpd) return res.status(500).json({ error: "Erreur lors de la réponse" });
 
            const titreNotif = `Réponse à votre réclamation — ${nom_bien}`;
            const extrait = reponse.length > 120 ? reponse.slice(0, 120) + '…' : reponse;
            const messageNotif = `Votre propriétaire a répondu à "${titre}" : ${extrait}`;
 
            const sqlNotif = `INSERT INTO notification (id_utilisateur, titre, message, dateEnvoi, statut, type)
                              VALUES (?, ?, ?, NOW(), 'NON_LU', 'RECLAMATION')`;
            db.query(sqlNotif, [locataire_id, titreNotif, messageNotif], (errNotif) => {
                if (errNotif) console.error("Erreur notification réponse réclamation:", errNotif);
                res.json({ success: true });
            });
        });
    });
});

// Marquer toutes les notifications d'un utilisateur comme lues
app.put('/api/notifications/:id_utilisateur/marquer-lues', (req, res) => {
    const { id_utilisateur } = req.params;
    const sql = "UPDATE notification SET statut = 'LU' WHERE id_utilisateur = ? AND statut = 'NON_LU'";
 
    db.query(sql, [id_utilisateur], (err, result) => {
        if (err) return res.status(500).json({ error: "Erreur serveur" });
        res.json({ success: true, misesAJour: result.affectedRows });
    });
});
// Route pour mettre à jour le profil utilisateur
app.post('/api/user/update-profile', verifyToken, (req, res) => {
    const { nom, prenom, email, telephone, adresse } = req.body;
    const userId = req.user.id;
 
    if (!nom || !prenom || !email) {
        return res.status(400).json({ message: "Nom, prénom et email sont requis" });
    }
 
    const sql = "UPDATE utilisateur SET nom = ?, prenom = ?, email = ?, telephone = ?, adresse = ? WHERE id = ?";
    db.query(sql, [nom, prenom, email, telephone, adresse, userId], (err, result) => {
        if (err) {
            console.error("Erreur mise à jour profil:", err);
            if (err.code === 'ER_DUP_ENTRY') {
                return res.status(409).json({ message: "Cet email est déjà utilisé par un autre compte." });
            }
            return res.status(500).json({ message: "Erreur lors de la mise à jour" });
        }
        res.json({ message: "Profil mis à jour avec succès" });
    });
});
// Route pour changer le mot de passe utilisateur
app.post('/api/user/changer-mot-de-passe', verifyToken, async (req, res) => {
    const { ancienMotDePasse, nouveauMotDePasse } = req.body;
    const userId = req.user.id;
 
    if (!ancienMotDePasse || !nouveauMotDePasse) {
        return res.status(400).json({ message: "Ancien et nouveau mot de passe requis" });
    }
    if (nouveauMotDePasse.length < 6) {
        return res.status(400).json({ message: "Le nouveau mot de passe doit faire au moins 6 caractères" });
    }
 
    db.query("SELECT mot_de_passe FROM utilisateur WHERE id = ?", [userId], async (err, rows) => {
        if (err) return res.status(500).json({ message: "Erreur serveur" });
        if (rows.length === 0) return res.status(404).json({ message: "Utilisateur non trouvé" });
 
        const correspond = await bcrypt.compare(ancienMotDePasse, rows[0].mot_de_passe);
        if (!correspond) {
            return res.status(401).json({ message: "L'ancien mot de passe est incorrect" });
        }
 
        const nouveauHash = await bcrypt.hash(nouveauMotDePasse, 10);
        db.query("UPDATE utilisateur SET mot_de_passe = ? WHERE id = ?", [nouveauHash, userId], (errUpd) => {
            if (errUpd) return res.status(500).json({ message: "Erreur lors de la mise à jour du mot de passe" });
            res.json({ message: "Mot de passe mis à jour avec succès" });
        });
    });
});
function verifierGestionnaire(req, res, next) {
    if (req.user.role !== 'GESTIONNAIRE') {
        return res.status(403).json({ message: "Accès réservé aux gestionnaires" });
    }
    next();
}

// Route pour récupérer tous les contrats (gestionnaire uniquement)
app.get('/api/gestionnaire/contrats', verifyToken, verifierGestionnaire, (req, res) => {
    const sql = `
        SELECT
            c.id AS id_contrat, c.date_debut, c.date_fin, c.montant_loyer, c.statut,
            b.nom AS nom_bien, b.adresse AS adresse_bien,
            prop.nom AS nom_proprietaire, prop.prenom AS prenom_proprietaire,
            loc.nom AS nom_locataire, loc.prenom AS prenom_locataire, loc.email AS email_locataire
        FROM contrat_de_bail c
        JOIN bien_immobilier b ON c.id_bien = b.id
        JOIN utilisateur prop ON b.id_proprietaire = prop.id
        JOIN utilisateur loc ON c.id_locataire = loc.id
        ORDER BY c.date_debut DESC`;
 
    db.query(sql, (err, results) => {
        if (err) {
            console.error("Erreur récupération contrats (gestionnaire):", err);
            return res.status(500).json({ error: "Erreur serveur" });
        }
        res.json(results);
    });
});

// Route pour récupérer tous les paiements validés (gestionnaire uniquement)
app.get('/api/gestionnaire/paiements', verifyToken, verifierGestionnaire, (req, res) => {
    const sql = `
        SELECT
            p.id AS id_paiement, p.montant, p.date_paiement, p.modePaiement, p.referenceTransaction, p.id_contrat,
            b.nom AS nom_bien,
            prop.nom AS nom_proprietaire, prop.prenom AS prenom_proprietaire,
            loc.nom AS nom_locataire, loc.prenom AS prenom_locataire
        FROM paiement p
        JOIN contrat_de_bail c ON p.id_contrat = c.id
        JOIN bien_immobilier b ON c.id_bien = b.id
        JOIN utilisateur prop ON b.id_proprietaire = prop.id
        JOIN utilisateur loc ON c.id_locataire = loc.id
        WHERE p.statut = 'VALIDÉ'
        ORDER BY p.date_paiement DESC`;
 
    db.query(sql, (err, results) => {
        if (err) {
            console.error("Erreur récupération paiements (gestionnaire):", err);
            return res.status(500).json({ error: "Erreur serveur" });
        }
        res.json(results);
    });
});

// Route pour récupérer toutes les réclamations (gestionnaire uniquement)
app.get('/api/gestionnaire/reclamations', verifyToken, verifierGestionnaire, (req, res) => {
    const sql = `
        SELECT
            r.*, b.nom AS nom_bien, b.adresse AS adresse_bien,
            loc.nom AS nom_locataire, loc.prenom AS prenom_locataire,
            prop.nom AS nom_proprietaire, prop.prenom AS prenom_proprietaire
        FROM reclamation r
        JOIN bien_immobilier b ON r.bien_id = b.id
        JOIN utilisateur loc ON r.locataire_id = loc.id
        JOIN utilisateur prop ON b.id_proprietaire = prop.id
        ORDER BY r.date_creation DESC`;
 
    db.query(sql, (err, results) => {
        if (err) {
            console.error("Erreur récupération réclamations (gestionnaire):", err);
            return res.status(500).json({ error: "Erreur serveur" });
        }
        res.json(results);
    });
});

// Route pour récupérer tous les KYC (gestionnaire uniquement)
app.get('/api/gestionnaire/kyc', verifyToken, verifierGestionnaire, (req, res) => {
    const sql = `
        SELECT id, nom, prenom, email, telephone, role, statutkyc, selfie_path, piece_id_path
        FROM utilisateur
        WHERE role IN ('LOCATAIRE', 'PROPRIETAIRE')
        ORDER BY FIELD(statutkyc, 'EN_ATTENTE', 'VALIDE', 'REFUSE', 'NON_ENVOYE'), nom`;
 
    db.query(sql, (err, results) => {
        if (err) {
            console.error("Erreur récupération dossiers KYC (gestionnaire):", err);
            return res.status(500).json({ error: "Erreur serveur" });
        }
        res.json(results);
    });
});

app.get('/api/gestionnaire/quittances', verifyToken, verifierGestionnaire, (req, res) => {
    const sql = `
        SELECT
            p.id AS id_paiement, p.montant, p.date_paiement, p.modePaiement, p.referenceTransaction, p.id_contrat,
            c.date_debut,
            b.nom AS nom_bien,
            prop.nom AS nom_proprietaire, prop.prenom AS prenom_proprietaire,
            loc.nom AS nom_locataire, loc.prenom AS prenom_locataire, loc.email AS email_locataire
        FROM paiement p
        JOIN contrat_de_bail c ON p.id_contrat = c.id
        JOIN bien_immobilier b ON c.id_bien = b.id
        JOIN utilisateur prop ON b.id_proprietaire = prop.id
        JOIN utilisateur loc ON c.id_locataire = loc.id
        WHERE p.statut = 'VALIDÉ'
        ORDER BY p.id_contrat ASC, p.date_paiement ASC`;
 
    db.query(sql, (err, results) => {
        if (err) {
            console.error("Erreur récupération quittances (gestionnaire):", err);
            return res.status(500).json({ error: "Erreur serveur" });
        }
        res.json(results);
    });
});
 
// 22b) Rapport : % de locataires "actifs" (ayant au moins un contrat VALIDE)
app.get('/api/gestionnaire/rapports/utilisateurs-actifs', verifyToken, verifierGestionnaire, (req, res) => {
    const sqlTotal = "SELECT COUNT(*) AS total FROM utilisateur WHERE role = 'LOCATAIRE'";
    const sqlActifs = "SELECT COUNT(DISTINCT id_locataire) AS actifs FROM contrat_de_bail WHERE statut = 'VALIDE'";
 
    db.query(sqlTotal, (err, r1) => {
        if (err) return res.status(500).json({ error: "Erreur serveur" });
        db.query(sqlActifs, (err2, r2) => {
            if (err2) return res.status(500).json({ error: "Erreur serveur" });
            const total = r1[0].total;
            const actifs = Math.min(r2[0].actifs, total);
            res.json({ total, actifs, inactifs: total - actifs });
        });
    });
});
 
// 22c) Rapport : % de locataires à jour de paiement vs en retard, sur la base
//      des mêmes cycles de 30 jours que /api/paiement/statut (date_debut +
//      30j × mois déjà payés).
app.get('/api/gestionnaire/rapports/paiements', verifyToken, verifierGestionnaire, (req, res) => {
    const sqlContrats = `
        SELECT c.id, c.date_debut,
               (SELECT COUNT(*) FROM paiement p WHERE p.id_contrat = c.id AND p.statut = 'VALIDÉ') AS mois_payes
        FROM contrat_de_bail c
        WHERE c.statut = 'VALIDE'`;
 
    db.query(sqlContrats, (err, contrats) => {
        if (err) return res.status(500).json({ error: "Erreur serveur" });
 
        const JOUR_MS = 24 * 60 * 60 * 1000;
        let aJour = 0, enRetard = 0;
 
        contrats.forEach(c => {
            const debut = new Date(c.date_debut).getTime();
            const periodesEcoulees = Math.floor((Date.now() - debut) / (30 * JOUR_MS)) + 1;
            if (c.mois_payes >= periodesEcoulees) aJour++;
            else enRetard++;
        });
 
        res.json({ total: contrats.length, aJour, enRetard });
    });
});

// Route pour synchroniser le statut des biens avec leurs contrats
app.get('/api/sync-statut-biens', verifyToken, (req, res) => {
    
    // 1. Marquer comme LOUE tous les biens ayant un contrat VALIDE
    const sqlLouer = `
        UPDATE bien_immobilier 
        SET statut = 'LOUE' 
        WHERE id IN (
            SELECT DISTINCT id_bien 
            FROM contrat_de_bail 
            WHERE statut = 'VALIDE'
        )`;

    db.query(sqlLouer, (err, resultLouer) => {
        if (err) return res.status(500).json({ error: "Erreur mise à jour biens loués" });

        // 2. Remettre en DISPONIBLE les biens sans contrat VALIDE
        const sqlLiberer = `
            UPDATE bien_immobilier 
            SET statut = 'DISPONIBLE' 
            WHERE id NOT IN (
                SELECT DISTINCT id_bien 
                FROM contrat_de_bail 
                WHERE statut = 'VALIDE'
            )
            AND statut = 'LOUE'`;

        db.query(sqlLiberer, (err2, resultLiberer) => {
            if (err2) return res.status(500).json({ error: "Erreur mise à jour biens libérés" });

            res.json({
                success: true,
                biensMarquesLoues: resultLouer.affectedRows,
                biensMarquesDisponibles: resultLiberer.affectedRows,
                message: `${resultLouer.affectedRows} bien(s) marqué(s) loué(s), ${resultLiberer.affectedRows} bien(s) remis en disponible.`
            });
        });
    });
});
// Redirection vers la page de validation OTP après le paiement
app.get('/validation-otp', (req, res) => {
    const { idContrat } = req.query;
    res.redirect(`http://localhost:3000/validation-otp?idContrat=${idContrat}`);
});

// Redirection vers le dashboard après un paiement annulé
app.get('/paiement-annule', (req, res) => {
    res.redirect('http://localhost:3000/dashboard');
});
