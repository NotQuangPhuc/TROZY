const express = require('express');
const router = express.Router();
const tinDangController = require('../controllers/tin_dangController');

// === PUBLIC ROUTES ===
router.get('/tin-dang', tinDangController.getAll);

router.get('/tin-dang/approved', tinDangController.getApprovedListings);
router.get('/tin-dang/my-listings', tinDangController.getMyListings);

router.post('/tin-dang/:id/increment-contact', tinDangController.incrementContact);
router.post('/tin-dang/:id/increment-view', tinDangController.incrementView);

// Route có param đặt SAU cùng
router.get('/tin-dang/:id', tinDangController.getById);

// === USER ROUTES ===
router.post('/tin-dang', /* authenticate, */ tinDangController.create);
router.get('/tin-dang/:id/detail', tinDangController.getListingDetail);
router.put('/tin-dang/:id', /* authenticate, */ tinDangController.update);
router.delete('/tin-dang/:id', /* authenticate, */ tinDangController.delete);

// === ADMIN ROUTES ===
router.get('/listings/home', tinDangController.getHomeListings);

router.put('/tin-dang/:id/extend', /* authenticate, */ tinDangController.extend);

// === ADMIN ROUTES (cho web admin panel) ===

router.put('/admin/tin-dang/:id/quick-update', tinDangController.adminQuickUpdate);
// ✅ ADMIN SOFT DELETE: Ẩn tin (chuyển sang tam_an)
router.delete('/admin/tin-dang/:id', tinDangController.hideListing);

// ✅ ADMIN RESTORE: Khôi phục tin từ tam_an
router.put('/admin/tin-dang/:id/restore', tinDangController.restoreListing);

// ✅ ADMIN HARD DELETE: Xóa vĩnh viễn (chỉ dùng khi thực sự cần)
router.delete('/admin/tin-dang/:id/hard', tinDangController.hardDeleteListing);

module.exports = router;