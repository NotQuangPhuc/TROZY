import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { InputText } from 'primereact/inputtext';
import { Dropdown } from 'primereact/dropdown';
import { Button } from 'primereact/button';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { Dialog } from 'primereact/dialog';
import { Toast } from 'primereact/toast';
import { Tag } from 'primereact/tag';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

const QuanLyGoiDaMua = () => {
    const [goiDaMuaList, setGoiDaMuaList] = useState([]);
    const [selectedGoi, setSelectedGoi] = useState(null);
    const [detailDialogVisible, setDetailDialogVisible] = useState(false);
    const [updateDialogVisible, setUpdateDialogVisible] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [loading, setLoading] = useState(false);
    const toast = useRef(null);
    const invoiceRef = useRef(null);

    const orderStatuses = [
        { label: 'Chờ thanh toán', value: 'cho_thanh_toan' },
        { label: 'Hoạt động', value: 'hoat_dong' },
        { label: 'Hết hạn', value: 'het_han' },
        { label: 'Đã hủy', value: 'huy' }
    ];

    const paymentStatuses = [
        { label: 'Chờ thanh toán', value: 'cho_thanh_toan' },
        { label: 'Đã thanh toán', value: 'da_thanh_toan' },
        { label: 'Thất bại', value: 'that_bai' }
    ];

    useEffect(() => {
        fetchGoiDaMua();
    }, []);

    const fetchGoiDaMua = async () => {
        setLoading(true);
        try {
            const response = await axios.get('http://localhost:3000/api/goi-da-mua?limit=1000');
            const normalizedData = (response.data.data || []).map(item => ({
                ...item,
                NgayMua: item.ngay_mua ? new Date(item.ngay_mua) : null,
                NgayBatDau: item.ngay_bat_dau ? new Date(item.ngay_bat_dau) : null,
                NgayKetThuc: item.ngay_ket_thuc ? new Date(item.ngay_ket_thuc) : null,
                TongTien: parseFloat(item.tong_tien || 0)
            }));
            setGoiDaMuaList(normalizedData);
        } catch (error) {
            showToast('error', 'Lỗi', 'Không thể tải danh sách gói dịch vụ');
        } finally {
            setLoading(false);
        }
    };

    const formatCurrency = (value) => value.toLocaleString('vi-VN', { style: 'currency', currency: 'VND' });
    const formatDate = (date) => date ? new Date(date).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '---';
    const showToast = (severity, summary, detail) => toast.current?.show({ severity, summary, detail, life: 3000 });

    const statusBodyTemplate = (rowData) => {
        const config = {
            'hoat_dong': { severity: 'success', value: 'Hoạt động' },
            'het_han': { severity: 'warning', value: 'Hết hạn' },
            'huy': { severity: 'danger', value: 'Đã hủy' },
            'cho_thanh_toan': { severity: 'info', value: 'Chờ thanh toán' }
        };
        const status = config[rowData.trang_thai] || config['cho_thanh_toan'];
        return <Tag severity={status.severity} value={status.value} rounded />;
    };

    const paymentStatusBodyTemplate = (rowData) => {
        const config = {
            'da_thanh_toan': { severity: 'success', value: 'Đã thanh toán' },
            'that_bai': { severity: 'danger', value: 'Thất bại' },
            'cho_thanh_toan': { severity: 'warning', value: 'Chờ thanh toán' }
        };
        const status = config[rowData.trang_thai_thanh_toan] || config['cho_thanh_toan'];
        return <Tag severity={status.severity} value={status.value} rounded />;
    };

    const filteredList = goiDaMuaList.filter(item => {
        const search = searchTerm.toLowerCase();
        return String(item.id).includes(search) || 
               item.ho_ten?.toLowerCase().includes(search) || 
               item.ten_goi?.toLowerCase().includes(search) || 
               item.ma_giao_dich?.toLowerCase().includes(search);
    });

    const handleUpdate = async () => {
        try {
            await axios.put(`http://localhost:3000/api/goi-da-mua/${selectedGoi.id}`, { 
                trang_thai: selectedGoi.trang_thai,
                trang_thai_thanh_toan: selectedGoi.trang_thai_thanh_toan
            });
            showToast('success', 'Thành công', 'Cập nhật trạng thái thành công');
            fetchGoiDaMua(); 
            setUpdateDialogVisible(false);
        } catch (error) {
            showToast('error', 'Lỗi', 'Không thể cập nhật');
        }
    };

    const printInvoice = async () => {
        const input = invoiceRef.current;
        const canvas = await html2canvas(input, { scale: 2 });
        const imgData = canvas.toDataURL('image/png');
        const pdf = new jsPDF('p', 'mm', 'a4');
        const imgWidth = 210;
        const imgHeight = canvas.height * imgWidth / canvas.width;
        pdf.addImage(imgData, 'PNG', 0, 0, imgWidth, imgHeight);
        pdf.save(`HoaDon_${selectedGoi?.ma_giao_dich || selectedGoi?.id}.pdf`);
    };

    const actionTemplate = (rowData) => (
        <div className="flex justify-content-center gap-2">
            <Button icon="pi pi-pencil" rounded outlined severity="success" size="small" onClick={() => { setSelectedGoi({ ...rowData }); setUpdateDialogVisible(true); }} tooltip="Cập nhật" />
            <Button icon="pi pi-file-pdf" rounded outlined severity="info" size="small" onClick={() => { setSelectedGoi(rowData); setDetailDialogVisible(true); }} tooltip="Hóa đơn" />
        </div>
    );

    return (
        <div className="card shadow-2 border-round-xl p-4 m-3">
            <Toast ref={toast} />
            
            <div className="flex flex-column md:flex-row md:justify-content-between md:align-items-center mb-4">
                <h2 className="m-0 text-primary font-bold">Lịch Sử Mua Gói Dịch Vụ</h2>
                <span className="p-input-icon-left mt-3 md:mt-0">
                    <i className="pi pi-search" />
                    <InputText 
                        placeholder="Tìm mã đơn, tên khách, mã GD..." 
                        value={searchTerm} 
                        onChange={(e) => setSearchTerm(e.target.value)} 
                        className="w-full md:w-25rem border-round-lg"
                    />
                </span>
            </div>

            <DataTable 
                value={filteredList} 
                paginator rows={10} 
                loading={loading}
                stripedRows
                removableSort
                className="p-datatable-sm"
                responsiveLayout="scroll"
                emptyMessage="Không tìm thấy lịch sử mua hàng."
            >
                <Column field="id" header="Mã Đơn" sortable style={{ width: '7rem', textAlign: 'center' }} />
                <Column field="ho_ten" header="Khách Hàng" sortable className="font-semibold" />
                <Column field="ten_goi" header="Gói Dịch Vụ" sortable />
                <Column header="Tổng Tiền" body={(r) => <span className="font-bold text-red-600">{formatCurrency(r.TongTien)}</span>} sortable field="TongTien" />
                <Column header="Ngày Mua" body={(r) => formatDate(r.NgayMua)} sortable field="NgayMua" style={{ textAlign: 'center' }} />
                <Column header="Thanh Toán" body={paymentStatusBodyTemplate} style={{ textAlign: 'center' }} />
                <Column header="Trạng Thái Gói" body={statusBodyTemplate} style={{ textAlign: 'center' }} />
                <Column header="Hành động" body={actionTemplate} style={{ width: '8rem', textAlign: 'center' }} />
            </DataTable>

            {/* Dialog Cập nhật */}
            <Dialog 
                header="Cập nhật Trạng Thái" 
                visible={updateDialogVisible} 
                style={{ width: '400px' }} 
                modal 
                onHide={() => setUpdateDialogVisible(false)}
                footer={
                    <div className="flex justify-content-end gap-2">
                        <Button label="Hủy" icon="pi pi-times" className="p-button-text text-600" onClick={() => setUpdateDialogVisible(false)} />
                        <Button label="Xác nhận" icon="pi pi-check" onClick={handleUpdate} />
                    </div>
                }
            >
                {selectedGoi && (
                    <div className="p-fluid grid mt-2">
                        <div className="col-12 field mb-3">
                            <label className="font-bold block mb-2">Thanh toán</label>
                            <Dropdown value={selectedGoi.trang_thai_thanh_toan} options={paymentStatuses} onChange={(e) => setSelectedGoi({ ...selectedGoi, trang_thai_thanh_toan: e.value })} />
                        </div>
                        <div className="col-12 field">
                            <label className="font-bold block mb-2">Trạng thái hoạt động</label>
                            <Dropdown value={selectedGoi.trang_thai} options={orderStatuses} onChange={(e) => setSelectedGoi({ ...selectedGoi, trang_thai: e.value })} />
                        </div>
                    </div>
                )}
            </Dialog>

            {/* Dialog Hóa đơn */}
            <Dialog header="Chi Tiết Hóa Đơn" visible={detailDialogVisible} style={{ width: '550px' }} modal onHide={() => setDetailDialogVisible(false)}
                footer={
                    <div className="flex justify-content-end gap-2">
                        <Button label="Đóng" outlined severity="secondary" onClick={() => setDetailDialogVisible(false)} />
                        <Button label="Xuất PDF" icon="pi pi-download" onClick={printInvoice} />
                    </div>
                }
            >
                {selectedGoi && (
                    <div ref={invoiceRef} className="p-4 border-1 border-200 border-round bg-white shadow-1" style={{ fontFamily: 'Tahoma, sans-serif' }}>
                        <div className="text-center mb-4 pb-3 border-bottom-2 border-900">
                            <h3 className="m-0 text-2xl font-bold uppercase">Hóa Đơn Dịch Vụ</h3>
                            <small className="text-600">Mã đơn: #{selectedGoi.id}</small>
                        </div>
                        
                        <div className="flex justify-content-between mb-4 text-sm">
                            <div>
                                <div className="font-bold text-lg mb-2">NhaTroTrozy</div>
                                <div>Hotline: 1900 1234</div>
                                <div>Email: hotro@trozy.vn</div>
                            </div>
                            <div className="text-right">
                                <div className="font-bold text-lg mb-2">Khách Hàng</div>
                                <div className="font-semibold uppercase">{selectedGoi.ho_ten}</div>
                                <div>SĐT: {selectedGoi.so_dien_thoai || '---'}</div>
                            </div>
                        </div>

                        <table className="w-full text-left mb-4" style={{ borderCollapse: 'collapse' }}>
                            <thead>
                                <tr className="bg-gray-100 border-bottom-1 border-300">
                                    <th className="p-2">Dịch vụ</th>
                                    <th className="p-2 text-center">Thời hạn</th>
                                    <th className="p-2 text-right">Thành tiền</th>
                                </tr>
                            </thead>
                            <tbody>
                                <tr className="border-bottom-1 border-100">
                                    <td className="p-2 py-3">
                                        <div className="font-bold">{selectedGoi.ten_goi}</div>
                                        <small className="text-500 italic block mt-1">Từ: {formatDate(selectedGoi.NgayBatDau)}</small>
                                        <small className="text-500 italic block">Đến: {formatDate(selectedGoi.NgayKetThuc)}</small>
                                    </td>
                                    <td className="p-2 text-center">{selectedGoi.so_ngay_su_dung} ngày</td>
                                    <td className="p-2 text-right font-bold">{formatCurrency(selectedGoi.TongTien)}</td>
                                </tr>
                            </tbody>
                        </table>

                        <div className="flex justify-content-end">
                            <div className="w-15rem">
                                <div className="flex justify-content-between py-1 border-bottom-1 border-100">
                                    <span>Tạm tính:</span>
                                    <span>{formatCurrency(selectedGoi.TongTien)}</span>
                                </div>
                                <div className="flex justify-content-between py-2 text-xl font-bold text-red-600">
                                    <span>TỔNG CỘNG:</span>
                                    <span>{formatCurrency(selectedGoi.TongTien)}</span>
                                </div>
                            </div>
                        </div>

                        <div className="mt-4 pt-3 border-top-1 border-300 text-xs text-700">
                            <div className="mb-1"><strong>Giao dịch:</strong> {selectedGoi.ma_giao_dich || 'Thanh toán nội bộ'}</div>
                            <div><strong>Phương thức:</strong> {selectedGoi.phuong_thuc_thanh_toan?.toUpperCase() || 'CHUYỂN KHOẢN'}</div>
                        </div>
                    </div>
                )}
            </Dialog>
        </div>
    );
};

export default QuanLyGoiDaMua;