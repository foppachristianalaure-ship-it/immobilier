const express = require('express');
const router = express.Router();
const contratController = require('../controllers/contratController');

router.post('/ajouter', contratController.creerContrat);

module.exports = router;