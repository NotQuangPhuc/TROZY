import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { InputText } from 'primereact/inputtext';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { Toast } from 'primereact/toast';
import { Tag } from 'primereact/tag';
import { Avatar } from 'primereact/avatar';

const QuanLyNguoiDung = () => {
    const [users, setUsers] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [loading, setLoading] = useState(false);
    const toast = useRef(null);

    useEffect(() => {
        fetchUsers();
    }, []);

    const fetchUsers = async () => {
        setLoading(true);
        try {
            const response = await axios.get('http://localhost:3000/api/nguoi_dung/users');
            if (response.data.success) {
                setUsers(response.data.data || []);
            }
        } catch (error) {
            console.error('Lỗi khi tải dữ liệu:', error);
            toast.current.show({ severity: 'error', summary: 'Lỗi', detail: 'Không thể kết nối đến máy chủ', life: 3000 });
        } finally {
            setLoading(false);
        }
    };

    // --- TEMPLATES ĐỊNH DẠNG HIỂN THỊ ---

    const userProfileTemplate = (rowData) => {
        return (
            <div className="flex align-items-center gap-2">
                <Avatar 
                    image={rowData.anh_dai_dien || 'https://res.cloudinary.com/di4higxxz/image/upload/v1778316455/user_avatars/default_avatar.png'} 
                    shape="circle" 
                    size="large" 
                />
                <span className="font-bold">{rowData.ho_ten}</span>
            </div>
        );
    };

    const roleTemplate = (rowData) => {
        const roleConfig = {
            'quan_tri': { label: 'Quản trị', severity: 'help' },
            'chu_nha': { label: 'Chủ nhà', severity: 'success' },
            'nguoi_thue': { label: 'Người thuê', severity: 'info' }
        };
        const role = roleConfig[rowData.vai_tro] || { label: rowData.vai_tro, severity: null };
        return <Tag value={role.label} severity={role.severity} />;
    };

    const statusTemplate = (rowData) => {
        const statusConfig = {
            'hoat_dong': { label: 'Hoạt động', severity: 'success' },
            'bi_khoa': { label: 'Bị khóa', severity: 'danger' },
            'ngung_hoat_dong': { label: 'Ngừng hoạt động', severity: 'warning' }
        };
        const status = statusConfig[rowData.trang_thai] || { label: rowData.trang_thai, severity: null };
        return <Tag value={status.label} severity={status.severity} />;
    };

    // Template Ngày tháng xử lý cho cả ngay_tao và ngay_cap_nhat
    const dateTemplate = (rowData, column) => {
        const dateVal = rowData[column.field];
        if (!dateVal) {
            return <span className="text-400 italic">Chưa cập nhật</span>;
        }
        
        const date = new Date(dateVal);
        return date.toLocaleString('vi-VN', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    // --- LOGIC TÌM KIẾM ---
    const filteredUsers = users.filter(user =>
        user.ho_ten?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.so_dien_thoai?.includes(searchTerm)
    );
    
    const actionTemplate = (rowData) => (
        <div className="flex justify-content-center gap-2">
            <Button icon="pi pi-lock" rounded outlined severity={rowData.trang_thai === 'bi_khoa' ? 'success' : 'danger'} size="small" tooltip={rowData.trang_thai === 'bi_khoa' ? 'Mở khóa' : 'Khóa TK'} />
            <Button icon="pi pi-trash" rounded outlined severity="warning" size="small" tooltip="Xóa" />
        </div>
    );

    return (
        <div className="card shadow-2 border-round-xl p-4">
            <Toast ref={toast} />
            <div className="flex flex-column md:flex-row md:justify-content-between md:align-items-center mb-4">
                <h2 className="m-0 text-primary">Quản lý Tài khoản Người dùng</h2>
                <span className="p-input-icon-left mt-3 md:mt-0">
                    <i className="pi pi-search" />
                    <InputText 
                        placeholder="Tìm theo tên, email, sđt..." 
                        value={searchTerm} 
                        onChange={(e) => setSearchTerm(e.target.value)} 
                        className="w-full md:w-20rem"
                    />
                </span>
            </div>

            <DataTable
                value={filteredUsers}
                paginator
                rows={10}
                rowsPerPageOptions={[5, 10, 20, 50]}
                loading={loading}
                stripedRows
                removableSort
                emptyMessage="Không tìm thấy người dùng nào phù hợp"
                className="p-datatable-sm"
                responsiveLayout="scroll"
            >
                <Column 
                    header="STT" 
                    body={(data, options) => options.rowIndex + 1} 
                    style={{ width: '3rem', textAlign: 'center' }} 
                />

                <Column 
                    header="Thành viên" 
                    body={userProfileTemplate} 
                    sortable 
                    sortField="ho_ten" 
                    style={{ minWidth: '15rem' }} 
                />

                <Column field="email" header="Email" sortable style={{ minWidth: '14rem' }} />
                
                <Column field="so_dien_thoai" header="Số điện thoại" style={{ textAlign: 'center', minWidth: '10rem' }} />

                <Column 
                    header="Vai trò" 
                    body={roleTemplate} 
                    sortable 
                    sortField="vai_tro" 
                    style={{ textAlign: 'center', minWidth: '8rem' }} 
                />

                <Column 
                    header="Trạng thái" 
                    body={statusTemplate} 
                    sortable 
                    sortField="trang_thai" 
                    style={{ textAlign: 'center', minWidth: '10rem' }} 
                />

                <Column 
                    field="ngay_tao" 
                    header="Ngày tham gia" 
                    body={dateTemplate} 
                    sortable 
                    style={{ minWidth: '10rem' }} 
                />

                <Column 
                    field="ngay_cap_nhat" 
                    header="Cập nhật lần cuối" 
                    body={dateTemplate} 
                    sortable
                    style={{ minWidth: '10rem' }} 
                />
            </DataTable>
        </div>
    );
};

export default QuanLyNguoiDung;