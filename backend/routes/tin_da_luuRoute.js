const express = require('express');
const router = express.Router();
const tinDaLuuController = require('../controllers/tin_da_luuController');

// === USER ROUTES (Không còn middleware authenticate) ===
router.get('/tin-da-luu', tinDaLuuController.getMySaved);
router.post('/tin-da-luu', tinDaLuuController.save);
router.delete('/tin-da-luu/:tinDangId', tinDaLuuController.unsave);
router.get('/tin-da-luu/check/:tinDangId', tinDaLuuController.checkSaved);

module.exports = router;