const GoiDichVu = require('../models/goi_dich_vuModel');

// Lấy danh sách gói dịch vụ
exports.getAll = (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 10;
  
  const filters = {
    hien_thi: req.query.hien_thi === 'all' ? 'all' : (req.query.hien_thi === 'false' ? false : (req.query.hien_thi === 'true' ? true : undefined)),
    keyword: req.query.keyword
  };

  GoiDichVu.count(filters, (errCount, total) => {
    if (errCount) total = 0;
    
    GoiDichVu.getAll(filters, page, limit, (err, data) => {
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

// Lấy gói dịch vụ theo ID
exports.getById = (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) return res.status(400).json({ success: false, message: "ID không hợp lệ" });

  GoiDichVu.getById(id, (err, result) => {
    if (err) return res.status(500).json({ success: false, message: "Lỗi server", error: err.message });
    if (!result) return res.status(404).json({ success: false, message: "Không tìm thấy gói dịch vụ" });
    res.status(200).json({ success: true,  result });
  });
};

// Tạo gói dịch vụ mới
exports.create = (req, res) => {
  const { ten_goi, mo_ta, gia, so_ngay_su_dung, so_tin_toi_da, la_tin_noi_bat, hien_thi } = req.body;

  if (!ten_goi || gia === undefined || so_ngay_su_dung === undefined) {
    return res.status(400).json({ success: false, message: "Thiếu thông tin bắt buộc (tên gói, giá, số ngày sử dụng)" });
  }

  const newGoi = {
    ten_goi: ten_goi.trim(),
    mo_ta: mo_ta?.trim(),
    gia: parseFloat(gia),
    so_ngay_su_dung: parseInt(so_ngay_su_dung),
    so_tin_toi_da: so_tin_toi_da !== undefined ? parseInt(so_tin_toi_da) : null,
    la_tin_noi_bat: !!la_tin_noi_bat,
    hien_thi: hien_thi !== undefined ? !!hien_thi : true
  };

  GoiDichVu.create(newGoi, (err, result) => {
    if (err) return res.status(500).json({ success: false, message: "Lỗi server", error: err.message });
    res.status(201).json({ success: true, message: "Tạo gói dịch vụ thành công",  result });
  });
};

// Cập nhật gói dịch vụ
exports.update = (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) return res.status(400).json({ success: false, message: "ID không hợp lệ" });

  const updateData = { ...req.body };
  if (updateData.gia !== undefined) updateData.gia = parseFloat(updateData.gia);
  if (updateData.so_ngay_su_dung !== undefined) updateData.so_ngay_su_dung = parseInt(updateData.so_ngay_su_dung);
  if (updateData.so_tin_toi_da !== undefined) updateData.so_tin_toi_da = parseInt(updateData.so_tin_toi_da);

  GoiDichVu.update(updateData, id, (err, result) => {
    if (err) {
      if (err.message?.includes("Không tìm thấy")) return res.status(404).json({ success: false, message: err.message });
      return res.status(500).json({ success: false, message: "Lỗi server", error: err.message });
    }
    res.status(200).json({ success: true, message: result.message });
  });
};

// Ẩn gói dịch vụ (Soft delete)
exports.delete = (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) return res.status(400).json({ success: false, message: "ID không hợp lệ" });

  GoiDichVu.delete(id, (err, result) => {
    if (err) {
      if (err.message?.includes("Không tìm thấy")) return res.status(404).json({ success: false, message: err.message });
      return res.status(500).json({ success: false, message: "Lỗi server", error: err.message });
    }
    res.status(200).json({ success: true, message: result.message });
  });
};