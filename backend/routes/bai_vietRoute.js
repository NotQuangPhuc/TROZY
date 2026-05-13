const express = require('express');
const router = express.Router();

const { uploadBaiViet } = require('../configs/cloudinary');
const baiVietController = require('../controllers/bai_vietController');

// const { authenticate, isAdmin } = require('../middlewares/authMiddleware');

// === PUBLIC ROUTES ===
router.get('/bai-viet', baiVietController.getAll);                
router.get('/bai-viet/:id', baiVietController.getById);           
router.get('/bai-viet/slug/:slug', baiVietController.getBySlug);

// === ADMIN/USER ROUTES (Cần xác thực & phân quyền) ===
router.post('/bai-viet', uploadBaiViet.single('anh_dai_dien'), baiVietController.create);        
router.put('/bai-viet/:id', uploadBaiViet.single('anh_dai_dien'), baiVietController.update);      
router.delete('/bai-viet/:id', baiVietController.delete);
router.get('/bai-viet/admin/all', baiVietController.getAllForAdmin); // Route mới lấy tất cả
router.get('/bai-viet/:id', baiVietController.getById);

module.exports = router;