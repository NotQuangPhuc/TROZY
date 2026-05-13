const TinDaLuu = require('../models/tin_da_luuModel');

// Lưu tin đăng
exports.save = (req, res) => {
  const userId = parseInt(req.body.nguoi_dung_id);
  const tinDangId = parseInt(req.body.tin_dang_id);

  if (isNaN(userId)) return res.status(400).json({ success: false, message: "Thiếu hoặc sai ID người dùng (nguoi_dung_id)" });
  if (isNaN(tinDangId)) return res.status(400).json({ success: false, message: "ID tin đăng không hợp lệ" });

  TinDaLuu.save(userId, tinDangId, (err, result) => {
    if (err) {
      if (err.code === 'ER_DUP_ENTRY') {
        return res.status(400).json({ success: false, message: "Tin này đã được lưu trước đó" });
      }
      if (err.code === 'ER_NO_REFERENCED_ROW_2') {
        return res.status(404).json({ success: false, message: "Không tìm thấy tin đăng" });
      }
      return res.status(500).json({ success: false, message: "Lỗi server", error: err.message });
    }
    res.status(200).json({ success: true, message: result.message });
  });
};

// Bỏ lưu tin đăng
exports.unsave = (req, res) => {
  try {
    // ✅ An toàn: Dùng optional chaining (?) để tránh lỗi "Cannot read properties of undefined"
    const userId = parseInt(req.body?.nguoi_dung_id || req.query?.nguoi_dung_id);
    const tinDangId = parseInt(req.params?.tinDangId);

    // Validate input
    if (isNaN(userId) || !userId) {
      return res.status(400).json({ success: false, message: "Thiếu hoặc sai ID người dùng (nguoi_dung_id)" });
    }
    if (isNaN(tinDangId) || !tinDangId) {
      return res.status(400).json({ success: false, message: "ID tin đăng không hợp lệ" });
    }

    TinDaLuu.unsave(userId, tinDangId, (err, result) => {
      if (err) {
        if (err.message?.includes("Tin chưa được lưu")) {
          return res.status(404).json({ success: false, message: err.message });
        }
        return res.status(500).json({ success: false, message: "Lỗi server", error: err.message });
      }
      res.status(200).json({ success: true, message: result.message });
    });
  } catch (error) {
    console.error('❌ Lỗi unsave controller:', error);
    res.status(500).json({ success: false, message: "Lỗi xử lý yêu cầu", error: error.message });
  }
};

// Lấy danh sách tin đã lưu
exports.getMySaved = (req, res) => {
  const userId = parseInt(req.query.nguoi_dung_id);
  if (isNaN(userId)) return res.status(400).json({ success: false, message: "Thiếu ID người dùng (nguoi_dung_id)" });

  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 10;

  TinDaLuu.countByUser(userId, (errCount, total) => {
    if (errCount) total = 0;
    
    TinDaLuu.getByUser(userId, page, limit, (err, data) => {
      if (err) return res.status(500).json({ success: false, message: "Lỗi server", error: err.message });
      
      res.status(200).json({
        success: true,
        data,
        pagination: { total, page, limit, totalPages: Math.ceil(total / limit) }
      });
    });
  });
};

// Kiểm tra trạng thái đã lưu
exports.checkSaved = (req, res) => {
  const userId = parseInt(req.query.nguoi_dung_id);
  const tinDangId = parseInt(req.params.tinDangId);

  if (isNaN(userId)) return res.status(400).json({ success: false, message: "Thiếu ID người dùng" });
  if (isNaN(tinDangId)) return res.status(400).json({ success: false, message: "ID tin đăng không hợp lệ" });

  TinDaLuu.checkSaved(userId, tinDangId, (err, isSaved) => {
    if (err) return res.status(500).json({ success: false, message: "Lỗi server", error: err.message });
    res.status(200).json({ success: true, isSaved });
  });
};