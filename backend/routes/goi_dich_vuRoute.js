const express = require('express');
const router = express.Router();
const goiDichVuController = require('../controllers/goi_dich_vuController');

// const { authenticate, isAdmin } = require('../middlewares/authMiddleware');

// === PUBLIC ROUTES ===
// Lấy danh sách gói đang hiển thị
router.get('/goi-dich-vu', goiDichVuController.getAll);

// Lấy chi tiết gói theo ID
router.get('/goi-dich-vu/:id', goiDichVuController.getById);

// === ADMIN ROUTES (Cần xác thực & quyền admin) ===
// Tạo gói mới
router.post('/goi-dich-vu', /* authenticate, isAdmin, */ goiDichVuController.create);

// Cập nhật gói
router.put('/goi-dich-vu/:id', /* authenticate, isAdmin, */ goiDichVuController.update);

// Ẩn gói (Soft delete)
router.delete('/goi-dich-vu/:id', /* authenticate, isAdmin, */ goiDichVuController.delete);

module.exports = router;