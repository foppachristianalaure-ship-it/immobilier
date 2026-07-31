-- ==========================================================
-- SCRIPT DE CRÉATION DE LA BASE DE DONNÉES LOCALE
-- Projet : Gestion Immobilière (L3 Génie Logiciel)
-- Cible : MySQL / MariaDB (XAMPP, Laragon, etc.)
-- ==========================================================

-- 1. CRÉATION DES TABLES UTILISATEURS (Héritage)
-- ----------------------------------------------------------

CREATE TABLE utilisateur (
    id INT PRIMARY KEY AUTO_INCREMENT,
    nom VARCHAR(100) NOT NULL,
    prenom VARCHAR(100) NOT NULL,
    email VARCHAR(150) UNIQUE NOT NULL,
    telephone INT,
    adresse VARCHAR(255),
    mot_de_passe VARCHAR(255) NOT NULL,
    role ENUM('LOCATAIRE', 'PROPRIETAIRE', 'GESTIONNAIRE') NOT NULL,
    statutkyc VARCHAR(50) DEFAULT 'EN_ATTENTE'
);

CREATE TABLE locataire (
    id_utilisateur INT PRIMARY KEY,
    date_entree DATETIME,
    caution DOUBLE DEFAULT 0,
    statut_paiement VARCHAR(50),
    FOREIGN KEY (id_utilisateur) REFERENCES utilisateur(id) ON DELETE CASCADE
);

CREATE TABLE proprietaire (
    id_utilisateur INT PRIMARY KEY,
    type_proprietaire ENUM('particulier', 'entreprise'),
    revenu_totaux DOUBLE DEFAULT 0,
    nombre_de_biens INT DEFAULT 0,
    FOREIGN KEY (id_utilisateur) REFERENCES utilisateur(id) ON DELETE CASCADE
);

CREATE TABLE gestionnaire (
    id_utilisateur INT PRIMARY KEY,
    commission DOUBLE,
    nombre_de_bien_gere INT DEFAULT 0,
    FOREIGN KEY (id_utilisateur) REFERENCES utilisateur(id) ON DELETE CASCADE
);

-- 2. BIENS ET CONTRATS
-- ----------------------------------------------------------

CREATE TABLE bien_immobilier (
    id INT PRIMARY KEY AUTO_INCREMENT,
    adresse VARCHAR(255) NOT NULL,
    type VARCHAR(100),
    statut VARCHAR(50),
    id_proprietaire INT,
    id_gestionnaire INT,
    FOREIGN KEY (id_proprietaire) REFERENCES proprietaire(id_utilisateur),
    FOREIGN KEY (id_gestionnaire) REFERENCES gestionnaire(id_utilisateur)
);

CREATE TABLE contrat_de_bail (
    id INT PRIMARY KEY AUTO_INCREMENT,
    date_debut DATETIME NOT NULL,
    date_fin DATETIME,
    montant_loyer DOUBLE NOT NULL,
    statut VARCHAR(50),
    id_locataire INT,
    id_bien INT,
    FOREIGN KEY (id_locataire) REFERENCES locataire(id_utilisateur),
    FOREIGN KEY (id_bien) REFERENCES bien_immobilier(id)
);

-- 3. FINANCES (PAIEMENTS ET QUITTANCES)
-- ----------------------------------------------------------

CREATE TABLE paiement (
    id INT PRIMARY KEY AUTO_INCREMENT,
    montant DOUBLE NOT NULL,
    date_paiement DATETIME DEFAULT CURRENT_TIMESTAMP,
    modePaiement VARCHAR(100),
    statut VARCHAR(50),
    referenceTransaction VARCHAR(255),
    id_contrat INT,
    FOREIGN KEY (id_contrat) REFERENCES contrat_de_bail(id)
);

CREATE TABLE quittance (
    idQuittance INT PRIMARY KEY AUTO_INCREMENT,
    numeroQuittance VARCHAR(100) UNIQUE,
    dateEmission DATETIME DEFAULT CURRENT_TIMESTAMP,
    montant DOUBLE,
    fichierPDF VARCHAR(255),
    statut VARCHAR(50),
    id_paiement INT UNIQUE,
    FOREIGN KEY (id_paiement) REFERENCES paiement(id)
);

-- 4. MAINTENANCE, DOCUMENTS ET NOTIFICATIONS
-- ----------------------------------------------------------

CREATE TABLE incident (
    idIncident INT PRIMARY KEY AUTO_INCREMENT,
    titre VARCHAR(255),
    description TEXT,
    dateDeclaration DATETIME DEFAULT CURRENT_TIMESTAMP,
    statut VARCHAR(50),
    priorite VARCHAR(50),
    media VARCHAR(255),
    id_locataire INT,
    id_bien INT,
    FOREIGN KEY (id_locataire) REFERENCES locataire(id_utilisateur),
    FOREIGN KEY (id_bien) REFERENCES bien_immobilier(id)
);

CREATE TABLE ticket_maintenance (
    idTicket INT PRIMARY KEY AUTO_INCREMENT,
    dateCreation DATETIME DEFAULT CURRENT_TIMESTAMP,
    statut VARCHAR(50),
    descriptionIntervention TEXT,
    artisan VARCHAR(100),
    dateDebutIntervention DATETIME,
    dateFinIntervention DATETIME,
    coutIntervention DOUBLE,
    id_incident INT UNIQUE,
    FOREIGN KEY (id_incident) REFERENCES incident(idIncident)
);

CREATE TABLE document (
    idDocument INT PRIMARY KEY AUTO_INCREMENT,
    typeDocument VARCHAR(100),
    nomFichier VARCHAR(255),
    urlFichier VARCHAR(255),
    dateUpload DATETIME DEFAULT CURRENT_TIMESTAMP,
    statut VARCHAR(50),
    id_utilisateur INT,
    FOREIGN KEY (id_utilisateur) REFERENCES utilisateur(id)
);

CREATE TABLE notification (
    idNotification INT PRIMARY KEY AUTO_INCREMENT,
    titre VARCHAR(255),
    message TEXT,
    dateEnvoi DATETIME DEFAULT CURRENT_TIMESTAMP,
    statut VARCHAR(50),
    type VARCHAR(50),
    id_utilisateur INT,
    FOREIGN KEY (id_utilisateur) REFERENCES utilisateur(id)
);

CREATE TABLE message (
    idMessage INT PRIMARY KEY AUTO_INCREMENT,
    contenu TEXT,
    dateEnvoi DATETIME DEFAULT CURRENT_TIMESTAMP,
    statut VARCHAR(50),
    pieceJointe VARCHAR(255),
    id_expediteur INT,
    id_destinataire INT,
    FOREIGN KEY (id_expediteur) REFERENCES utilisateur(id),
    FOREIGN KEY (id_destinataire) REFERENCES utilisateur(id)
);