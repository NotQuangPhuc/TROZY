const express = require('express');
const router = express.Router();
const goiDaMuaController = require('../controllers/goi_da_muaController');

// const { authenticate, isAdmin } = require('../middlewares/authMiddleware');

// === USER ROUTES ===
// Xem danh sách gói đã mua của tôi
router.get('/goi-da-mua/my', /* authenticate, */ goiDaMuaController.getMyPackages);

// Tạo đơn mua gói mới
router.post('/goi-da-mua', /* authenticate, */ goiDaMuaController.create);

// === ADMIN / SYSTEM ROUTES ===
// Xem danh sách tất cả đơn mua (có lọc)
router.get('/goi-da-mua', /* authenticate, isAdmin, */ goiDaMuaController.getAll);

// Xem chi tiết đơn
router.get('/goi-da-mua/:id', /* authenticate, */ goiDaMuaController.getById);

// Cập nhật thông tin đơn
router.put('/goi-da-mua/:id', /* authenticate, isAdmin, */ goiDaMuaController.update);

// Hủy đơn
router.put('/goi-da-mua/:id/cancel', /* authenticate, */ goiDaMuaController.cancel);

// Xác nhận thanh toán & kích hoạt gói
router.put('/goi-da-mua/:id/confirm-payment', /* authenticate, isAdmin, */ goiDaMuaController.confirmPayment);

module.exports = router;