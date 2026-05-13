import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { Button } from 'primereact/button';
import { Tag } from 'primereact/tag';
import { Toast } from 'primereact/toast';
import { Dialog } from 'primereact/dialog';
import { Image } from 'primereact/image';
import { Divider } from 'primereact/divider';
import { ConfirmDialog } from 'primereact/confirmdialog';
import { Calendar } from 'primereact/calendar';
import { Chip } from 'primereact/chip';
import { Carousel } from 'primereact/carousel';
import '@fortawesome/fontawesome-free/css/all.min.css';

const API_BASE = 'http://localhost:3000/api';

const getImageUrl = (path) => {
  if (!path) return null;
  if (path.startsWith('http')) return path;
  return `${API_BASE.replace('/api', '')}${path}`;
};

const DEFAULT_AVATAR = 'https://ui-avatars.com/api/?name=U&background=0D8ABC&color=fff&size=128';

const QuanLyTinDang = () => {
    const [posts, setPosts] = useState([]);
    const [loading, setLoading] = useState(false);
    const [selectedPost, setSelectedPost] = useState(null);
    const [postImages, setPostImages] = useState([]);
    const [detailDialog, setDetailDialog] = useState(false);
    const [extendDialog, setExtendDialog] = useState(false);
    const [newExpiration, setNewExpiration] = useState(null);
    
    // ✅ STATE CHO CONFIRM DIALOG (DECLARATIVE)
    const [deleteConfirm, setDeleteConfirm] = useState({ visible: false, post: null });
    const [deleteImageConfirm, setDeleteImageConfirm] = useState({ visible: false, tinDangId: null, imageId: null });

    const [lastUpdate, setLastUpdate] = useState('');
    const toast = useRef(null);

    useEffect(() => {
        fetchPosts();
        setLastUpdate(new Date().toLocaleTimeString('vi-VN'));
    }, []);

    const fetchPosts = async () => {
        setLoading(true);
        try {
            const response = await axios.get(`${API_BASE}/listings/home`);
            if (response.data.success) {
                const formatted = response.data.data.map(item => ({
                    ...item,
                    gia: parseFloat(item.gia),
                    dien_tich: parseFloat(item.dien_tich),
                    la_tin_noi_bat: !!item.la_tin_noi_bat,
                    co_video: !!item.co_video,
                    da_xac_thuc: !!item.da_xac_thuc,
                    ngay_dang: item.ngay_dang ? new Date(item.ngay_dang).toLocaleDateString('vi-VN') : '-',
                    ngay_het_han: item.ngay_het_han ? new Date(item.ngay_het_han).toLocaleDateString('vi-VN') : 'Chưa đặt'
                }));
                setPosts(formatted);
            }
        } catch (error) {
            toast.current.show({ severity: 'error', summary: 'Lỗi', detail: 'Không thể tải danh sách tin' });
        } finally {
            setLoading(false);
        }
    };

    const fetchPostDetail = async (postId) => {
        try {
            const detailRes = await axios.get(`${API_BASE}/tin-dang/${postId}?skip_view_count=true`);
            if (detailRes.data.success) {
                const detail = detailRes.data.data;
                setSelectedPost({
                    ...detail,
                    gia: parseFloat(detail.gia),
                    dien_tich: parseFloat(detail.dien_tich),
                    la_tin_noi_bat: !!detail.la_tin_noi_bat,
                    ngay_dang: detail.ngay_dang ? new Date(detail.ngay_dang).toLocaleString('vi-VN') : '-',
                    ngay_het_han: detail.ngay_het_han ? new Date(detail.ngay_het_han).toLocaleDateString('vi-VN') : 'Chưa đặt'
                });
            }
            try {
                const imagesRes = await axios.get(`${API_BASE}/anh-tin-dang/${postId}/anh`);
                if (imagesRes.data.success) {
                    setPostImages(imagesRes.data.data);
                }
            } catch (imgError) {
                console.warn('Không tải được ảnh:', imgError);
                setPostImages([]);
            }
        } catch (error) {
            console.error('Lỗi fetchPostDetail:', error);
            toast.current.show({ severity: 'error', summary: 'Lỗi', detail: error.response?.data?.message || 'Không thể tải chi tiết tin' });
        }
    };

    const handleUpdateStatus = async (id, newStatus) => {
        try {
            await axios.put(`${API_BASE}/admin/tin-dang/${id}/quick-update`, { trang_thai: newStatus });
            toast.current.show({ severity: 'success', summary: 'Thành công', detail: `Đã chuyển trạng thái: ${getStatusLabel(newStatus)}` });
            fetchPosts();
            if (selectedPost?.id === id) fetchPostDetail(id);
        } catch (error) {
            toast.current.show({ severity: 'error', summary: 'Lỗi', detail: error.response?.data?.message || 'Cập nhật thất bại' });
        }
    };

    const handleToggleFeatured = async (id, currentFeatured) => {
        try {
            await axios.put(`${API_BASE}/admin/tin-dang/${id}/quick-update`, { la_tin_noi_bat: !currentFeatured });
            toast.current.show({ severity: 'success', summary: 'Thành công', detail: !currentFeatured ? 'Đã đánh dấu nổi bật' : 'Đã bỏ đánh dấu nổi bật' });
            fetchPosts();
            if (selectedPost?.id === id) fetchPostDetail(id);
        } catch (error) {
            toast.current.show({ severity: 'error', summary: 'Lỗi', detail: 'Thao tác thất bại' });
        }
    };

    const openExtendDialog = (post) => {
        setSelectedPost(post);
        const defaultDate = post.ngay_het_han && post.ngay_het_han !== 'Chưa đặt' 
            ? new Date(post.ngay_het_han.split('/').reverse().join('-')) 
            : new Date();
        defaultDate.setDate(defaultDate.getDate() + 30);
        setNewExpiration(defaultDate);
        setExtendDialog(true);
    };

    const handleExtendPost = async () => {
        if (!selectedPost || !newExpiration) return;
        try {
            const formattedDate = newExpiration.toISOString().split('T')[0];
            await axios.put(`${API_BASE}/tin-dang/${selectedPost.id}`, { ngay_het_han: formattedDate });
            toast.current.show({ severity: 'success', summary: 'Thành công', detail: `Đã gia hạn đến ${newExpiration.toLocaleDateString('vi-VN')}` });
            setExtendDialog(false);
            fetchPosts();
            fetchPostDetail(selectedPost.id);
        } catch (error) {
            toast.current.show({ severity: 'error', summary: 'Lỗi', detail: 'Gia hạn thất bại' });
        }
    };

    // ✅ XÓA TIN - DECLARATIVE VERSION
    const confirmDelete = (post) => {
        setDeleteConfirm({ visible: true, post });
    };

    const handleDeleteConfirmed = async () => {
        if (!deleteConfirm.post) return;
        
        try {
            // ✅ GỌI ENDPOINT ADMIN: Soft delete (chuyển sang tam_an)
            const response = await axios.delete(`${API_BASE}/admin/tin-dang/${deleteConfirm.post.id}`);
            
            if (response.data.success) {
                toast.current.show({ 
                    severity: 'success', 
                    summary: 'Thành công', 
                    detail: 'Đã ẩn tin (trạng thái: tam_an)' // ✅ Text rõ ràng
                });
                fetchPosts(); // Refresh list
                if (detailDialog) setDetailDialog(false);
            } else {
                toast.current.show({ 
                    severity: 'error', 
                    summary: 'Lỗi', 
                    detail: response.data.message || 'Không thể ẩn tin' 
                });
            }
        } catch (error) {
            console.error('Lỗi admin soft delete:', error);
            toast.current.show({ 
                severity: 'error', 
                summary: 'Lỗi', 
                detail: error.response?.data?.message || 'Không thể kết nối đến server' 
            });
        } finally {
            setDeleteConfirm({ visible: false, post: null });
        }
    };

    // ✅ XÓA ẢNH - DECLARATIVE VERSION
    const confirmDeleteImage = (tinDangId, imageId) => {
        setDeleteImageConfirm({ visible: true, tinDangId, imageId });
    };

    const handleDeleteImageConfirmed = async () => {
        if (!deleteImageConfirm.tinDangId || !deleteImageConfirm.imageId) return;
        try {
            await axios.delete(`${API_BASE}/anh-tin-dang/${deleteImageConfirm.imageId}`);
            toast.current.show({ severity: 'success', summary: 'Thành công', detail: 'Đã xóa ảnh' });
            fetchPostDetail(deleteImageConfirm.tinDangId);
        } catch (error) {
            toast.current.show({ severity: 'error', summary: 'Lỗi', detail: 'Xóa ảnh thất bại' });
        } finally {
            setDeleteImageConfirm({ visible: false, tinDangId: null, imageId: null });
        }
    };

    const handleSetRepresentative = async (tinDangId, imageId) => {
        try {
            await axios.put(`${API_BASE}/tin-dang/${tinDangId}/anh/${imageId}/set-representative`);
            toast.current.show({ severity: 'success', summary: 'Thành công', detail: 'Đã cập nhật ảnh đại diện' });
            fetchPostDetail(tinDangId);
        } catch (error) {
            toast.current.show({ severity: 'error', summary: 'Lỗi', detail: 'Cập nhật ảnh thất bại' });
        }
    };

    const getStatusLabel = (status) => ({
        cho_duyet: 'Chờ duyệt', 
        da_duyet: 'Đã đăng', 
        tam_an: 'Đang ẩn',  // ✅ Hiển thị rõ cho admin
        da_cho_thue: 'Đã cho thuê', 
        het_han: 'Hết hạn'
    }[status] || 'Không rõ');

    const getStatusSeverity = (status) => ({
        cho_duyet: 'warning', 
        da_duyet: 'success', 
        tam_an: 'secondary',  // ✅ Màu xám cho tin ẩn
        da_cho_thue: 'info', 
        het_han: 'secondary'
    }[status] || 'secondary');

    const statusBodyTemplate = (rowData) => (
        <Tag value={getStatusLabel(rowData.trang_thai)} severity={getStatusSeverity(rowData.trang_thai)} rounded />
    );

    const priceBodyTemplate = (rowData) => {
        const unit = rowData.don_vi_gia === 'trieu' ? 'Tr' : rowData.don_vi_gia === 'ty' ? 'Tỷ' : '';
        return <span className="font-bold text-green-600">{rowData.gia?.toLocaleString()} {unit}/tháng</span>;
    };

    const actionBodyTemplate = (rowData) => (
        <div className="flex flex-wrap gap-1">
            <Button icon="pi pi-eye" className="p-button-rounded p-button-info p-button-text p-button-sm"
                onClick={() => { fetchPostDetail(rowData.id); setDetailDialog(true); }} tooltip="Xem chi tiết" />
            
            {/* Duyệt tin */}
            {rowData.trang_thai !== 'da_duyet' && rowData.trang_thai !== 'tam_an' && (
                <Button icon="pi pi-check-circle" className="p-button-rounded p-button-success p-button-text p-button-sm"
                    onClick={() => handleUpdateStatus(rowData.id, 'da_duyet')} tooltip="Duyệt tin" />
            )}
            
            {/* Tạm ẩn / Khôi phục */}
            {rowData.trang_thai === 'da_duyet' && (
                <Button icon="pi pi-eye-slash" className="p-button-rounded p-button-warning p-button-text p-button-sm"
                    onClick={() => handleUpdateStatus(rowData.id, 'tam_an')} tooltip="Tạm ẩn" />
            )}
            
            {/* ✅ NÚT KHÔI PHỤC: Chỉ hiện khi tin đang bị ẩn */}
            {rowData.trang_thai === 'tam_an' && (
                <Button icon="pi pi-refresh" className="p-button-rounded p-button-help p-button-text p-button-sm"
                    onClick={async () => {
                        try {
                            await axios.put(`${API_BASE}/admin/tin-dang/${rowData.id}/restore`);
                            toast.current.show({ severity: 'success', summary: 'Thành công', detail: 'Đã khôi phục tin' });
                            fetchPosts();
                            if (selectedPost?.id === rowData.id) fetchPostDetail(rowData.id);
                        } catch (error) {
                            toast.current.show({ severity: 'error', summary: 'Lỗi', detail: 'Không thể khôi phục tin' });
                        }
                    }} 
                    tooltip="Khôi phục tin" />
            )}
            
            {/* Nổi bật */}
            <Button icon={`pi ${rowData.la_tin_noi_bat ? 'pi-star-fill' : 'pi-star'}`}
                className={`p-button-rounded p-button-text p-button-sm ${rowData.la_tin_noi_bat ? 'text-yellow-500' : 'text-500'}`}
                onClick={() => handleToggleFeatured(rowData.id, rowData.la_tin_noi_bat)}
                tooltip={rowData.la_tin_noi_bat ? 'Bỏ nổi bật' : 'Đánh dấu nổi bật'} />
            
            {/* Gia hạn */}
            <Button icon="pi pi-clock" className="p-button-rounded p-button-help p-button-text p-button-sm"
                onClick={() => openExtendDialog(rowData)} tooltip="Gia hạn tin" />
            
            {/* ✅ XÓA: Gọi admin soft delete */}
            <Button icon="pi pi-trash" className="p-button-rounded p-button-danger p-button-text p-button-sm"
                onClick={() => confirmDelete(rowData)} tooltip="Ẩn tin (soft delete)" />
        </div>
    );

    const imageBodyTemplate = (rowData) => {
        const imageUrl = rowData.anh_dai_dien 
            ? getImageUrl(rowData.anh_dai_dien) 
            : 'https://via.placeholder.com/60?text=No+Image';
        return (
            <Image src={imageUrl} width="60" height="60" className="border-round shadow-1 object-cover" 
                imageClassName="object-cover" alt={rowData.tieu_de} preview={!!rowData.anh_dai_dien} />
        );
    };

    const renderAmenities = (post) => {
        const amenities = [
            { key: 'co_may_lanh', label: 'Máy lạnh', icon: 'fa fa-snowflake' },
            { key: 'co_may_nong_lanh', label: 'Máy nóng lạnh', icon: 'fa fa-shower' },
            { key: 'co_giuong', label: 'Giường', icon: 'fa fa-bed' },
            { key: 'co_tu_quan_ao', label: 'Tủ quần áo', icon: 'fa fa-shirt' },
            { key: 'co_ban_ghe', label: 'Bàn ghế', icon: 'fa fa-couch' },
            { key: 'co_tu_lanh', label: 'Tủ lạnh', icon: 'fa fa-temperature-low' },
            { key: 'co_may_giat', label: 'Máy giặt', icon: 'fa fa-soap' },
            { key: 'co_wifi', label: 'Wifi', icon: 'fa fa-wifi' },
            { key: 'co_cho_de_xe', label: 'Chỗ để xe', icon: 'fa fa-motorcycle' },
            { key: 'co_thang_may', label: 'Thang máy', icon: 'fa fa-elevator' },
            { key: 'co_ban_cong', label: 'Ban công', icon: 'fa fa-building' },
            { key: 'da_noi_that', label: 'Full nội thất', icon: 'fa fa-house' },
        ];
        const active = amenities.filter(am => post[am.key]);
        if (active.length === 0) return <p className="text-500 italic">Không có tiện ích đặc biệt</p>;
        return (
            <div className="flex flex-wrap gap-2">
                {active.map(am => (
                    <Chip key={am.key} label={am.label} icon={am.icon} className="bg-blue-50 text-blue-700" />
                ))}
            </div>
        );
    };

    const renderImageGallery = (postId, images) => {
        if (!images || images.length === 0) {
            return (
                <div className="text-center py-4 text-500">
                    <i className="pi pi-image text-4xl mb-2 block"></i>
                    <p>Chưa có ảnh nào</p>
                </div>
            );
        }

        const itemTemplate = (imageData) => {
            if (!imageData) return null;
            return (
                <div className="relative w-full block" style={{ height: '400px', minWidth: '100%' }}>
                    <Image src={getImageUrl(imageData.duong_dan_anh)} preview alt={`Ảnh ${imageData.thu_tu + 1}`}
                        width="100%" style={{ display: 'block', width: '100%', height: '100%' }}
                        imageStyle={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '8px', display: 'block' }} />
                    <div className="absolute top-2 right-2 flex gap-2" style={{ zIndex: 10 }}>
                        {imageData.la_anh_dai_dien ? (
                            <Tag value="Ảnh bìa" severity="success" icon="pi pi-star" />
                        ) : (
                            <Button icon="pi pi-star" className="p-button-rounded p-button-sm p-button-warning"
                                onClick={() => handleSetRepresentative(postId, imageData.id)} tooltip="Đặt làm ảnh đại diện" />
                        )}
                        {/* ✅ SỬA: Gọi confirmDeleteImage thay vì handleDeleteImage */}
                        <Button icon="pi pi-trash" className="p-button-rounded p-button-sm p-button-danger"
                            onClick={() => confirmDeleteImage(postId, imageData.id)} tooltip="Xóa ảnh" />
                    </div>
                    <div className="absolute bottom-2 left-2" style={{ zIndex: 10 }}>
                        <Tag value={`Ảnh ${imageData.thu_tu + 1}`} severity="info" size="small" />
                    </div>
                </div>
            );
        };

        return (
            <div className="border-round overflow-hidden" style={{ width: '100%' }}>
                <Carousel value={images} itemTemplate={itemTemplate} numVisible={1} numScroll={1}
                    showIndicators={images.length > 1} showNavigators={images.length > 1} circular
                    className="mb-3 w-full" containerClassName="border-round" style={{ maxWidth: '100%' }}
                    pt={{ item: { style: { flex: '1 0 100%' } } }} />
                
                {images.length > 1 && (
                    <div className="flex flex-wrap gap-2 justify-center mt-2">
                        {images.map((img) => (
                            <div key={img.id}
                                className={`border-2 border-round cursor-pointer overflow-hidden ${img.la_anh_dai_dien ? 'border-primary' : 'border-transparent'}`}
                                onClick={() => { if (!img.la_anh_dai_dien) handleSetRepresentative(postId, img.id); }}
                                style={{ width: '80px', height: '60px', opacity: img.la_anh_dai_dien ? 1 : 0.7 }}>
                                <Image src={getImageUrl(img.duong_dan_anh)} width="80" height="60"
                                    className="object-cover" imageClassName="object-cover" alt={`Thumb`} preview />
                            </div>
                        ))}
                    </div>
                )}
            </div>
        );
    };

    const DetailDialog = () => (
        <Dialog header={
            <div className="flex justify-between align-items-center">
                <span>Chi tiết tin đăng #{selectedPost?.id}</span>
                <Tag value={getStatusLabel(selectedPost?.trang_thai)} severity={getStatusSeverity(selectedPost?.trang_thai)} />
            </div>
        } visible={detailDialog} style={{ width: '70vw', maxWidth: '1000px' }} onHide={() => setDetailDialog(false)} modal maximizable>
            {selectedPost && (
                <div className="p-fluid">
                    <div className="grid">
                        <div className="col-12 md:col-5">{renderImageGallery(selectedPost.id, postImages)}</div>
                        <div className="col-12 md:col-7">
                            <h3 className="text-primary font-bold mb-2">{selectedPost.tieu_de}</h3>
                            <p className="text-600 mb-3">
                                <i className="pi pi-map-marker mr-2 text-red-500"></i>
                                {selectedPost.dia_chi_chi_tiet}, {selectedPost.ten_quan}, {selectedPost.ten_tinh}
                            </p>
                            <div className="flex flex-wrap gap-3 mb-3">
                                <span className="font-bold text-2xl text-green-600">
                                    {selectedPost.gia?.toLocaleString()} {selectedPost.don_vi_gia === 'trieu' ? 'Triệu' : 'Tỷ'}/tháng
                                </span>
                                <Divider layout="vertical" />
                                <span className="font-bold text-xl text-blue-600">{selectedPost.dien_tich} m²</span>
                            </div>
                            <Divider />
                            <div className="grid text-sm">
                                <div className="col-6"><b>Đăng ngày:</b> {selectedPost.ngay_dang}</div>
                                <div className="col-6"><b>Hết hạn:</b> <span className={selectedPost.ngay_het_han === 'Chưa đặt' ? 'text-orange-500' : ''}>{selectedPost.ngay_het_han}</span></div>
                                <div className="col-6"><b>Lượt xem:</b> {selectedPost.luot_xem || 0}</div>
                                <div className="col-6"><b>Lượt lưu:</b> {selectedPost.luot_luu || 0}</div>
                                <div className="col-6"><b>Có video:</b> {selectedPost.co_video ? '✅' : '❌'}</div>
                                <div className="col-6"><b>Đã xác thực:</b> {selectedPost.da_xac_thuc ? '✅' : '❌'}</div>
                            </div>
                        </div>
                    </div>
                    <Divider align="left"><b>📝 Mô tả chi tiết</b></Divider>
                    <div className="line-height-3 bg-blue-50 p-3 border-round">
                        {selectedPost.mo_ta ? (
                            selectedPost.mo_ta.split('*').map((item, index) => {
                                const text = item.trim();
                                if (!text) return null;
                                if (index === 0) return <div key={index} className="mb-2 white-space-pre-wrap">{text}</div>;
                                return (
                                    <div key={index} className="flex mb-2 white-space-pre-wrap">
                                        <span className="mr-2 text-primary font-bold">•</span><span>{text}</span>
                                    </div>
                                );
                            })
                        ) : <span className="text-500 italic">Không có mô tả</span>}
                    </div>
                    <Divider align="left"><b>🛋️ Tiện ích & Cơ sở vật chất</b></Divider>
                    {renderAmenities(selectedPost)}
                    <Divider align="left"><b>👤 Thông tin liên hệ</b></Divider>
                    <div className="flex align-items-center gap-4 p-4 bg-gray-50 border-round">
                        <Image src={selectedPost.avatar_nguoi_dung ? getImageUrl(selectedPost.avatar_nguoi_dung) : DEFAULT_AVATAR} 
                            width="80" height="80" className="border-circle shadow-2" imageClassName="border-circle object-cover"
                            alt={selectedPost.ho_ten || 'Avatar'} preview={!!selectedPost.avatar_nguoi_dung} />
                        <div className="flex-1">
                            <div className="flex align-items-center gap-2 mb-2">
                                <p className="m-0 font-bold text-xl">{selectedPost.ho_ten || 'Người dùng'}</p>
                                {selectedPost.vai_tro && (
                                    <Tag value={selectedPost.vai_tro === 'chu_nha' ? 'Chủ nhà' : 'Người thuê'} 
                                        severity={selectedPost.vai_tro === 'chu_nha' ? 'success' : 'info'} size="small" />
                                )}
                                {selectedPost.da_xac_thuc && <Tag value="Đã xác thực" severity="success" size="small" icon="pi pi-check" />}
                            </div>
                            <div className="flex flex-column gap-2">
                                {selectedPost.so_dien_thoai && (
                                    <p className="m-0 text-primary">
                                        <i className="pi pi-phone mr-2"></i>
                                        <a href={`tel:${selectedPost.so_dien_thoai}`} className="no-underline">{selectedPost.so_dien_thoai}</a>
                                    </p>
                                )}
                                {selectedPost.email && (
                                    <p className="m-0 text-500">
                                        <i className="pi pi-envelope mr-2"></i>
                                        <a href={`mailto:${selectedPost.email}`} className="no-underline text-500">{selectedPost.email}</a>
                                    </p>
                                )}
                                {selectedPost.ngay_tao && (
                                    <p className="m-0 text-400 text-sm">
                                        <i className="pi pi-calendar mr-2"></i>
                                        Tham gia: {new Date(selectedPost.ngay_tao).toLocaleDateString('vi-VN')}
                                    </p>
                                )}
                            </div>
                        </div>
                        <div className="flex flex-column gap-2">
                            {selectedPost.so_dien_thoai && (
                                <Button icon="pi pi-phone" label="Gọi" className="p-button-success p-button-sm" 
                                    onClick={() => window.open(`tel:${selectedPost.so_dien_thoai}`, '_self')} />
                            )}
                            {selectedPost.email && (
                                <Button icon="pi pi-envelope" label="Email" className="p-button-help p-button-sm" 
                                    onClick={() => window.open(`mailto:${selectedPost.email}`, '_blank')} />
                            )}
                        </div>
                    </div>
                    <Divider />
                    <div className="flex flex-wrap justify-content-end gap-2">
                        <Button label="Đóng" icon="pi pi-times" className="p-button-secondary" onClick={() => setDetailDialog(false)} />
                        {selectedPost.trang_thai !== 'da_duyet' && (
                            <Button label="Duyệt tin" icon="pi pi-check" className="p-button-success"
                                onClick={() => handleUpdateStatus(selectedPost.id, 'da_duyet')} />
                        )}
                        {selectedPost.trang_thai === 'da_duyet' && (
                            <Button label={selectedPost.la_tin_noi_bat ? "Bỏ nổi bật" : "Đánh dấu nổi bật"} 
                                icon={`pi ${selectedPost.la_tin_noi_bat ? 'pi-star' : 'pi-star-fill'}`} 
                                className={selectedPost.la_tin_noi_bat ? "p-button-secondary" : "p-button-warning"} 
                                onClick={() => handleToggleFeatured(selectedPost.id, selectedPost.la_tin_noi_bat)} />
                        )}
                        <Button label="Gia hạn" icon="pi pi-clock" className="p-button-help" onClick={() => openExtendDialog(selectedPost)} />
                        <Button label="Xóa tin" icon="pi pi-trash" className="p-button-danger" onClick={() => confirmDelete(selectedPost)} />
                    </div>
                </div>
            )}
        </Dialog>
    );

    const ExtendDialog = () => (
        <Dialog header="Gia hạn tin đăng" visible={extendDialog} style={{ width: '400px' }} onHide={() => setExtendDialog(false)} modal>
            <div className="p-fluid">
                <p className="mb-3"><b>Tin:</b> {selectedPost?.tieu_de}<br/><b>Hết hạn hiện tại:</b> {selectedPost?.ngay_het_han}</p>
                <label className="font-bold mb-2 block">Chọn ngày hết hạn mới:</label>
                <Calendar value={newExpiration} onChange={(e) => setNewExpiration(e.value)} minDate={new Date()} 
                    showIcon className="w-full" dateFormat="dd/mm/yy" />
                <div className="flex justify-content-end gap-2 mt-4">
                    <Button label="Hủy" className="p-button-secondary" onClick={() => setExtendDialog(false)} />
                    <Button label="Xác nhận gia hạn" className="p-button-success" onClick={handleExtendPost} />
                </div>
            </div>
        </Dialog>
    );

    return (
        <div className="card shadow-2 border-round p-4">
            <Toast ref={toast} position="top-right" />
            
            {/* ✅ CONFIRM DIALOG MẶC ĐỊNH (nếu có dùng nơi khác) */}
            <ConfirmDialog />
            
            {/* ✅ DECLARATIVE CONFIRM DIALOG CHO XÓA TIN */}
            <ConfirmDialog 
                visible={deleteConfirm.visible}
                message={`Bạn có chắc muốn xóa tin "${deleteConfirm.post?.tieu_de}"?`}
                header="Xác nhận xóa"
                icon="pi pi-exclamation-triangle"
                acceptClassName="p-button-danger"
                onHide={() => setDeleteConfirm({ visible: false, post: null })}
                accept={handleDeleteConfirmed}
                reject={() => setDeleteConfirm({ visible: false, post: null })}
            />
            
            {/* ✅ DECLARATIVE CONFIRM DIALOG CHO XÓA ẢNH */}
            <ConfirmDialog 
                visible={deleteImageConfirm.visible}
                message="Bạn có chắc muốn xóa ảnh này?"
                header="Xác nhận xóa ảnh"
                icon="pi pi-exclamation-triangle"
                acceptClassName="p-button-danger"
                onHide={() => setDeleteImageConfirm({ visible: false, tinDangId: null, imageId: null })}
                accept={handleDeleteImageConfirmed}
                reject={() => setDeleteImageConfirm({ visible: false, tinDangId: null, imageId: null })}
            />
            
            {/* Header */}
            <div className="flex justify-content-between align-items-center mb-4">
                <h2 className="text-primary m-0">🏠 Quản lý Tin đăng</h2>
                <div className="flex align-items-center gap-2">
                    <small className="text-500 mr-2">
                        Cập nhật: {lastUpdate || <span className="animate-pulse">...</span>}
                    </small>
                    <Button icon="pi pi-refresh" label="Làm mới" className="p-button-outlined p-button-sm" 
                        onClick={fetchPosts} loading={loading} tooltip="Tải lại danh sách tin"
                        tooltipOptions={{ position: 'left' }} />
                </div>
            </div>

            {/* Stats */}
            <div className="grid mb-4">
                <div className="col-6 md:col-3">
                    <div className="p-3 border-round bg-blue-50 text-center">
                        <div className="text-2xl font-bold text-blue-600">{posts.length}</div>
                        <div className="text-sm text-600">Tổng tin</div>
                    </div>
                </div>
                <div className="col-6 md:col-3">
                    <div className="p-3 border-round bg-green-50 text-center">
                        <div className="text-2xl font-bold text-green-600">{posts.filter(p => p.trang_thai === 'da_duyet').length}</div>
                        <div className="text-sm text-600">Đã duyệt</div>
                    </div>
                </div>
                <div className="col-6 md:col-3">
                    <div className="p-3 border-round bg-yellow-50 text-center">
                        <div className="text-2xl font-bold text-yellow-600">{posts.filter(p => p.trang_thai === 'cho_duyet').length}</div>
                        <div className="text-sm text-600">Chờ duyệt</div>
                    </div>
                </div>
                <div className="col-6 md:col-3">
                    <div className="p-3 border-round bg-purple-50 text-center">
                        <div className="text-2xl font-bold text-purple-600">{posts.filter(p => p.la_tin_noi_bat).length}</div>
                        <div className="text-sm text-600">Nổi bật</div>
                    </div>
                </div>
            </div>

            {/* DataTable */}
            <DataTable value={posts} paginator rows={10} rowsPerPageOptions={[5, 10, 20, 50]}
                loading={loading} stripedRows className="p-datatable-sm" removableSort emptyMessage="Không có tin đăng nào">
                <Column header="Ảnh" body={imageBodyTemplate} style={{ width: '100px' }} />
                <Column field="tieu_de" header="Tiêu đề" sortable style={{ minWidth: '12rem' }} />
                <Column field="ten_tinh" header="Khu vực" sortable />
                <Column header="Giá" body={priceBodyTemplate} sortable />
                <Column field="dien_tich" header="Diện tích" body={r => `${r.dien_tich} m²`} sortable />
                <Column header="Người đăng" body={(r) => (
                    <div className="flex align-items-center gap-2">
                        <Image src={r.avatar_nguoi_dung ? getImageUrl(r.avatar_nguoi_dung) : DEFAULT_AVATAR} 
                            width="32" height="32" className="border-circle" imageClassName="border-circle" alt={r.ho_ten} />
                        <div className="flex flex-column">
                            <span className="font-medium">{r.ho_ten || 'Ẩn danh'}</span>
                            <small className="text-500">{r.so_dien_thoai || 'Chưa cập nhật SĐT'}</small>
                        </div>
                    </div>
                )} sortable style={{ minWidth: '14rem' }} />
                <Column header="Trạng thái" body={statusBodyTemplate} sortable />
                <Column header="Nổi bật" body={r => r.la_tin_noi_bat ? '⭐' : ''} style={{ width: '60px' }} />
                <Column header="Hành động" body={actionBodyTemplate} style={{ width: '14rem' }} exportable={false} />
            </DataTable>

            <DetailDialog />
            <ExtendDialog />
        </div>
    );
};

export default QuanLyTinDang;