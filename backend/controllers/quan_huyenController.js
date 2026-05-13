const QuanHuyen = require('../models/quan_huyenModel');

exports.getByTinhId = (req, res) => {
  const tinhId = parseInt(req.query.tinh_id);
  if (isNaN(tinhId)) return res.status(400).json({ success: false, message: "Thiếu tham số tinh_id" });

  QuanHuyen.getByTinhId(tinhId, (err, result) => {
    if (err) return res.status(500).json({ success: false, message: "Lỗi server", error: err.message });
    res.status(200).json({ success: true, data: result });
  });
};

exports.getAll = (req, res) => {
  QuanHuyen.getAll((err, result) => {
    if (err) return res.status(500).json({ success: false, message: "Lỗi server", error: err.message });
    res.status(200).json({ success: true, data: result });
  });
};

exports.getById = (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) return res.status(400).json({ success: false, message: "ID không hợp lệ" });

  QuanHuyen.getById(id, (err, result) => {
    if (err) return res.status(500).json({ success: false, message: "Lỗi server", error: err.message });
    if (!result) return res.status(404).json({ success: false, message: "Không tìm thấy quận/huyện" });
    res.status(200).json({ success: true, data: result });
  });
};

exports.create = (req, res) => {
  const { tinh_id, ten } = req.body;
  if (!tinh_id || !ten) return res.status(400).json({ success: false, message: "tinh_id và ten là bắt buộc" });

  QuanHuyen.insert({ tinh_id: parseInt(tinh_id), ten: ten.trim() }, (err, result) => {
    if (err) {
      if (err.code === 'ER_NO_REFERENCED_ROW_2') 
        return res.status(400).json({ success: false, message: "Tỉnh/Thành không tồn tại" });
      return res.status(500).json({ success: false, message: "Lỗi server", error: err.message });
    }
    res.status(201).json({ success: true, message: "Thêm thành công", data: result });
  });
};

exports.update = (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) return res.status(400).json({ success: false, message: "ID không hợp lệ" });

  const updateData = {};
  if (req.body.tinh_id) updateData.tinh_id = parseInt(req.body.tinh_id);
  if (req.body.ten) updateData.ten = req.body.ten.trim();

  if (Object.keys(updateData).length === 0) 
    return res.status(400).json({ success: false, message: "Không có dữ liệu để cập nhật" });

  QuanHuyen.update(updateData, id, (err, result) => {
    if (err) {
      if (err.message.includes("Không tìm thấy")) 
        return res.status(404).json({ success: false, message: err.message });
      if (err.code === 'ER_NO_REFERENCED_ROW_2') 
        return res.status(400).json({ success: false, message: "Tỉnh/Thành không tồn tại" });
      return res.status(500).json({ success: false, message: "Lỗi server", error: err.message });
    }
    res.status(200).json({ success: true, message: result.message });
  });
};

exports.delete = (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) return res.status(400).json({ success: false, message: "ID không hợp lệ" });

  QuanHuyen.delete(id, (err, result) => {
    if (err) {
      if (err.message.includes("Không tìm thấy")) 
        return res.status(404).json({ success: false, message: err.message });
      return res.status(500).json({ success: false, message: "Lỗi server", error: err.message });
    }
    res.status(200).json({ success: true, message: result.message });
  });
};