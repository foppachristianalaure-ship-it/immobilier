const mysql = require('mysql2/promise');

const db = mysql.createPool({
    host: 'localhost',
    user: 'root',
    password: '', // Mets ton pass si tu en as un
    database: 'gestion_immobiliere'
});

module.exports = db;