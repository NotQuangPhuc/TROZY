const TinDang = require('../models/tin_dangModel');
const db = require('../common/db'); // ✅ Import db để query trực tiếp

// Lấy danh sách tin (Public)
exports.getAll = (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 10;
  
  const filters = {
    tinh_id: req.query.tinh_id,
    quan_huyen_id: req.query.quan_huyen_id,
    min_gia: req.query.min_gia,
    max_gia: req.query.max_gia,
    min_dt: req.query.min_dt,
    max_dt: req.query.max_dt,
    keyword: req.query.keyword,
    trang_thai: req.query.trang_thai
  };

  TinDang.getAll(filters, page, limit, (err, data) => {
    if (err) return res.status(500).json({ success: false, message: "Lỗi server", error: err.message });
    
    TinDang.count(filters, (errCount, total) => {
      if (errCount) total = 0;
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

// Lấy tin theo ID
exports.getById = (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) return res.status(400).json({ success: false, message: "ID không hợp lệ" });

  TinDang.incrementView(id, () => {});

  TinDang.getById(id, (err, result) => {
    if (err) return res.status(500).json({ success: false, message: "Lỗi server", error: err.message });
    if (!result) return res.status(404).json({ success: false, message: "Không tìm thấy tin đăng" });
    res.status(200).json({ success: true, data: result });
  });
};

// Lấy tin của người dùng hiện tại
exports.getMyListings = (req, res) => {
  const userId = parseInt(req.query.nguoi_dung_id || req.user?.id);
  if (!userId) return res.status(401).json({ success: false, message: "Chưa đăng nhập" });

  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 10;

  TinDang.getByUser(userId, page, limit, (err, data) => {
    if (err) return res.status(500).json({ success: false, message: "Lỗi server", error: err.message });
    
    const formattedData = data.map(item => ({
      ...item,
      anh_dai_dien: item.anh_dai_dien 
        ? (item.anh_dai_dien.startsWith('http') 
            ? item.anh_dai_dien 
            : `/uploads${item.anh_dai_dien}`)
        : null
    }));
    
    res.status(200).json({ success: true, data: formattedData });
  });
};

// ✅ MỚI: Lấy chi tiết tin kèm danh sách ảnh (dùng cho edit)
exports.getListingDetail = (req, res) => {
  const id = parseInt(req.params.id);
  
  const sql = `
    SELECT 
      t.*, 
      tt.ten as ten_tinh, 
      qh.ten as ten_quan,
      (SELECT duong_dan_anh FROM anh_tin_dang WHERE tin_dang_id = t.id AND la_anh_dai_dien = 1 LIMIT 1) as anh_dai_dien
    FROM tin_dang t
    LEFT JOIN tinh_thanh tt ON t.tinh_id = tt.id
    LEFT JOIN quan_huyen qh ON t.quan_huyen_id = qh.id
    WHERE t.id = ?
  `;
  
  db.query(sql, [id], (err, result) => {
    if (err) return res.status(500).json({ success: false, error: err });
    if (result.length === 0) return res.status(404).json({ success: false, message: "Không tìm thấy tin" });
    
    const imagesSql = `SELECT * FROM anh_tin_dang WHERE tin_dang_id = ? ORDER BY la_anh_dai_dien DESC, id ASC`;
    db.query(imagesSql, [id], (errImg, images) => {
      if (errImg) return res.status(500).json({ success: false, error: errImg });
      
      const listingWithImages = {
        ...result[0],
        danh_sach_anh: images || []
      };
      
      res.json({ success: true, data: listingWithImages });
    });
  });
};

// Tạo tin mới
exports.create = (req, res) => {
  const {
    nguoi_dung_id, tinh_id, quan_huyen_id, tieu_de, mo_ta, gia, don_vi_gia,
    dien_tich, dia_chi_chi_tiet, co_may_lanh, co_may_nong_lanh, co_giuong,
    co_tu_quan_ao, co_ban_ghe, co_tu_lanh, co_may_giat, co_wifi, co_cho_de_xe,
    co_thang_may, co_ban_cong, da_noi_that
  } = req.body;

  if (!nguoi_dung_id || !tinh_id || !quan_huyen_id || !tieu_de || !gia || !dien_tich) {
    return res.status(400).json({ success: false, message: "Thiếu thông tin bắt buộc" });
  }

  // ✅ KIỂM TRA GÓI VIP (Lấy cả ID gói dịch vụ)
  const checkVipSql = `
    SELECT gv.id as loai_vip, gv.la_tin_noi_bat 
    FROM goi_da_mua gd 
    JOIN goi_dich_vu gv ON gd.goi_id = gv.id 
    WHERE gd.nguoi_dung_id = ? 
      AND gd.trang_thai = 'hoat_dong' 
      AND gd.ngay_ket_thuc >= NOW()
    ORDER BY gv.gia DESC 
    LIMIT 1
  `;

  db.query(checkVipSql, [nguoi_dung_id], (errVip, vipResult) => {
    let trangThai = 'cho_duyet'; 
    let isNoiBat = 0;        

    // Nếu tìm thấy gói dịch vụ
    if (!errVip && vipResult && vipResult.length > 0) {
      isNoiBat = vipResult[0].la_tin_noi_bat ? 1 : 0; 
      
      // ✅ LOGIC CHÍNH: Nếu gói ID không phải là 1 (Gói Thường), thì tự động duyệt.
      // Nếu gói ID = 1, trangThai vẫn giữ nguyên là 'cho_duyet'
      if (vipResult[0].loai_vip !== 1) {
        trangThai = 'da_duyet'; 
      }
    }

    const ngayHetHan = new Date();
    ngayHetHan.setDate(ngayHetHan.getDate() + 30);
    const formattedDate = ngayHetHan.toISOString().slice(0, 19).replace('T', ' ');

    const newTin = {
      nguoi_dung_id, tinh_id, quan_huyen_id, tieu_de, mo_ta, gia, 
      don_vi_gia: don_vi_gia || 'trieu', dien_tich, dia_chi_chi_tiet,
      co_may_lanh: !!co_may_lanh, co_may_nong_lanh: !!co_may_nong_lanh,
      co_giuong: !!co_giuong, co_tu_quan_ao: !!co_tu_quan_ao,
      co_ban_ghe: !!co_ban_ghe, co_tu_lanh: !!co_tu_lanh,
      co_may_giat: !!co_may_giat, co_wifi: co_wifi !== undefined ? !!co_wifi : true,
      co_cho_de_xe: co_cho_de_xe !== undefined ? !!co_cho_de_xe : true,
      co_thang_may: !!co_thang_may, co_ban_cong: !!co_ban_cong,
      da_noi_that: !!da_noi_that,
      trang_thai: trangThai,         
      la_tin_noi_bat: isNoiBat,      
      ngay_het_han: formattedDate
    };

    TinDang.create(newTin, (err, result) => {
      if (err) return res.status(500).json({ success: false, message: "Lỗi server", error: err.message });
      
      // Thay đổi thông báo hiển thị trên App
      const successMessage = trangThai === 'da_duyet' 
        ? "Đăng tin thành công. Tin của bạn đã được TỰ ĐỘNG DUYỆT và có thời hạn 30 ngày!"
        : "Đăng tin thành công. Tin của bạn đang chờ Admin duyệt (Thời hạn 30 ngày).";
        
      res.status(201).json({ success: true, message: successMessage, data: result });
    });
  });
};

// Cập nhật tin (có hỗ trợ xóa ảnh cũ)
exports.update = (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) return res.status(400).json({ success: false, message: "ID không hợp lệ" });

  const { images_to_delete, nguoi_dung_id } = req.body;
  if (images_to_delete && Array.isArray(images_to_delete) && images_to_delete.length > 0) {
    db.query('DELETE FROM anh_tin_dang WHERE id IN (?)', [images_to_delete], () => {});
  }

  const userId = nguoi_dung_id || req.user?.id;
  const checkVipSql = `
    SELECT gv.la_tin_noi_bat 
    FROM goi_da_mua gd 
    JOIN goi_dich_vu gv ON gd.goi_id = gv.id 
    WHERE gd.nguoi_dung_id = ? 
      AND gd.trang_thai = 'hoat_dong' 
      AND gd.ngay_ket_thuc >= NOW()
    ORDER BY gv.gia DESC
    LIMIT 1
  `;

  db.query(checkVipSql, [userId], (errVip, vipResult) => {
    let trangThai = 'cho_duyet'; 
    let isNoiBat = 0;
    
    if (!errVip && vipResult && vipResult.length > 0) {
      trangThai = 'da_duyet'; 
      isNoiBat = vipResult[0].la_tin_noi_bat ? 1 : 0;
    }

    const updateData = {
      ...req.body,
      trang_thai: trangThai,
      la_tin_noi_bat: isNoiBat,
      ngay_cap_nhat: new Date()
    };
    delete updateData.images_to_delete;

    TinDang.update(updateData, id, (err) => {
      if (err) return res.status(500).json({ success: false, message: "Lỗi server", error: err.message });
      res.status(200).json({ 
        success: true, 
        message: trangThai === 'da_duyet' ? "Cập nhật thành công. Tin tiếp tục được hiển thị!" : "Cập nhật thành công. Chờ admin duyệt lại.",
      });
    });
  });
};

// Xóa tin (Ẩn tin)
exports.delete = (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) return res.status(400).json({ success: false, message: "ID không hợp lệ" });

  TinDang.delete(id, (err, result) => {
    if (err) {
      if (err.message?.includes("Không tìm thấy")) {
        return res.status(404).json({ success: false, message: err.message });
      }
      return res.status(500).json({ success: false, message: "Lỗi server", error: err.message });
    }
    res.status(200).json({ success: true, message: result.message });
  });
};

exports.getHomeListings = (req, res) => {
  const limit = parseInt(req.query.limit) || 20;
  TinDang.getForHome(limit, (err, data) => {
    if (err) return res.status(500).json({ success: false, message: "Lỗi server khi lấy tin trang chủ" });
    res.status(200).json({ success: true, data });
  });
};

exports.getApprovedListings = (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 20;
  
  const filters = {
    tinh_id: req.query.tinh_id,
    quan_huyen_id: req.query.quan_huyen_id,
    min_gia: req.query.min_gia,
    max_gia: req.query.max_gia,
    min_dt: req.query.min_dt,
    max_dt: req.query.max_dt,
    keyword: req.query.keyword,
    da_noi_that: req.query.da_noi_that,
    co_may_lanh: req.query.co_may_lanh,
    co_may_nong_lanh: req.query.co_may_nong_lanh,
    co_giuong: req.query.co_giuong,
    co_tu_quan_ao: req.query.co_tu_quan_ao,
    co_ban_ghe: req.query.co_ban_ghe,
    co_tu_lanh: req.query.co_tu_lanh,
    co_may_giat: req.query.co_may_giat,
    co_wifi: req.query.co_wifi,
    co_thang_may: req.query.co_thang_may,
    co_ban_cong: req.query.co_ban_cong,
    co_cho_de_xe: req.query.co_cho_de_xe,
  };

  TinDang.getApprovedListings(filters, page, limit, (err, data) => {
    if (err) return res.status(500).json({ success: false, message: "Lỗi server khi lấy danh sách tin", error: err.message });
    
    TinDang.countApproved(filters, (errCount, total) => {
      if (errCount) total = 0;
      res.status(200).json({
        success: true,
        message: "Lấy danh sách tin thành công",
        data,
        pagination: {
          total, page, limit,
          totalPages: Math.ceil(total / limit),
          hasNextPage: page * limit < total,
          hasPrevPage: page > 1,
        },
        filters: { tinh_id: filters.tinh_id, quan_huyen_id: filters.quan_huyen_id, keyword: filters.keyword }
      });
    });
  });
};

exports.incrementView = (req, res) => {
  const tinDangId = req.params.id;
  if (!tinDangId || isNaN(parseInt(tinDangId))) {
    return res.status(400).json({ success: false, message: 'ID tin đăng không hợp lệ' });
  }

  TinDang.incrementView(tinDangId, (err, result) => {
    if (err) {
      console.error('Lỗi increment view:', err);
      return res.status(500).json({ success: false, message: 'Lỗi server khi tăng lượt xem' });
    }
    res.json({ success: true, message: result.message, data: { tinDangId: parseInt(tinDangId), action: 'view_incremented' } });
  });
};

exports.hideListing = (req, res) => {
  const id = parseInt(req.params.id);
  
  if (isNaN(id)) {
    return res.status(400).json({ 
      success: false, 
      message: "ID tin đăng không hợp lệ" 
    });
  }

  // ✅ Chỉ UPDATE trang_thai, không DELETE row
  const sql = "UPDATE tin_dang SET trang_thai = 'tam_an', ngay_cap_nhat = ? WHERE id = ?";
  const params = [new Date(), id];
  
  db.query(sql, params, (err, result) => {
    if (err) {
      console.error('Lỗi soft delete (admin):', err);
      return res.status(500).json({ 
        success: false, 
        message: "Lỗi server khi ẩn tin", 
        error: err.message 
      });
    }
    
    if (result.affectedRows === 0) {
      return res.status(404).json({ 
        success: false, 
        message: "Không tìm thấy tin để ẩn" 
      });
    }
    
    // ✅ Trả về thông tin tin vừa ẩn
    res.status(200).json({ 
      success: true, 
      message: "Đã ẩn tin thành công",
      data: {
        id,
        trang_thai: 'tam_an',
        action: 'soft_deleted_by_admin'
      }
    });
  });
};

/**
 * ✅ ADMIN RESTORE: Khôi phục tin từ 'tam_an' về 'cho_duyet'
 */
exports.restoreListing = (req, res) => {
  const id = parseInt(req.params.id);
  
  if (isNaN(id)) {
    return res.status(400).json({ 
      success: false, 
      message: "ID tin đăng không hợp lệ" 
    });
  }

  const sql = "UPDATE tin_dang SET trang_thai = 'cho_duyet', ngay_cap_nhat = ? WHERE id = ?";
  const params = [new Date(), id];
  
  db.query(sql, params, (err, result) => {
    if (err) {
      console.error('Lỗi restore (admin):', err);
      return res.status(500).json({ 
        success: false, 
        message: "Lỗi server khi khôi phục tin", 
        error: err.message 
      });
    }
    
    if (result.affectedRows === 0) {
      return res.status(404).json({ 
        success: false, 
        message: "Không tìm thấy tin để khôi phục" 
      });
    }
    
    res.status(200).json({ 
      success: true, 
      message: "Đã khôi phục tin. Tin đang chờ admin duyệt lại.",
      data: {
        id,
        trang_thai: 'cho_duyet',
        action: 'restored_by_admin'
      }
    });
  });
};

/**
 * ✅ ADMIN HARD DELETE: Xóa vĩnh viễn (chỉ dùng khi thực sự cần)
 */
exports.hardDeleteListing = (req, res) => {
  const id = parseInt(req.params.id);
  
  if (isNaN(id)) {
    return res.status(400).json({ 
      success: false, 
      message: "ID tin đăng không hợp lệ" 
    });
  }

  // Bước 1: Xóa ảnh liên quan
  db.query('DELETE FROM anh_tin_dang WHERE tin_dang_id = ?', [id], (errImg) => {
    if (errImg) console.error('Lỗi xóa ảnh (admin hard delete):', errImg);
    
    // Bước 2: Xóa tin chính
    db.query('DELETE FROM tin_dang WHERE id = ?', [id], (err, result) => {
      if (err) {
        console.error('Lỗi hard delete (admin):', err);
        return res.status(500).json({ 
          success: false, 
          message: "Lỗi server khi xóa vĩnh viễn tin", 
          error: err.message 
        });
      }
      
      if (result.affectedRows === 0) {
        return res.status(404).json({ 
          success: false, 
          message: "Không tìm thấy tin để xóa" 
        });
      }
      
      res.status(200).json({ 
        success: true, 
        message: "Đã xóa tin vĩnh viễn",
        data: {
          id,
          action: 'hard_deleted_by_admin'
        }
      });
    });
  });
};

exports.extend = (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) return res.status(400).json({ success: false, message: "ID không hợp lệ" });

  const userId = req.body.nguoi_dung_id || req.user?.id;

  const checkVipSql = `
    SELECT gv.la_tin_noi_bat 
    FROM goi_da_mua gd 
    JOIN goi_dich_vu gv ON gd.goi_id = gv.id 
    WHERE gd.nguoi_dung_id = ? 
      AND gd.trang_thai = 'hoat_dong' 
      AND gd.ngay_ket_thuc >= NOW()
    ORDER BY gv.gia DESC
    LIMIT 1
  `;

  db.query(checkVipSql, [userId], (errVip, vipResult) => {
    let trangThai = 'cho_duyet'; 
    let isNoiBat = 0; 
    
    if (vipResult && vipResult.length > 0) {
      trangThai = 'da_duyet'; 
      isNoiBat = vipResult[0].la_tin_noi_bat ? 1 : 0;
    }

    // ✅ TÍNH NGÀY HẾT HẠN MỚI
    const ngayHetHanMoi = new Date();
    ngayHetHanMoi.setDate(ngayHetHanMoi.getDate() + 30);
    
    // ✅ CHUYỂN NGÀY VỀ ĐÚNG FORMAT CỦA MYSQL: YYYY-MM-DD HH:mm:ss
    const formattedDate = ngayHetHanMoi.toISOString().slice(0, 19).replace('T', ' ');

    const updateSql = `
      UPDATE tin_dang 
      SET trang_thai = ?, la_tin_noi_bat = ?, ngay_het_han = ?, ngay_cap_nhat = NOW() 
      WHERE id = ? AND nguoi_dung_id = ?
    `;

    db.query(updateSql, [trangThai, isNoiBat, formattedDate, id, userId], (err, result) => {
      if (err) return res.status(500).json({ success: false, message: "Lỗi lưu Database", error: err.message });
      if (result.affectedRows === 0) return res.status(404).json({ success: false, message: "Không tìm thấy tin đăng." });
      
      const msg = trangThai === 'da_duyet' 
        ? "Gia hạn thành công thêm 30 ngày. Tin tiếp tục hiển thị!" 
        : "Gia hạn thành công 30 ngày. Tin đang chờ admin duyệt lại.";
      res.status(200).json({ success: true, message: msg });
    });
  });
};

exports.adminQuickUpdate = (req, res) => {
    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ success: false, message: "ID không hợp lệ" });

    const { trang_thai, la_tin_noi_bat } = req.body;
    
    let sql = "UPDATE tin_dang SET ngay_cap_nhat = NOW()";
    const params = [];

    if (trang_thai !== undefined) {
        sql += ", trang_thai = ?";
        params.push(trang_thai);
    }
    if (la_tin_noi_bat !== undefined) {
        sql += ", la_tin_noi_bat = ?";
        params.push(la_tin_noi_bat === true || la_tin_noi_bat === 1 ? 1 : 0);
    }

    sql += " WHERE id = ?";
    params.push(id);

    db.query(sql, params, (err, result) => {
        if (err) return res.status(500).json({ success: false, message: "Lỗi database", error: err.message });
        if (result.affectedRows === 0) return res.status(404).json({ success: false, message: "Không tìm thấy tin đăng" });
        
        res.status(200).json({ success: true, message: "Cập nhật thành công" });
    });
};

exports.incrementContact = (req, res) => {
  const tinDangId = req.params.id;
  if (!tinDangId || isNaN(parseInt(tinDangId))) {
    return res.status(400).json({ success: false, message: 'ID tin đăng không hợp lệ' });
  }

  TinDang.incrementContact(tinDangId, (err, result) => {
    if (err) {
      console.error('Lỗi increment contact:', err);
      return res.status(500).json({ success: false, message: 'Lỗi server khi tăng lượt liên hệ' });
    }
    res.json({ 
      success: true, 
      message: result.message, 
      data: { tinDangId: parseInt(tinDangId), action: 'contact_incremented' } 
    });
  });
};