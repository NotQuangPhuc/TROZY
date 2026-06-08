import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { InputText } from 'primereact/inputtext';
import { InputTextarea } from 'primereact/inputtextarea';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { Toast } from 'primereact/toast';
import { Tag } from 'primereact/tag';
import { Avatar } from 'primereact/avatar';
import { Button } from 'primereact/button';
import { Dialog } from 'primereact/dialog';
import { Dropdown } from 'primereact/dropdown';

const QuanLyLienHe = () => {
    const [contacts, setContacts] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState(null);
    const [loading, setLoading] = useState(false);
    const [selectedContact, setSelectedContact] = useState(null);
    const [detailDialogVisible, setDetailDialogVisible] = useState(false);
    const toast = useRef(null);

    const statusOptions = [
        { label: 'Tất cả', value: null },
        { label: 'Mới', value: 'moi' },
        { label: 'Đã xử lý', value: 'da_xu_ly' },
        { label: 'Đã đóng', value: 'da_dong' }
    ];

    useEffect(() => {
        fetchContacts();
    }, []);

    // --- FETCH DỮ LIỆU ---
    const fetchContacts = async () => {
        setLoading(true);
        try {
            const response = await axios.get('http://localhost:3000/api/lien-he', {
                params: { page: 1, limit: 100 }
            });
            if (response.data.success) {
                setContacts(response.data.data || []);
            }
        } catch (error) {
            console.error('Lỗi khi tải dữ liệu:', error);
            toast.current.show({
                severity: 'error',
                summary: 'Lỗi',
                detail: 'Không thể kết nối đến máy chủ',
                life: 3000
            });
        } finally {
            setLoading(false);
        }
    };

    // --- XỬ LÝ ĐỔI TRẠNG THÁI ---
    const handleStatusChange = async (contact, newStatus) => {
        try {
            const response = await axios.put(`http://localhost:3000/api/lien-he/${contact.id}`, {
                trang_thai: newStatus
            });
            if (response.data.success) {
                toast.current.show({
                    severity: 'success',
                    summary: 'Thành công',
                    detail: `Đã cập nhật trạng thái liên hệ`,
                    life: 2000
                });
                fetchContacts();
                if (selectedContact?.id === contact.id) {
                    setSelectedContact({ ...contact, trang_thai: newStatus });
                }
            }
        } catch (error) {
            toast.current.show({
                severity: 'error',
                summary: 'Lỗi',
                detail: 'Không thể cập nhật trạng thái',
                life: 3000
            });
        }
    };

    // --- XỬ LÝ XÓA ---
    const handleDelete = async (contact) => {
        if (!window.confirm(`Bạn có chắc muốn xóa liên hệ từ "${contact.ten_nguoi_lien_he}"?`)) {
            return;
        }
        try {
            const response = await axios.delete(`http://localhost:3000/api/lien-he/${contact.id}`);
            if (response.data.success) {
                toast.current.show({
                    severity: 'success',
                    summary: 'Thành công',
                    detail: 'Đã xóa liên hệ',
                    life: 2000
                });
                fetchContacts();
            }
        } catch (error) {
            toast.current.show({
                severity: 'error',
                summary: 'Lỗi',
                detail: 'Không thể xóa liên hệ',
                life: 3000
            });
        }
    };

    // --- TEMPLATES ĐỊNH DẠNG HIỂN THỊ ---

    const contactProfileTemplate = (rowData) => {
        const initial = rowData.ten_nguoi_lien_he?.charAt(0)?.toUpperCase() || 'K';
        return (
            <div className="flex align-items-center gap-2">
                <div className="flex flex-column">
                    <span className="font-bold">{rowData.ten_nguoi_lien_he || 'Khách vãng lai'}</span>
                </div>
            </div>
        );
    };

    const postTemplate = (rowData) => {
        if (!rowData.tieu_de) {
            return <span className="text-400 italic">Tin đã xóa</span>;
        }
        return (
            <div className="flex flex-column">
                <span className="font-semibold text-900" title={rowData.tieu_de}>
                    {rowData.tieu_de.length > 40 
                        ? rowData.tieu_de.substring(0, 40) + '...' 
                        : rowData.tieu_de}
                </span>
                <small className="text-500">
                    {rowData.ten_quan}, {rowData.ten_tinh}
                </small>
            </div>
        );
    };

    const contactInfoTemplate = (rowData) => (
        <div className="flex flex-column gap-1">
            {rowData.so_dien_thoai && (
                <a href={`tel:${rowData.so_dien_thoai}`} className="text-primary no-underline flex align-items-center gap-1">
                    <i className="pi pi-phone text-sm" />
                    <span>{rowData.so_dien_thoai}</span>
                </a>
            )}
            {rowData.email && (
                <a href={`mailto:${rowData.email}`} className="text-primary no-underline flex align-items-center gap-1">
                    <i className="pi pi-envelope text-sm" />
                    <span>{rowData.email}</span>
                </a>
            )}
            {!rowData.so_dien_thoai && !rowData.email && (
                <span className="text-400 italic">Không có</span>
            )}
        </div>
    );

    const messageTemplate = (rowData) => (
        <span 
            className="text-700 cursor-pointer" 
            title={rowData.noi_dung}
            onClick={() => {
                setSelectedContact(rowData);
                setDetailDialogVisible(true);
            }}
        >
            {rowData.noi_dung?.length > 60 
                ? rowData.noi_dung.substring(0, 60) + '...' 
                : rowData.noi_dung || <span className="italic text-400">Không có nội dung</span>}
        </span>
    );

    const statusTemplate = (rowData) => {
        const statusConfig = {
            'moi': { label: 'Mới', severity: 'info', icon: 'pi pi-inbox' },
            'da_xu_ly': { label: 'Đã xử lý', severity: 'success', icon: 'pi pi-check' },
            'da_dong': { label: 'Đã đóng', severity: 'warning', icon: 'pi pi-times' }
        };
        const status = statusConfig[rowData.trang_thai] || { 
            label: rowData.trang_thai || 'Không xác định', 
            severity: null,
            icon: 'pi pi-question'
        };
        return <Tag value={status.label} severity={status.severity} icon={status.icon} />;
    };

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

    const actionTemplate = (rowData) => (
        <div className="flex justify-content-center gap-2">
            <Button 
                icon="pi pi-eye" 
                rounded 
                outlined 
                severity="info" 
                size="small" 
                tooltip="Xem chi tiết"
                onClick={() => {
                    setSelectedContact(rowData);
                    setDetailDialogVisible(true);
                }}
            />
            <Button 
                icon="pi pi-trash" 
                rounded 
                outlined 
                severity="danger" 
                size="small" 
                tooltip="Xóa"
                onClick={() => handleDelete(rowData)}
            />
        </div>
    );

    // --- LOGIC TÌM KIẾM & LỌC ---
    const filteredContacts = contacts.filter(contact => {
        const matchSearch = 
            contact.ten_nguoi_lien_he?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            contact.so_dien_thoai?.includes(searchTerm) ||
            contact.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            contact.noi_dung?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            contact.tieu_de?.toLowerCase().includes(searchTerm.toLowerCase());
        
        const matchStatus = !statusFilter || contact.trang_thai === statusFilter;
        
        return matchSearch && matchStatus;
    });

    // --- DIALOG CHI TIẾT ---
    const detailDialogFooter = (
        <div className="flex justify-content-end gap-2">
            <Dropdown
                value={selectedContact?.trang_thai}
                options={statusOptions.filter(o => o.value !== null)}
                onChange={(e) => handleStatusChange(selectedContact, e.value)}
                placeholder="Đổi trạng thái"
                className="w-12rem"
            />
            <Button 
                label="Đóng" 
                icon="pi pi-times" 
                onClick={() => setDetailDialogVisible(false)} 
                className="p-button-text" 
            />
        </div>
    );

    return (
        <div className="card shadow-2 border-round-xl p-4">
            <Toast ref={toast} />
            
            {/* Header */}
            <div className="flex flex-column md:flex-row md:justify-content-between md:align-items-center mb-4">
                <h2 className="m-0 text-primary">
                    Quản lý Liên hệ
                </h2>
                <div className="flex flex-column md:flex-row gap-2 mt-3 md:mt-0">
                    <span className="p-input-icon-left">
                        <i className="pi pi-search" />
                        <InputText 
                            placeholder="Tìm theo tên, SĐT, email, nội dung..." 
                            value={searchTerm} 
                            onChange={(e) => setSearchTerm(e.target.value)} 
                            className="w-full md:w-20rem"
                        />
                    </span>
                    <Dropdown
                        value={statusFilter}
                        options={statusOptions}
                        onChange={(e) => setStatusFilter(e.value)}
                        placeholder="Lọc theo trạng thái"
                        className="w-full md:w-12rem"
                    />
                </div>
            </div>

            {/* Bảng dữ liệu */}
            <DataTable
                value={filteredContacts}
                paginator
                rows={10}
                rowsPerPageOptions={[5, 10, 20, 50]}
                loading={loading}
                stripedRows
                removableSort
                emptyMessage="Không tìm thấy liên hệ nào phù hợp"
                className="p-datatable-sm"
                responsiveLayout="scroll"
            >
                <Column 
                    header="STT" 
                    body={(data, options) => options.rowIndex + 1} 
                    style={{ width: '3rem', textAlign: 'center' }} 
                />

                <Column 
                    header="Người liên hệ" 
                    body={contactProfileTemplate} 
                    sortable 
                    sortField="ten_nguoi_lien_he" 
                    style={{ minWidth: '14rem' }} 
                />

                <Column 
                    header="Tin đăng" 
                    body={postTemplate} 
                    sortable 
                    sortField="tieu_de" 
                    style={{ minWidth: '16rem' }} 
                />

                <Column 
                    header="Thông tin LH" 
                    body={contactInfoTemplate} 
                    style={{ minWidth: '12rem' }} 
                />

                <Column 
                    header="Nội dung" 
                    body={messageTemplate} 
                    style={{ minWidth: '15rem' }} 
                />

                <Column 
                    header="Trạng thái" 
                    body={statusTemplate} 
                    sortable 
                    sortField="trang_thai" 
                    style={{ textAlign: 'center', minWidth: '9rem' }} 
                />

                <Column 
                    field="ngay_tao" 
                    header="Ngày gửi" 
                    body={dateTemplate} 
                    sortable 
                    style={{ minWidth: '10rem' }} 
                />

                <Column 
                    header="Hành động" 
                    body={actionTemplate} 
                    style={{ width: '8rem', textAlign: 'center' }} 
                />
            </DataTable>

            {/* Dialog chi tiết liên hệ */}
            <Dialog
                visible={detailDialogVisible}
                style={{ width: '600px' }}
                header="Chi tiết liên hệ"
                modal
                footer={detailDialogFooter}
                onHide={() => setDetailDialogVisible(false)}
            >
                {selectedContact && (
                    <div className="flex flex-column gap-3">
                        <div className="flex align-items-center gap-3 p-3 surface-100 border-round">
                            <Avatar 
                                label={selectedContact.ten_nguoi_lien_he?.charAt(0)?.toUpperCase() || 'K'} 
                                shape="circle" 
                                size="xlarge"
                                style={{ backgroundColor: '#ff6600', color: '#fff' }}
                            />
                            <div>
                                <div className="font-bold text-lg">
                                    {selectedContact.ten_nguoi_lien_he || 'Khách vãng lai'}
                                </div>
                                {selectedContact.ten_nguoi_gui && (
                                    <small className="text-500">
                                        Tài khoản: {selectedContact.ten_nguoi_gui}
                                    </small>
                                )}
                            </div>
                        </div>

                        <div className="grid">
                            <div className="col-12 md:col-6">
                                <div className="text-500 text-sm mb-1">
                                    <i className="pi pi-phone mr-1" /> Số điện thoại
                                </div>
                                <div className="font-semibold">
                                    {selectedContact.so_dien_thoai || (
                                        <span className="text-400 italic">Không có</span>
                                    )}
                                </div>
                            </div>
                            <div className="col-12 md:col-6">
                                <div className="text-500 text-sm mb-1">
                                    <i className="pi pi-envelope mr-1" /> Email
                                </div>
                                <div className="font-semibold">
                                    {selectedContact.email || (
                                        <span className="text-400 italic">Không có</span>
                                    )}
                                </div>
                            </div>
                        </div>

                        <div className="p-3 surface-50 border-round">
                            <div className="text-500 text-sm mb-1">
                                <i className="pi pi-home mr-1" /> Tin đăng liên quan
                            </div>
                            {selectedContact.tieu_de ? (
                                <>
                                    <div className="font-semibold">{selectedContact.tieu_de}</div>
                                    <small className="text-500">
                                        <i className="pi pi-map-marker mr-1" />
                                        {selectedContact.ten_quan}, {selectedContact.ten_tinh}
                                        {selectedContact.gia && ` • ${Number(selectedContact.gia).toLocaleString()} đ`}
                                    </small>
                                </>
                            ) : (
                                <span className="text-400 italic">Tin đăng đã bị xóa</span>
                            )}
                        </div>

                        <div>
                            <div className="text-500 text-sm mb-1">
                                <i className="pi pi-comment mr-1" /> Nội dung lời nhắn
                            </div>
                            <InputTextarea
                                value={selectedContact.noi_dung || ''}
                                readOnly
                                rows={4}
                                className="w-full"
                            />
                        </div>

                        <div className="flex justify-content-between text-sm text-500">
                            <span>
                                <i className="pi pi-calendar mr-1" />
                                Gửi lúc: {dateTemplate(selectedContact, { field: 'ngay_tao' })}
                            </span>
                            {statusTemplate(selectedContact)}
                        </div>
                    </div>
                )}
            </Dialog>
        </div>
    );
};

export default QuanLyLienHe;