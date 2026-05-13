const express = require('express');
const router = express.Router();
const quanHuyenController = require('../controllers/quan_huyenController');

// const { authenticate, isAdmin } = require('../middlewares/authMiddleware');

// Public
router.get('/quan-huyen', quanHuyenController.getByTinhId);
router.get('/quan-huyen/:id', quanHuyenController.getById);

// Protected / Admin
router.post('/quan-huyen', /* authenticate, isAdmin, */ quanHuyenController.create);
router.put('/quan-huyen/:id', /* authenticate, isAdmin, */ quanHuyenController.update);
router.delete('/quan-huyen/:id', /* authenticate, isAdmin, */ quanHuyenController.delete);
router.get('/admin/quan-huyen/all', /* authenticate, isAdmin, */ quanHuyenController.getAll);

module.exports = router;