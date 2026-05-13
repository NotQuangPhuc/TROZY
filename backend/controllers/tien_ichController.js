const TienIch = require('../models/tien_ichModel');

// Lấy danh sách tiện ích
exports.getAll = (req, res) => {
  const search = req.query.search || req.query.keyword || '';
  
  TienIch.getAll(search, (err, data) => {
    if (err) return res.status(500).json({ success: false, message: "Lỗi server", error: err.message });
    res.status(200).json({ success: true, count: data.length, data });
  });
};

// Lấy tiện ích theo ID
exports.getById = (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) return res.status(400).json({ success: false, message: "ID không hợp lệ" });

  TienIch.getById(id, (err, result) => {
    if (err) return res.status(500).json({ success: false, message: "Lỗi server", error: err.message });
    if (!result) return res.status(404).json({ success: false, message: "Không tìm thấy tiện ích" });
    res.status(200).json({ success: true, data: result });
  });
};

// Tạo tiện ích mới
exports.create = (req, res) => {
  const { ten, icon } = req.body;

  if (!ten || ten.trim() === '') {
    return res.status(400).json({ success: false, message: "Tên tiện ích là bắt buộc" });
  }

  const newTienIch = {
    ten: ten.trim(),
    icon: icon?.trim() || null
  };

  TienIch.create(newTienIch, (err, result) => {
    if (err) {
      // Xử lý lỗi duplicate (nếu có unique constraint)
      if (err.code === 'ER_DUP_ENTRY') {
        return res.status(400).json({ success: false, message: "Tiện ích đã tồn tại" });
      }
      return res.status(500).json({ success: false, message: "Lỗi server", error: err.message });
    }
    res.status(201).json({ success: true, message: "Thêm tiện ích thành công", data: result });
  });
};

// Cập nhật tiện ích
exports.update = (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) return res.status(400).json({ success: false, message: "ID không hợp lệ" });

  const { ten, icon } = req.body;
  const updateData = {};
  
  if (ten !== undefined) updateData.ten = ten.trim();
  if (icon !== undefined) updateData.icon = icon?.trim() || null;

  if (Object.keys(updateData).length === 0) {
    return res.status(400).json({ success: false, message: "Không có dữ liệu để cập nhật" });
  }

  TienIch.update(updateData, id, (err, result) => {
    if (err) {
      if (err.message?.includes("Không tìm thấy")) {
        return res.status(404).json({ success: false, message: err.message });
      }
      if (err.code === 'ER_DUP_ENTRY') {
        return res.status(400).json({ success: false, message: "Tên tiện ích đã tồn tại" });
      }
      return res.status(500).json({ success: false, message: "Lỗi server", error: err.message });
    }
    res.status(200).json({ success: true, message: result.message });
  });
};

// Xóa tiện ích
exports.delete = (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) return res.status(400).json({ success: false, message: "ID không hợp lệ" });

  TienIch.delete(id, (err, result) => {
    if (err) {
      // Xử lý lỗi foreign key constraint
      if (err.code === 'ER_ROW_IS_REFERENCED_2') {
        return res.status(400).json({ 
          success: false, 
          message: "Không thể xóa: Tiện ích đang được sử dụng trong các tin đăng" 
        });
      }
      if (err.message?.includes("Không tìm thấy")) {
        return res.status(404).json({ success: false, message: err.message });
      }
      return res.status(500).json({ success: false, message: "Lỗi server", error: err.message });
    }
    res.status(200).json({ success: true, message: result.message });
  });
};