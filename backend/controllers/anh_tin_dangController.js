const AnhTinDang = require('../models/anh_tin_dangModel');
const uploadCloud = require('../configs/cloudinary');

// Lấy tất cả ảnh của một tin đăng
exports.getByTinDangId = (req, res) => {
  const tinDangId = parseInt(req.params.tinDangId);
  if (isNaN(tinDangId)) return res.status(400).json({ success: false, message: "ID tin đăng không hợp lệ" });

  AnhTinDang.getByTinDangId(tinDangId, (err, data) => {
    if (err) return res.status(500).json({ success: false, message: "Lỗi server", error: err.message });
    res.status(200).json({ success: true, data });
  });
};

// Lấy ảnh theo ID
exports.getById = (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) return res.status(400).json({ success: false, message: "ID ảnh không hợp lệ" });

  AnhTinDang.getById(id, (err, result) => {
    if (err) return res.status(500).json({ success: false, message: "Lỗi server", error: err.message });
    if (!result) return res.status(404).json({ success: false, message: "Không tìm thấy ảnh" });
    res.status(200).json({ success: true, data: result });
  });
};

// Thêm một ảnh mới
exports.create = (req, res) => {
  const { tin_dang_id, duong_dan_anh, thu_tu, la_anh_dai_dien } = req.body;

  if (!tin_dang_id || !duong_dan_anh) {
    return res.status(400).json({ success: false, message: "Thiếu tin_dang_id hoặc duong_dan_anh" });
  }

  const newImage = {
    tin_dang_id,
    duong_dan_anh,
    thu_tu: thu_tu !== undefined ? parseInt(thu_tu) : 0,
    la_anh_dai_dien: la_anh_dai_dien !== undefined ? !!la_anh_dai_dien : false
  };

  AnhTinDang.create(newImage, (err, result) => {
    if (err) return res.status(500).json({ success: false, message: "Lỗi server", error: err.message });
    res.status(201).json({ success: true, message: "Thêm ảnh thành công", data: result });
  });
};

// Thêm nhiều ảnh cùng lúc (hỗ trợ upload multiple)
exports.createMany = (req, res) => {
  const { images } = req.body;

  if (!Array.isArray(images) || images.length === 0) {
    return res.status(400).json({ success: false, message: "Dữ liệu ảnh không hợp lệ" });
  }

  const tinDangId = parseInt(req.params.tinDangId);
  if (isNaN(tinDangId)) {
    return res.status(400).json({ success: false, message: "ID tin đăng không hợp lệ" });
  }

  const processedImages = images.map((img, index) => ({
    tin_dang_id: tinDangId,
    duong_dan_anh: img.duong_dan_anh,
    thu_tu: img.thu_tu !== undefined ? parseInt(img.thu_tu) : index,
    la_anh_dai_dien: img.la_anh_dai_dien || false,
  }));

  AnhTinDang.createMany(processedImages, (err, result) => {
    if (err) {
      return res.status(500).json({ success: false, message: "Lỗi server", error: err.message });
    }
    res.status(201).json({ 
      success: true, 
      message: `Đã thêm ${result.length} ảnh`, 
      data: result 
    });
  });
};

// Cập nhật thông tin ảnh
exports.update = (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) return res.status(400).json({ success: false, message: "ID ảnh không hợp lệ" });

  AnhTinDang.update(req.body, id, (err, result) => {
    if (err) {
      if (err.message?.includes("Không tìm thấy")) return res.status(404).json({ success: false, message: err.message });
      return res.status(500).json({ success: false, message: "Lỗi server", error: err.message });
    }
    res.status(200).json({ success: true, message: result.message });
  });
};

// Xóa ảnh theo ID
exports.delete = (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) return res.status(400).json({ success: false, message: "ID ảnh không hợp lệ" });

  AnhTinDang.delete(id, (err, result) => {
    if (err) {
      if (err.message?.includes("Không tìm thấy")) return res.status(404).json({ success: false, message: err.message });
      return res.status(500).json({ success: false, message: "Lỗi server", error: err.message });
    }
    res.status(200).json({ success: true, message: result.message });
  });
};

// Xóa tất cả ảnh của một tin đăng
exports.deleteByTinDangId = (req, res) => {
  const tinDangId = parseInt(req.params.tinDangId);
  if (isNaN(tinDangId)) return res.status(400).json({ success: false, message: "ID tin đăng không hợp lệ" });

  AnhTinDang.deleteByTinDangId(tinDangId, (err, result) => {
    if (err) return res.status(500).json({ success: false, message: "Lỗi server", error: err.message });
    res.status(200).json({ success: true, message: result.message });
  });
};

// Đặt ảnh đại diện cho tin đăng
exports.setRepresentative = (req, res) => {
  const { tinDangId, imageId } = req.params;
  const tid = parseInt(tinDangId);
  const iid = parseInt(imageId);

  if (isNaN(tid) || isNaN(iid)) {
    return res.status(400).json({ success: false, message: "ID không hợp lệ" });
  }

  AnhTinDang.setRepresentative(tid, iid, (err, result) => {
    if (err) return res.status(500).json({ success: false, message: "Lỗi server", error: err.message });
    res.status(200).json({ success: true, message: result.message });
  });
};

// Cập nhật thứ tự ảnh (drag-drop sort)
exports.updateOrder = (req, res) => {
  const tinDangId = parseInt(req.params.tinDangId);
  const { imageOrders } = req.body;

  if (isNaN(tinDangId) || !Array.isArray(imageOrders)) {
    return res.status(400).json({ success: false, message: "Dữ liệu không hợp lệ" });
  }

  AnhTinDang.updateOrder(tinDangId, imageOrders, (err, result) => {
    if (err) return res.status(500).json({ success: false, message: "Lỗi server", error: err.message });
    res.status(200).json({ success: true, message: result.message });
  });
};

// =====================================================
// === MỚI: UPLOAD ẢNH LÊN CLOUDINARY + LƯU DB ===
// =====================================================

/**
 * Upload nhiều ảnh cho tin đăng
 * POST /api/anh-tin-dang/:tinDangId/upload
 * Content-Type: multipart/form-data
 * Field name: photos[] (multiple files)
 */
exports.uploadImages = (req, res) => {
  const tinDangId = parseInt(req.params.tinDangId);
  
  if (isNaN(tinDangId)) {
    return res.status(400).json({ 
      success: false, 
      message: 'ID tin đăng không hợp lệ' 
    });
  }

  // Kiểm tra có file nào không
  if (!req.files || req.files.length === 0) {
    return res.status(400).json({ 
      success: false, 
      message: 'Vui lòng chọn ít nhất 1 ảnh để upload' 
    });
  }

  // Format dữ liệu từ Cloudinary để lưu vào DB
  const uploadedImages = req.files.map((file, index) => ({
    tin_dang_id: tinDangId,
    duong_dan_anh: file.path, // Cloudinary URL
    thu_tu: index,
    la_anh_dai_dien: index === 0 ? 1 : 0, // Ảnh đầu tiên là đại diện
  }));

  // Lưu vào bảng anh_tin_dang
  AnhTinDang.createMany(uploadedImages, (err, result) => {
    if (err) {
      console.error('Lỗi lưu ảnh vào DB:', err);
      return res.status(500).json({ 
        success: false, 
        message: 'Upload thành công nhưng không thể lưu vào database',
        error: err.message 
      });
    }

    res.status(200).json({
      success: true,
      message: `Đã upload và lưu ${result.length} ảnh thành công`,
      data: result,
    });
  });
};