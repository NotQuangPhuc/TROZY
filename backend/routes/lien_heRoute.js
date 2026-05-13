const express = require('express');
const router = express.Router();
const lienHeController = require('../controllers/lien_heController');

// const { authenticate, isAdmin } = require('../middlewares/authMiddleware');

// === PUBLIC ROUTES ===
// Gửi liên hệ cho tin đăng (Khách hoặc User đều dùng được)
router.post('/tin-dang/:tinDangId/lien-he', lienHeController.create);

// === USER ROUTES ===
// Xem danh sách liên hệ đã gửi của tôi
router.get('/lien-he/my', /* authenticate, */ lienHeController.getMyInquiries);

// === ADMIN / OWNER ROUTES ===
// Xem danh sách liên hệ nhận được (có lọc theo tin_dang_id)
router.get('/lien-he', /* authenticate, */ lienHeController.getAll);

// Xem liên hệ của một tin cụ thể
router.get('/tin-dang/:tinDangId/lien-he', /* authenticate, */ lienHeController.getByTinDangId);

// Cập nhật trạng thái liên hệ
router.put('/lien-he/:id', /* authenticate, */ lienHeController.update);

// Xóa liên hệ
router.delete('/lien-he/:id', /* authenticate, */ lienHeController.delete);

module.exports = router;