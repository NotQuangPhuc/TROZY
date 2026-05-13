const db = require("../common/db");

const AnhTinDang = function(data) {
  this.id = data.id;
  this.tin_dang_id = data.tin_dang_id;
  this.duong_dan_anh = data.duong_dan_anh;
  this.thu_tu = data.thu_tu;
  this.la_anh_dai_dien = data.la_anh_dai_dien;
};

// Lấy tất cả ảnh của một tin đăng, sắp xếp theo thứ tự
AnhTinDang.getByTinDangId = (tinDangId, callback) => {
  const sql = "SELECT * FROM anh_tin_dang WHERE tin_dang_id = ? ORDER BY thu_tu ASC, id ASC";
  db.query(sql, [tinDangId], (err, result) => {
    if (err) return callback(err, null);
    callback(null, result);
  });
};

// Lấy ảnh theo ID
AnhTinDang.getById = (id, callback) => {
  const sql = "SELECT * FROM anh_tin_dang WHERE id = ?";
  db.query(sql, [id], (err, result) => {
    if (err) return callback(err, null);
    callback(null, result[0] || null);
  });
};

// Thêm ảnh mới
AnhTinDang.create = (data, callback) => {
  const sql = "INSERT INTO anh_tin_dang SET ?";
  db.query(sql, data, (err, res) => {
    if (err) return callback(err, null);
    callback(null, { id: res.insertId, ...data });
  });
};

// Thêm nhiều ảnh cùng lúc (hỗ trợ upload multiple)
AnhTinDang.createMany = (images, callback) => {
  if (!Array.isArray(images) || images.length === 0) {
    return callback(null, []);
  }
  
  const sql = "INSERT INTO anh_tin_dang (tin_dang_id, duong_dan_anh, thu_tu, la_anh_dai_dien) VALUES ?";
  const values = images.map((img, index) => [
    img.tin_dang_id,
    img.duong_dan_anh,
    img.thu_tu !== undefined ? img.thu_tu : index,
    img.la_anh_dai_dien || false
  ]);

  db.query(sql, [values], (err, res) => {
    if (err) return callback(err, null);
    callback(null, images.map((img, i) => ({ id: res.insertId + i, ...img })));
  });
};

// Cập nhật thông tin ảnh
AnhTinDang.update = (data, id, callback) => {
  const allowedFields = ['duong_dan_anh', 'thu_tu', 'la_anh_dai_dien'];
  const filteredData = {};
  
  allowedFields.forEach(field => {
    if (data[field] !== undefined) filteredData[field] = data[field];
  });

  if (Object.keys(filteredData).length === 0) {
    return callback(new Error("Không có trường hợp lệ để cập nhật"), null);
  }

  const sql = "UPDATE anh_tin_dang SET ? WHERE id = ?";
  db.query(sql, [filteredData, id], (err, res) => {
    if (err) return callback(err, null);
    if (res.affectedRows === 0) return callback({ message: "Không tìm thấy ảnh" }, null);
    callback(null, { message: "Cập nhật thành công" });
  });
};

// Xóa ảnh theo ID
AnhTinDang.delete = (id, callback) => {
  const sql = "DELETE FROM anh_tin_dang WHERE id = ?";
  db.query(sql, [id], (err, res) => {
    if (err) return callback(err, null);
    if (res.affectedRows === 0) return callback({ message: "Không tìm thấy ảnh" }, null);
    callback(null, { message: "Đã xóa ảnh thành công" });
  });
};

// Xóa tất cả ảnh của một tin đăng (dùng khi xóa tin hoặc upload lại toàn bộ)
AnhTinDang.deleteByTinDangId = (tinDangId, callback) => {
  const sql = "DELETE FROM anh_tin_dang WHERE tin_dang_id = ?";
  db.query(sql, [tinDangId], (err, res) => {
    if (err) return callback(err, null);
    callback(null, { message: `Đã xóa ${res.affectedRows} ảnh`, affectedRows: res.affectedRows });
  });
};

// Đặt ảnh đại diện cho tin đăng (tự động unset các ảnh khác cùng tin)
AnhTinDang.setRepresentative = (tinDangId, imageId, callback) => {
  db.getConnection((err, connection) => {
    if (err) return callback(err, null);
    
    connection.beginTransaction(err => {
      if (err) {
        connection.release();
        return callback(err, null);
      }

      // Bước 1: Unset tất cả ảnh đại diện của tin này
      const sql1 = "UPDATE anh_tin_dang SET la_anh_dai_dien = FALSE WHERE tin_dang_id = ?";
      connection.query(sql1, [tinDangId], err => {
        if (err) return connection.rollback(() => { connection.release(); callback(err, null); });

        // Bước 2: Set ảnh mới làm đại diện
        const sql2 = "UPDATE anh_tin_dang SET la_anh_dai_dien = TRUE WHERE id = ? AND tin_dang_id = ?";
        connection.query(sql2, [imageId, tinDangId], err => {
          if (err) return connection.rollback(() => { connection.release(); callback(err, null); });
          
          connection.commit(err => {
            connection.release();
            if (err) return callback(err, null);
            callback(null, { message: "Đã cập nhật ảnh đại diện" });
          });
        });
      });
    });
  });
};

// Cập nhật thứ tự nhiều ảnh (dùng cho drag-drop sort)
AnhTinDang.updateOrder = (tinDangId, imageOrders, callback) => {
  // imageOrders: [{ id: 1, thu_tu: 0 }, { id: 2, thu_tu: 1 }, ...]
  if (!Array.isArray(imageOrders) || imageOrders.length === 0) {
    return callback(null, { message: "Không có dữ liệu để cập nhật" });
  }

  db.getConnection((err, connection) => {
    if (err) return callback(err, null);
    
    connection.beginTransaction(err => {
      if (err) {
        connection.release();
        return callback(err, null);
      }

      const updatePromises = imageOrders.map(item => 
        new Promise((resolve, reject) => {
          const sql = "UPDATE anh_tin_dang SET thu_tu = ? WHERE id = ? AND tin_dang_id = ?";
          connection.query(sql, [item.thu_tu, item.id, tinDangId], (err) => {
            err ? reject(err) : resolve();
          });
        })
      );

      Promise.all(updatePromises)
        .then(() => {
          connection.commit(err => {
            connection.release();
            if (err) return callback(err, null);
            callback(null, { message: "Đã cập nhật thứ tự ảnh" });
          });
        })
        .catch(err => {
          connection.rollback(() => { connection.release(); callback(err, null); });
        });
    });
  });
};

module.exports = AnhTinDang;