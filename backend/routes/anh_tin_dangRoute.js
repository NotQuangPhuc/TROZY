const express = require('express');
const router = express.Router();
const { uploadAnhTinDang } = require('../configs/cloudinary');
const anhTinDangController = require('../controllers/anh_tin_dangController');

// === PUBLIC ROUTES ===
// Lấy danh sách ảnh của một tin đăng
router.get('/anh-tin-dang/:tinDangId/anh', anhTinDangController.getByTinDangId);

// Lấy chi tiết một ảnh
router.get('/anh-tin-dang/:id', anhTinDangController.getById);

// === UPLOAD ROUTES (MỚI) ===
// Upload nhiều ảnh cho tin đăng
router.post(
  '/anh-tin-dang/:tinDangId/upload',
  uploadAnhTinDang.array('photos', 10), // Max 10 ảnh, field name: photos[]
  anhTinDangController.uploadImages
);

// === USER ROUTES ===
// Thêm một ảnh mới
router.post('/tin-dang/:tinDangId/anh', /* authenticate, */ anhTinDangController.create);

// Thêm nhiều ảnh cùng lúc
router.post('/tin-dang/:tinDangId/anh/batch', /* authenticate, */ anhTinDangController.createMany);

// Cập nhật thông tin ảnh
router.put('/anh-tin-dang/:id', /* authenticate, */ anhTinDangController.update);

// Xóa một ảnh
router.delete('/anh-tin-dang/:id', /* authenticate, */ anhTinDangController.delete);

// Xóa tất cả ảnh của một tin đăng
router.delete('/tin-dang/:tinDangId/anh', /* authenticate, */ anhTinDangController.deleteByTinDangId);

// Đặt ảnh đại diện cho tin đăng
router.put('/tin-dang/:tinDangId/anh/:imageId/set-representative', /* authenticate, */ anhTinDangController.setRepresentative);

// Cập nhật thứ tự ảnh (drag-drop)
router.put('/tin-dang/:tinDangId/anh/reorder', /* authenticate, */ anhTinDangController.updateOrder);

module.exports = router;