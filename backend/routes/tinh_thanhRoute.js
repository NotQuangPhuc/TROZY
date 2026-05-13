const express = require('express');
const router = express.Router();

// Import controller
const tinhThanhController = require('../controllers/tinh_thanhController');

// Import middleware auth (bỏ comment khi cần)
// const { authenticate, isAdmin } = require('../middlewares/authMiddleware');

// === PUBLIC ROUTES ===
// Lấy danh sách tỉnh/thành (chỉ active)
router.get('/tinh-thanh', tinhThanhController.getAll);

// Lấy theo ID
router.get('/tinh-thanh/:id', tinhThanhController.getById);

// === PROTECTED ROUTES (Cần đăng nhập) ===
// router.use(authenticate); // Bỏ comment để bật xác thực

// Tạo mới
router.post('/tinh-thanh', /* authenticate, isAdmin, */ tinhThanhController.create);

// Cập nhật
router.put('/tinh-thanh/:id', /* authenticate, isAdmin, */ tinhThanhController.update);

// Xóa (soft delete)
router.delete('/tinh-thanh/:id', /* authenticate, isAdmin, */ tinhThanhController.delete);

// === ADMIN ONLY ROUTES ===
// Lấy danh sách bao gồm cả ẩn
router.get('/admin/tinh-thanh', /* authenticate, isAdmin, */ tinhThanhController.getAllAdmin);

// Xóa vĩnh viễn
router.delete('/admin/tinh-thanh/:id', /* authenticate, isAdmin, */ tinhThanhController.hardDelete);

module.exports = router;