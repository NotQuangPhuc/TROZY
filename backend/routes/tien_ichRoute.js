const express = require('express');
const router = express.Router();
const tienIchController = require('../controllers/tien_ichController');

// const { authenticate, authorize } = require('../middlewares/authMiddleware');

// === PUBLIC ROUTES ===
// Lấy danh sách tiện ích (có thể tìm kiếm)
router.get('/tien-ich', tienIchController.getAll);

// Lấy chi tiết tiện ích theo ID
router.get('/tien-ich/:id', tienIchController.getById);

// === ADMIN/USER ROUTES (cần xác thực) ===
// Thêm tiện ích mới
router.post('/tien-ich', /* authenticate, authorize(['admin']), */ tienIchController.create);

// Cập nhật tiện ích
router.put('/tien-ich/:id', /* authenticate, authorize(['admin']), */ tienIchController.update);

// Xóa tiện ích
router.delete('/tien-ich/:id', /* authenticate, authorize(['admin']), */ tienIchController.delete);

module.exports = router;