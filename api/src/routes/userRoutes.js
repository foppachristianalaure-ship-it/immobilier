const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const auth = require('../middlewares/authMiddleware'); // Import du middleware

// Routes publiques
router.post('/register', userController.register);
router.post('/login', userController.login);

// Routes protégées (Seuls ceux qui ont un token valide peuvent y accéder)
router.get('/', auth, userController.getAllUsers);

module.exports = router;