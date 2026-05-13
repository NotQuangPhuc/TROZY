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
import { confirmDialog } from 'primereact/confirmdialog';
import { InputNumber } from 'primereact/inputnumber';
import { Tag } from 'primereact/tag';

const QuanLyGoiDichVu = () => {
    const [packages, setPackages] = useState([]);
    const [currentPackage, setCurrentPackage] = useState(createEmptyPackage());
    const [dialogVisible, setDialogVisible] = useState(false);
    const [isEditMode, setIsEditMode] = useState(false);
    const [errors, setErrors] = useState({});
    const [searchTerm, setSearchTerm] = useState('');
    const [loading, setLoading] = useState(false);
    const toast = useRef(null);

    const API_URL = 'http://localhost:3000/api/goi-dich-vu';

    const booleanOptions = [
        { label: 'Có', value: true },
        { label: 'Không', value: false }
    ];

    const statusOptions = [
        { label: 'Hiển thị', value: true },
        { label: 'Đã ẩn', value: false }
    ];

    function createEmptyPackage() {
        return {
            id: '', ten_goi: '', mo_ta: '', gia: null,
            so_ngay_su_dung: null, so_tin_toi_da: null,
            la_tin_noi_bat: false, hien_thi: true
        };
    }

    useEffect(() => {
        const delayDebounceFn = setTimeout(() => {
            fetchPackages(searchTerm);
        }, 500);
        return () => clearTimeout(delayDebounceFn);
    }, [searchTerm]);

    const fetchPackages = async (keyword = '') => {
        setLoading(true);
        try {
            const response = await axios.get(`${API_URL}?limit=1000&keyword=${keyword}&hien_thi=all`);
            const normalizedPackages = (response.data.data || []).map(pkg => ({
                ...pkg,
                la_tin_noi_bat: Boolean(pkg.la_tin_noi_bat), 
                hien_thi: Boolean(pkg.hien_thi)
            }));
            setPackages(normalizedPackages);
        } catch (error) {
            showToast('error', 'Lỗi', 'Không thể tải danh sách gói dịch vụ');
        } finally {
            setLoading(false);
        }
    };

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setCurrentPackage({ ...currentPackage, [name]: value });
        setErrors({ ...errors, [name]: '' });
    };

    const handleDropdownChange = (e, name) => {
        setCurrentPackage({ ...currentPackage, [name]: e.value });
        setErrors({ ...errors, [name]: '' });
    };

    const handleNumberChange = (e, name) => {
        setCurrentPackage({ ...currentPackage, [name]: e.value });
        setErrors({ ...errors, [name]: '' });
    };

    const openAddDialog = () => {
        setCurrentPackage(createEmptyPackage());
        setIsEditMode(false);
        setDialogVisible(true);
        setErrors({});
    };

    const openEditDialog = (selectedPackage) => {
        setCurrentPackage({ ...selectedPackage });
        setIsEditMode(true);
        setDialogVisible(true);
        setErrors({});
    };

    const savePackage = async () => {
        if (!currentPackage.ten_goi?.trim() || currentPackage.gia === null) {
            setErrors({ 
                ten_goi: !currentPackage.ten_goi?.trim() ? 'Tên gói không được để trống.' : '',
                gia: currentPackage.gia === null ? 'Giá không được để trống.' : ''
            });
            return;
        }

        try {
            if (isEditMode) {
                await axios.put(`${API_URL}/${currentPackage.id}`, currentPackage);
                showToast('success', 'Thành công', 'Đã cập nhật gói dịch vụ');
            } else {
                await axios.post(API_URL, currentPackage);
                showToast('success', 'Thành công', 'Đã thêm gói mới');
            }
            fetchPackages(searchTerm);
            setDialogVisible(false);
        } catch (error) {
            showToast('error', 'Lỗi', 'Không thể lưu gói dịch vụ.');
        }
    };

    const deletePackage = (packageToDelete) => {
        confirmDialog({
            group: 'global',
            message: `Bạn có chắc chắn muốn ẩn gói "${packageToDelete.ten_goi}"?`,
            header: 'Xác nhận ẩn',
            icon: 'pi pi-exclamation-triangle',
            acceptClassName: 'p-button-danger',
            accept: async () => {
                try {
                    await axios.delete(`${API_URL}/${packageToDelete.id}`);
                    fetchPackages(searchTerm);
                    showToast('success', 'Thành công', 'Đã ẩn gói dịch vụ.');
                } catch (error) {
                    showToast('error', 'Lỗi', 'Không thể thực hiện.');
                }
            }
        });
    };

    const showToast = (severity, summary, detail) => {
        toast.current.show({ severity, summary, detail, life: 3000 });
    };

    // --- Templates ---
    const priceBodyTemplate = (rowData) => (
        <span className="font-bold text-red-600">
            {new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(rowData.gia)}
        </span>
    );

    const featureBodyTemplate = (rowData) => (
        <Tag 
            value={rowData.la_tin_noi_bat ? "Nổi bật" : "Thường"} 
            severity={rowData.la_tin_noi_bat ? "warning" : "secondary"} 
            rounded 
        />
    );

    const statusBodyTemplate = (rowData) => (
        <Tag 
            value={rowData.hien_thi ? "Hiển thị" : "Đã ẩn"} 
            severity={rowData.hien_thi ? "success" : "danger"} 
        />
    );

    const actionTemplate = (rowData) => (
        <div className="flex gap-2 justify-content-center">
            <Button icon="pi pi-pencil" rounded outlined severity="info" size="small" onClick={() => openEditDialog(rowData)} tooltip="Sửa" />
            {rowData.hien_thi && (
                <Button icon="pi pi-eye-slash" rounded outlined severity="warning" size="small" onClick={() => deletePackage(rowData)} tooltip="Ẩn gói" />
            )}
        </div>
    );

    return (
        <div className="card shadow-2 border-round-xl p-4 m-3">
            <Toast ref={toast} />
            
            <div className="flex flex-column md:flex-row md:justify-content-between md:align-items-center mb-4">
                <h2 className="m-0 text-primary font-bold">Quản lý Gói Dịch Vụ</h2>
                <div className="flex flex-wrap gap-2 mt-3 md:mt-0">
                    <span className="p-input-icon-left w-full md:w-20rem">
                        <i className="pi pi-search" />
                        <InputText 
                            placeholder="Tìm tên gói..." 
                            value={searchTerm} 
                            onChange={(e) => setSearchTerm(e.target.value)} 
                            className="w-full border-round-lg"
                        />
                    </span>
                    <Button label="Thêm Gói Mới" icon="pi pi-plus" className="p-button-raised shadow-1" onClick={openAddDialog} />
                </div>
            </div>

            <DataTable 
                value={packages} 
                paginator rows={10} 
                loading={loading}
                stripedRows
                removableSort
                emptyMessage="Không tìm thấy gói dịch vụ nào."
                className="p-datatable-sm"
                responsiveLayout="scroll"
            >
                <Column header="STT" body={(d, o) => o.rowIndex + 1} style={{ width: '4rem', textAlign: 'center' }} />
                <Column field="ten_goi" header="Tên Gói" sortable className="font-bold text-700" />
                <Column field="gia" header="Giá Gói" body={priceBodyTemplate} sortable style={{ minWidth: '10rem' }} />
                <Column field="so_ngay_su_dung" header="Ngày SD" sortable style={{ textAlign: 'center' }} />
                <Column field="so_tin_toi_da" header="Tin tối đa" body={(r) => r.so_tin_toi_da || '∞'} style={{ textAlign: 'center' }} />
                <Column field="la_tin_noi_bat" header="Loại tin" body={featureBodyTemplate} style={{ textAlign: 'center' }} />
                <Column field="hien_thi" header="Trạng thái" body={statusBodyTemplate} style={{ textAlign: 'center' }} />
                <Column header="Thao tác" body={actionTemplate} style={{ textAlign: 'center', minWidth: '8rem' }} />
            </DataTable>

            <Dialog 
                header={isEditMode ? 'Cập nhật gói dịch vụ' : 'Thêm gói dịch vụ mới'} 
                visible={dialogVisible} 
                style={{ width: '50vw' }} 
                onHide={() => setDialogVisible(false)} 
                modal 
                footer={
                    <div className="mt-3">
                        <Button label="Hủy" icon="pi pi-times" onClick={() => setDialogVisible(false)} className="p-button-text text-600" />
                        <Button label="Lưu thông tin" icon="pi pi-check" onClick={savePackage} className="px-4" />
                    </div>
                }
            >
                <div className="p-fluid grid mt-2">
                    <div className="field col-12 md:col-8">
                        <label className="font-bold block mb-2">Tên Gói Dịch Vụ <span className="text-red-500">*</span></label>
                        <InputText name="ten_goi" value={currentPackage.ten_goi} onChange={handleInputChange} className={errors.ten_goi ? 'p-invalid' : ''} />
                        {errors.ten_goi && <small className="p-error block">{errors.ten_goi}</small>}
                    </div>

                    <div className="field col-12 md:col-4">
                        <label className="font-bold block mb-2">Trạng thái</label>
                        <Dropdown value={currentPackage.hien_thi} options={statusOptions} onChange={(e) => handleDropdownChange(e, 'hien_thi')} />
                    </div>

                    <div className="field col-12 md:col-4">
                        <label className="font-bold block mb-2">Giá tiền (VNĐ) <span className="text-red-500">*</span></label>
                        <InputNumber value={currentPackage.gia} onValueChange={(e) => handleNumberChange(e, 'gia')} mode="currency" currency="VND" locale="vi-VN" className={errors.gia ? 'p-invalid' : ''} />
                        {errors.gia && <small className="p-error block">{errors.gia}</small>}
                    </div>

                    <div className="field col-12 md:col-4">
                        <label className="font-bold block mb-2">Số ngày sử dụng <span className="text-red-500">*</span></label>
                        <InputNumber value={currentPackage.so_ngay_su_dung} onValueChange={(e) => handleNumberChange(e, 'so_ngay_su_dung')} min={1} />
                    </div>

                    <div className="field col-12 md:col-4">
                        <label className="font-bold block mb-2">Tin tối đa (0 = ∞)</label>
                        <InputNumber value={currentPackage.so_tin_toi_da} onValueChange={(e) => handleNumberChange(e, 'so_tin_toi_da')} min={0} />
                    </div>

                    <div className="field col-12">
                        <label className="font-bold block mb-2">Đặc quyền nổi bật</label>
                        <Dropdown value={currentPackage.la_tin_noi_bat} options={booleanOptions} onChange={(e) => handleDropdownChange(e, 'la_tin_noi_bat')} />
                    </div>

                    <div className="field col-12">
                        <label className="font-bold block mb-2">Mô tả quyền lợi</label>
                        <InputTextarea value={currentPackage.mo_ta} onChange={handleInputChange} name="mo_ta" rows={3} autoResize placeholder="Các đặc quyền cách nhau bằng dấu phẩy..." />
                    </div>
                </div>
            </Dialog>
        </div>
    );
};

export default QuanLyGoiDichVu;