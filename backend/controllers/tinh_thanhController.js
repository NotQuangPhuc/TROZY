const TinhThanh = require('../models/tinh_thanhModel');

// Lấy danh sách tỉnh/thành (Public - chỉ lấy active)
exports.getAll = (req, res) => {
  TinhThanh.getAll((err, result) => {
    if (err) {
      return res.status(500).json({ 
        success: false, 
        message: "Lỗi server", 
        error: err.message 
      });
    }
    res.status(200).json({ 
      success: true, 
      data: result 
    });
  });
};

// Lấy danh sách (Admin - bao gồm cả ẩn)
exports.getAllAdmin = (req, res) => {
  TinhThanh.getAllAdmin((err, result) => {
    if (err) {
      return res.status(500).json({ 
        success: false, 
        message: "Lỗi server", 
        error: err.message 
      });
    }
    res.status(200).json({ 
      success: true, 
      data: result 
    });
  });
};

// Lấy theo ID
exports.getById = (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id) || id <= 0) {
    return res.status(400).json({ success: false, message: "ID không hợp lệ" });
  }

  TinhThanh.getById(id, (err, result) => {
    if (err) {
      return res.status(500).json({ 
        success: false, 
        message: "Lỗi server", 
        error: err.message 
      });
    }
    if (!result) {
      return res.status(404).json({ success: false, message: "Không tìm thấy tỉnh/thành" });
    }
    res.status(200).json({ success: true, data: result });
  });
};

// Tạo mới tỉnh/thành
exports.create = (req, res) => {
  const { ten, slug, hien_thi } = req.body;

  if (!ten) {
    return res.status(400).json({ success: false, message: "Tên tỉnh/thành là bắt buộc" });
  }

  const newTinhThanh = {
    ten: ten.trim(),
    slug: slug ? slug.trim() : null,
    hien_thi: hien_thi !== undefined ? hien_thi : true
  };

  TinhThanh.insert(newTinhThanh, (err, result) => {
    if (err) {
      if (err.code === 'ER_DUP_ENTRY') {
        return res.status(409).json({ 
          success: false, 
          message: "Slug đã tồn tại. Vui lòng chọn slug khác" 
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
      message: "Thêm tỉnh/thành thành công", 
      data: result 
    });
  });
};

// Cập nhật tỉnh/thành
exports.update = (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id) || id <= 0) {
    return res.status(400).json({ success: false, message: "ID không hợp lệ" });
  }

  const { ten, slug, hien_thi } = req.body;
  const updateData = {};
  
  if (ten) updateData.ten = ten.trim();
  if (slug) updateData.slug = slug.trim();
  if (hien_thi !== undefined) updateData.hien_thi = hien_thi;

  if (Object.keys(updateData).length === 0) {
    return res.status(400).json({ success: false, message: "Không có dữ liệu để cập nhật" });
  }

  TinhThanh.update(updateData, id, (err, result) => {
    if (err) {
      if (err.message === "Không có trường hợp lệ để cập nhật") {
        return res.status(400).json({ success: false, message: err.message });
      }
      if (err.message === "Không tìm thấy tỉnh/thành để cập nhật") {
        return res.status(404).json({ success: false, message: err.message });
      }
      if (err.code === 'ER_DUP_ENTRY') {
        return res.status(409).json({ 
          success: false, 
          message: "Slug đã tồn tại. Vui lòng chọn slug khác" 
        });
      }
      return res.status(500).json({ 
        success: false, 
        message: "Lỗi server", 
        error: err.message 
      });
    }
    res.status(200).json({ success: true, message: result.message });
  });
};

// Xóa tỉnh/thành (Soft delete)
exports.delete = (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id) || id <= 0) {
    return res.status(400).json({ success: false, message: "ID không hợp lệ" });
  }

  TinhThanh.delete(id, (err, result) => {
    if (err) {
      if (err.message === "Không tìm thấy tỉnh/thành để xóa") {
        return res.status(404).json({ success: false, message: err.message });
      }
      return res.status(500).json({ 
        success: false, 
        message: "Lỗi server", 
        error: err.message 
      });
    }
    res.status(200).json({ success: true, message: result.message });
  });
};

// Xóa vĩnh viễn (Admin only)
exports.hardDelete = (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id) || id <= 0) {
    return res.status(400).json({ success: false, message: "ID không hợp lệ" });
  }

  TinhThanh.hardDelete(id, (err, result) => {
    if (err) {
      if (err.message === "Không tìm thấy tỉnh/thành để xóa") {
        return res.status(404).json({ success: false, message: err.message });
      }
      return res.status(500).json({ 
        success: false, 
        message: "Lỗi server", 
        error: err.message 
      });
    }
    res.status(200).json({ success: true, message: result.message });
  });
};