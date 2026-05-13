const BaiViet = require('../models/bai_vietModel');

// Lấy danh sách bài viết
exports.getAll = (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 10;
  
  const filters = {
    trang_thai: req.query.trang_thai, // Admin có thể truyền 'nhap', 'luu_tru' để lọc
    keyword: req.query.keyword
  };

  BaiViet.count(filters, (errCount, total) => {
    if (errCount) total = 0;
    
    BaiViet.getAll(filters, page, limit, (err, data) => {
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

// Lấy bài viết theo ID
exports.getById = (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) return res.status(400).json({ success: false, message: "ID không hợp lệ" });

  // Bước 1: Tăng lượt xem trước
  BaiViet.incrementView(id, (errView) => {
    if (errView) {
      console.error("Lỗi tăng lượt xem:", errView);
      // Vẫn tiếp tục lấy bài viết dù lỗi tăng view để không làm gián đoạn trải nghiệm người dùng
    }

    // Bước 2: Lấy thông tin chi tiết bài viết (Lúc này kết quả sẽ có lượt xem mới)
    BaiViet.getById(id, (err, result) => {
      if (err) return res.status(500).json({ success: false, message: "Lỗi server", error: err.message });
      if (!result) return res.status(404).json({ success: false, message: "Không tìm thấy bài viết" });
      
      res.status(200).json({ success: true, result });
    });
  });
};

// Lấy bài viết theo Slug (SEO Friendly)
exports.getBySlug = (req, res) => {
  const slug = req.params.slug;
  if (!slug) return res.status(400).json({ success: false, message: "Slug không hợp lệ" });

  BaiViet.getBySlug(slug, (err, result) => {
    if (err) return res.status(500).json({ success: false, message: "Lỗi server", error: err.message });
    if (!result) return res.status(404).json({ success: false, message: "Không tìm thấy bài viết" });
    
    // Tăng lượt xem sau khi xác định được ID từ slug
    BaiViet.incrementView(result.id, () => {
        // Trả về kết quả (con số lượt xem trong result này có thể là số cũ, 
        // nhưng ở lần load sau hoặc ở phía Frontend có thể tự cộng 1 để hiển thị mượt hơn)
        res.status(200).json({ success: true, result });
    });
  });
};

// Tạo bài viết mới
exports.create = (req, res) => {
  const { tieu_de, slug, tom_tat, noi_dung, trang_thai } = req.body;

  if (!tieu_de || !slug) {
    return res.status(400).json({ success: false, message: "Thiếu tiêu đề hoặc slug" });
  }

  // Lấy link ảnh từ Cloudinary nếu người dùng có upload file
  // Nếu không có upload, fallback lấy link trực tiếp từ req.body (nếu có)
  const anh_dai_dien = req.file ? req.file.path : req.body.anh_dai_dien;

  const newBaiViet = {
    tieu_de: tieu_de.trim(),
    slug: slug.trim().toLowerCase().replace(/\s+/g, '-').replace(/[^\w-]+/g, ''),
    tom_tat: tom_tat?.trim(),
    noi_dung,
    anh_dai_dien: anh_dai_dien?.trim(),
    trang_thai: trang_thai || 'nhap',
    luot_xem: 0
  };

  BaiViet.create(newBaiViet, (err, result) => {
    if (err) {
      if (err.code === 'ER_DUP_ENTRY') {
        return res.status(400).json({ success: false, message: "Slug đã tồn tại, vui lòng chọn slug khác" });
      }
      return res.status(500).json({ success: false, message: "Lỗi server", error: err.message });
    }
    res.status(201).json({ success: true, message: "Tạo bài viết thành công",  result });
  });
};

// Cập nhật bài viết
exports.update = (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) return res.status(400).json({ success: false, message: "ID không hợp lệ" });

  const updateData = { ...req.body };
  
  if (updateData.slug) {
    updateData.slug = updateData.slug.trim().toLowerCase().replace(/\s+/g, '-').replace(/[^\w-]+/g, '');
  }

  // Nếu người dùng có chọn upload ảnh mới, gán link Cloudinary vào updateData
  if (req.file) {
    updateData.anh_dai_dien = req.file.path;
  }

  BaiViet.update(updateData, id, (err, result) => {
    if (err) {
      if (err.code === 'ER_DUP_ENTRY') {
        return res.status(400).json({ success: false, message: "Slug đã tồn tại" });
      }
      if (err.message?.includes("Không tìm thấy")) return res.status(404).json({ success: false, message: err.message });
      return res.status(500).json({ success: false, message: "Lỗi server", error: err.message });
    }
    res.status(200).json({ success: true, message: result.message });
  });
};

// Xóa bài viết
exports.delete = (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) return res.status(400).json({ success: false, message: "ID không hợp lệ" });

  BaiViet.delete(id, (err, result) => {
    if (err) {
      if (err.message?.includes("Không tìm thấy")) return res.status(404).json({ success: false, message: err.message });
      return res.status(500).json({ success: false, message: "Lỗi server", error: err.message });
    }
    res.status(200).json({ success: true, message: result.message });
  });
};

// Lấy danh sách bài viết dành cho Admin (Lấy tất cả)
exports.getAllForAdmin = (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 10;
  
  const filters = {
    trang_thai: req.query.trang_thai, 
    keyword: req.query.keyword
  };

  BaiViet.countForAdmin(filters, (errCount, total) => {
    if (errCount) total = 0;
    
    BaiViet.getAllForAdmin(filters, page, limit, (err, data) => {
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