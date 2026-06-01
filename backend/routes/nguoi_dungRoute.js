const express = require('express');
const router = express.Router();

const { uploadAvatar } = require('../configs/cloudinary');
const nguoiDungController = require('../controllers/nguoi_dungController');

// === PUBLIC ROUTES ===
router.post('/login', nguoiDungController.login);           // POST /api/nguoi_dung/login
router.post('/register', nguoiDungController.create);       // POST /api/nguoi_dung/register
router.post('/register/chu-nha', nguoiDungController.registerLandlord);

// === PROTECTED ROUTES ===
router.get('/users', nguoiDungController.getAll);
router.get('/users/:id', nguoiDungController.getById);
router.put('/users/:id', nguoiDungController.update);
router.delete('/users/:id', nguoiDungController.delete);

// === ADMIN ROUTES ===
router.patch('/admin/users/:id/verify', nguoiDungController.verifyLandlord);
router.patch('/admin/users/:id/status', nguoiDungController.toggleStatus);

// Upload ảnh sử dụng middleware uploadCloud.single('avatar')
router.put('/update-avatar/:id', uploadAvatar.single('avatar'), nguoiDungController.updateAvatar);

module.exports = router;