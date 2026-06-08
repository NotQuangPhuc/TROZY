const LienHe = require('../models/lien_heModel');

// Gửi liên hệ mới (Public & Auth)
exports.create = (req, res) => {
  // ✅ Thêm nguoi_dung_id vào destructuring
  const { tin_dang_id, ten_nguoi_lien_he, so_dien_thoai, email, noi_dung, nguoi_dung_id } = req.body;

  if (!tin_dang_id || (!so_dien_thoai && !email)) {
    return res.status(400).json({ 
      success: false, 
      message: "Thiếu tin_dang_id hoặc thông tin liên hệ (SĐT/Email)" 
    });
  }

  // ✅ Ưu tiên lấy từ body (frontend gửi), fallback sang req.user (middleware auth)
  const finalUserId = nguoi_dung_id || req.user?.id || null;

  const newLienHe = {
    tin_dang_id,
    nguoi_dung_id: finalUserId, // ✅ Giờ sẽ lưu đúng ID người dùng
    ten_nguoi_lien_he: ten_nguoi_lien_he?.trim(),
    so_dien_thoai: so_dien_thoai?.trim(),
    email: email?.trim(),
    noi_dung: noi_dung?.trim(),
    trang_thai: 'moi'
  };

  LienHe.create(newLienHe, (err, result) => {
    if (err) {
      if (err.code === 'ER_NO_REFERENCED_ROW_2') {
        return res.status(404).json({ 
          success: false, 
          message: "Không tìm thấy tin đăng hoặc người dùng" 
        });
      }
      return res.status(500).json({ 
        success: false, 
        message: "Lỗi server", 
        error: err.message 
      });
    }
    res.status(201).json({ 
      success: true, 
      message: "Gửi liên hệ thành công", 
      data: result 
    });
  });
};

// Lấy danh sách liên hệ (Admin/Owner)
exports.getAll = (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 10;
  
  const filters = {
    trang_thai: req.query.trang_thai,
    tin_dang_id: req.query.tin_dang_id,
    nguoi_dung_id: req.query.nguoi_dung_id,
    keyword: req.query.keyword
  };

  LienHe.count(filters, (errCount, total) => {
    if (errCount) total = 0;
    
    LienHe.getAll(filters, page, limit, (err, data) => {
      if (err) return res.status(500).json({ success: false, message: "Lỗi server", error: err.message });
      
      res.status(200).json({
        success: true,
        data,
        pagination: {
          total,
          page,
          limit,
          totalPages: Math.ceil(total / limit)
        }
      });
    });
  });
};

// Lấy liên hệ của tin đăng cụ thể
exports.getByTinDangId = (req, res) => {
  const tinDangId = parseInt(req.params.tinDangId);
  if (isNaN(tinDangId)) return res.status(400).json({ success: false, message: "ID tin đăng không hợp lệ" });

  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 10;

  LienHe.getByTinDangId(tinDangId, page, limit, (err, data) => {
    if (err) return res.status(500).json({ success: false, message: "Lỗi server", error: err.message });
    res.status(200).json({ success: true, data });
  });
};

// Lấy liên hệ của người dùng hiện tại
exports.getMyInquiries = (req, res) => {
  const userId = req.user?.id;
  if (!userId) return res.status(401).json({ success: false, message: "Chưa đăng nhập" });

  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 10;

  LienHe.getByUser(userId, page, limit, (err, data) => {
    if (err) return res.status(500).json({ success: false, message: "Lỗi server", error: err.message });
    res.status(200).json({ success: true, data });
  });
};

// Cập nhật liên hệ (Đổi trạng thái, sửa nội dung)
exports.update = (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) return res.status(400).json({ success: false, message: "ID không hợp lệ" });

  LienHe.update(req.body, id, (err, result) => {
    if (err) {
      if (err.message?.includes("Không tìm thấy")) return res.status(404).json({ success: false, message: err.message });
      return res.status(500).json({ success: false, message: "Lỗi server", error: err.message });
    }
    res.status(200).json({ success: true, message: result.message });
  });
};

// Xóa liên hệ
exports.delete = (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) return res.status(400).json({ success: false, message: "ID không hợp lệ" });

  LienHe.delete(id, (err, result) => {
    if (err) {
      if (err.message?.includes("Không tìm thấy")) return res.status(404).json({ success: false, message: err.message });
      return res.status(500).json({ success: false, message: "Lỗi server", error: err.message });
    }
    res.status(200).json({ success: true, message: result.message });
  });
};