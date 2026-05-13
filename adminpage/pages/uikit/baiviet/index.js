import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { InputText } from 'primereact/inputtext';
import { InputTextarea } from 'primereact/inputtextarea';
import { Dropdown } from 'primereact/dropdown';
import { Button } from 'primereact/button';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { Dialog } from 'primereact/dialog';
import { Toast } from 'primereact/toast';
import { confirmDialog } from 'primereact/confirmdialog'; // Chỉ import hàm logic
import { Tag } from 'primereact/tag';

// Helper function để tạo slug từ tiêu đề
const generateSlug = (str) => {
    return str
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[đĐ]/g, 'd')
        .replace(/([^0-9a-z-\s])/g, '')
        .replace(/(\s+)/g, '-')
        .replace(/-+/g, '-')
        .replace(/^-+|-+$/g, '');
};

const QuanLyBaiViet = () => {
    const [posts, setPosts] = useState([]);
    const [post, setPost] = useState(createEmptyPost());
    const [selectedImage, setSelectedImage] = useState(null);
    const [dialogVisible, setDialogVisible] = useState(false);
    const [isEditMode, setIsEditMode] = useState(false);
    const [errors, setErrors] = useState({});
    const [searchTerm, setSearchTerm] = useState('');
    const [loading, setLoading] = useState(false);
    const toast = useRef(null);

    const API_URL = 'http://localhost:3000/api/bai-viet/admin/all'; 
    const API_ACTIONS_URL = 'http://localhost:3000/api/bai-viet';

    const statusOptions = [
        { label: 'Bản Nháp', value: 'nhap' },
        { label: 'Đã Đăng', value: 'da_dang' },
        { label: 'Lưu Trữ', value: 'luu_tru' }
    ];

    function createEmptyPost() {
        return {
            id: '', tieu_de: '', slug: '', tom_tat: '', noi_dung: '', anh_dai_dien: '', trang_thai: 'nhap'
        };
    }

    useEffect(() => {
        fetchPosts();
    }, []);

    const fetchPosts = async () => {
        setLoading(true);
        try {
            const response = await axios.get(API_URL);
            setPosts(response.data.data || []);
        } catch (error) {
            showToast('error', 'Lỗi', 'Không thể tải dữ liệu bài viết.');
        } finally {
            setLoading(false);
        }
    };

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        let updatedPost = { ...post, [name]: value };
        if (name === 'tieu_de' && !isEditMode) {
            updatedPost.slug = generateSlug(value);
        }
        setPost(updatedPost);
        setErrors({ ...errors, [name]: '' });
    };

    const handleImageChange = (e) => {
        const file = e.target.files[0];
        if (file) setSelectedImage(file);
    };

    const openAddDialog = () => {
        setPost(createEmptyPost());
        setSelectedImage(null);
        setIsEditMode(false);
        setDialogVisible(true);
        setErrors({});
    };

    const openEditDialog = (selectedPost) => {
        setPost({ ...selectedPost });
        setSelectedImage(null);
        setIsEditMode(true);
        setDialogVisible(true);
        setErrors({});
    };

    const savePost = async () => {
        if (!post.tieu_de.trim()) {
            setErrors({ tieu_de: 'Tiêu đề không được để trống.' });
            return;
        }

        try {
            const formData = new FormData();
            formData.append('tieu_de', post.tieu_de);
            formData.append('slug', post.slug);
            formData.append('tom_tat', post.tom_tat || '');
            formData.append('noi_dung', post.noi_dung || '');
            formData.append('trang_thai', post.trang_thai);
            if (selectedImage) formData.append('anh_dai_dien', selectedImage);

            if (isEditMode) {
                await axios.put(`${API_ACTIONS_URL}/${post.id}`, formData);
                showToast('success', 'Thành công', 'Đã cập nhật bài viết');
            } else {
                await axios.post(API_ACTIONS_URL, formData);
                showToast('success', 'Thành công', 'Đã tạo bài viết mới');
            }
            fetchPosts();
            setDialogVisible(false);
        } catch (error) {
            showToast('error', 'Lỗi', 'Không thể lưu bài viết');
        }
    };

    const confirmDeletePost = (postToDelete) => {
        confirmDialog({
            group: 'global',
            message: `Bạn có chắc chắn muốn xóa bài viết "${postToDelete.tieu_de}"?`,
            header: 'Xác nhận xóa',
            icon: 'pi pi-exclamation-triangle',
            acceptClassName: 'p-button-danger',
            accept: async () => {
                try {
                    await axios.delete(`${API_ACTIONS_URL}/${postToDelete.id}`);
                    showToast('success', 'Thành công', 'Đã xóa bài viết');
                    fetchPosts();
                } catch (error) {
                    showToast('error', 'Lỗi', 'Không thể xóa');
                }
            }
        });
    };

    const showToast = (severity, summary, detail) => {
        toast.current.show({ severity, summary, detail, life: 3000 });
    };

    // --- Templates ---
    const imageTemplate = (rowData) => {
        return (
            <img 
                src={rowData.anh_dai_dien || 'https://via.placeholder.com/80x50'} 
                alt={rowData.tieu_de} 
                className="shadow-1 border-round" 
                style={{ width: '80px', height: '50px', objectFit: 'cover' }} 
            />
        );
    };

    const statusTemplate = (rowData) => {
        const statuses = {
            'nhap': { label: 'Bản Nháp', severity: 'info' },
            'da_dang': { label: 'Đã Đăng', severity: 'success' },
            'luu_tru': { label: 'Lưu Trữ', severity: 'warning' }
        };
        const status = statuses[rowData.trang_thai] || { label: rowData.trang_thai, severity: null };
        return <Tag value={status.label} severity={status.severity} rounded />;
    };

    const actionTemplate = (rowData) => (
        <div className="flex gap-2 justify-content-center">
            <Button icon="pi pi-pencil" rounded outlined severity="info" size="small" onClick={() => openEditDialog(rowData)} tooltip="Sửa" />
            <Button icon="pi pi-trash" rounded outlined severity="danger" size="small" onClick={() => confirmDeletePost(rowData)} tooltip="Xóa" />
        </div>
    );

    const filteredPosts = posts.filter(p =>
        p.tieu_de?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.tom_tat?.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <div className="card shadow-2 border-round-xl p-4">
            <Toast ref={toast} />
            
            <div className="flex flex-column md:flex-row md:justify-content-between md:align-items-center mb-4">
                <h2 className="m-0 text-primary">Quản lý Nội dung Bài viết</h2>
                <div className="flex flex-wrap gap-2 mt-3 md:mt-0">
                    <span className="p-input-icon-left">
                        <i className="pi pi-search" />
                        <InputText 
                            placeholder="Tìm kiếm..." 
                            value={searchTerm} 
                            onChange={(e) => setSearchTerm(e.target.value)} 
                            className="w-full md:w-20rem"
                        />
                    </span>
                    <Button label="Thêm Mới" icon="pi pi-plus" className="p-button-success" onClick={openAddDialog} />
                </div>
            </div>

            <DataTable 
                value={filteredPosts} 
                paginator rows={10} 
                loading={loading}
                stripedRows
                removableSort
                emptyMessage="Không có bài viết nào"
                className="p-datatable-sm"
                responsiveLayout="scroll"
            >
                <Column header="STT" body={(d, o) => o.rowIndex + 1} style={{ width: '4rem', textAlign: 'center' }} />
                <Column header="Ảnh" body={imageTemplate} style={{ width: '100px' }} />
                <Column field="tieu_de" header="Tiêu Đề" sortable style={{ minWidth: '20rem' }} className="font-bold" />
                <Column field="trang_thai" header="Trạng Thái" body={statusTemplate} sortable style={{ textAlign: 'center', width: '10rem' }} />
                <Column field="luot_xem" header="Lượt Xem" sortable style={{ textAlign: 'center', width: '8rem' }} />
                <Column header="Thao tác" body={actionTemplate} style={{ textAlign: 'center', minWidth: '8rem' }} />
            </DataTable>

            <Dialog 
                header={isEditMode ? "Cập nhật Bài viết" : "Tạo Bài viết Mới"} 
                visible={dialogVisible} 
                style={{ width: '70vw' }} 
                onHide={() => setDialogVisible(false)} 
                modal 
                footer={
                    <div className="mt-3">
                        <Button label="Hủy" icon="pi pi-times" onClick={() => setDialogVisible(false)} className="p-button-text" />
                        <Button label="Lưu Bài Viết" icon="pi pi-check" onClick={savePost} />
                    </div>
                }
            >
                <div className="p-fluid grid mt-2">
                    <div className="field col-12 md:col-8">
                        <label className="font-bold">Tiêu Đề <span className="text-red-500">*</span></label>
                        <InputText name="tieu_de" value={post.tieu_de} onChange={handleInputChange} className={errors.tieu_de ? 'p-invalid' : ''} />
                        {errors.tieu_de && <small className="p-error">{errors.tieu_de}</small>}
                    </div>
                    
                    <div className="field col-12 md:col-4">
                        <label className="font-bold">Trạng Thái</label>
                        <Dropdown name="trang_thai" value={post.trang_thai} options={statusOptions} onChange={handleInputChange} />
                    </div>

                    <div className="field col-12">
                        <label className="font-bold">Slug (Tự động)</label>
                        <InputText name="slug" value={post.slug} onChange={handleInputChange} />
                    </div>

                    <div className="field col-12">
                        <label className="font-bold">Ảnh Đại Diện</label>
                        <div className="flex align-items-center gap-3 border-1 border-300 p-2 border-round">
                            <input type="file" accept="image/*" onChange={handleImageChange} className="w-full" />
                            {(isEditMode && post.anh_dai_dien && !selectedImage) && (
                                <img src={post.anh_dai_dien} alt="Current" style={{ height: '50px' }} className="border-round shadow-1" />
                            )}
                        </div>
                    </div>

                    <div className="field col-12">
                        <label className="font-bold">Tóm Tắt</label>
                        <InputTextarea name="tom_tat" value={post.tom_tat} onChange={handleInputChange} rows={2} autoResize />
                    </div>

                    <div className="field col-12">
                        <label className="font-bold">Nội Dung Chi Tiết</label>
                        <InputTextarea name="noi_dung" value={post.noi_dung} onChange={handleInputChange} rows={10} />
                    </div>
                </div>
            </Dialog>
        </div>
    );
};

export default QuanLyBaiViet;