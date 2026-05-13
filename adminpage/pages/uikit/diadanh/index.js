import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { InputText } from 'primereact/inputtext';
import { Button } from 'primereact/button';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { confirmDialog } from 'primereact/confirmdialog';
import { Dialog } from 'primereact/dialog';
import { Toast } from 'primereact/toast';
import { Checkbox } from 'primereact/checkbox';
import { Tag } from 'primereact/tag';

const API_BASE_URL = 'http://localhost:3000/api';

const QuanLyDiaDiem = () => {
    const [tinhThanhs, setTinhThanhs] = useState([]);
    const [tinhThanh, setTinhThanh] = useState({ id: null, ten: '', slug: '', hien_thi: true });
    const [dialogTinhVisible, setDialogTinhVisible] = useState(false);
    const [isEditTinhMode, setIsEditTinhMode] = useState(false);
    const [errorsTinh, setErrorsTinh] = useState({});
    const [searchTermTinh, setSearchTermTinh] = useState('');
    const [showHidden, setShowHidden] = useState(false);

    const [quanHuyens, setQuanHuyens] = useState([]);
    const [quanHuyen, setQuanHuyen] = useState({ id: null, tinh_id: null, ten: '' });
    const [dialogQHVisible, setDialogQHVisible] = useState(false);
    const [dialogAddEditQHVisible, setDialogAddEditQHVisible] = useState(false);
    const [isEditQHMode, setIsEditQHMode] = useState(false);
    const [selectedTinhForQH, setSelectedTinhForQH] = useState(null);
    const [errorsQH, setErrorsQH] = useState({});

    const toast = useRef(null);

    useEffect(() => {
        fetchTinhThanhs();
    }, [showHidden]);

    const fetchTinhThanhs = async () => {
        try {
            let url = showHidden ? `${API_BASE_URL}/admin/tinh-thanh` : `${API_BASE_URL}/tinh-thanh`;
            const response = await axios.get(url);
            setTinhThanhs(response.data.data || []);
        } catch (error) {
            showToast('error', 'Lỗi', 'Không thể tải danh sách tỉnh/thành');
        }
    };

    const showToast = (sev, sum, det) => toast.current.show({ severity: sev, summary: sum, detail: det, life: 3000 });

    const openEditTinhDialog = (rowData) => {
        setTinhThanh({
            ...rowData,
            // SỬA LỖI CHECKBOX: Ép kiểu dữ liệu hien_thi về true/false để Checkbox nhận diện đúng
            hien_thi: rowData.hien_thi === 1 || rowData.hien_thi === true
        });
        setIsEditTinhMode(true);
        setDialogTinhVisible(true);
        setErrorsTinh({});
    };

    const saveTinhThanh = async () => {
        if (!tinhThanh.ten.trim()) {
            setErrorsTinh({ ten: 'Tên không được để trống.' });
            return;
        }
        try {
            const data = { ...tinhThanh, ten: tinhThanh.ten.trim() };
            if (isEditTinhMode) {
                await axios.put(`${API_BASE_URL}/tinh-thanh/${tinhThanh.id}`, data);
                showToast('success', 'Thành công', 'Cập nhật thành công');
            } else {
                await axios.post(`${API_BASE_URL}/tinh-thanh`, data);
                showToast('success', 'Thành công', 'Thêm mới thành công');
            }
            fetchTinhThanhs();
            setDialogTinhVisible(false);
        } catch (error) {
            showToast('error', 'Lỗi', error.response?.data?.message || 'Có lỗi xảy ra');
        }
    };

    const toggleVisibility = (rowData) => {
        confirmDialog({
            message: `Bạn có chắc muốn ${!rowData.hien_thi ? 'hiển thị' : 'ẩn'} "${rowData.ten}"?`,
            header: 'Xác nhận trạng thái',
            icon: 'pi pi-exclamation-triangle',
            accept: async () => {
                try {
                    await axios.put(`${API_BASE_URL}/tinh-thanh/${rowData.id}`, { hien_thi: !rowData.hien_thi });
                    showToast('success', 'Thành công', 'Đã cập nhật trạng thái');
                    fetchTinhThanhs();
                } catch (error) {
                    showToast('error', 'Lỗi', 'Không thể cập nhật');
                }
            }
        });
    };

    const deleteTinhThanhHard = (rowData) => {
        confirmDialog({
            message: `Xóa vĩnh viễn "${rowData.ten}"? Thao tác này không thể hoàn tác!`,
            header: 'Cảnh báo nguy hiểm',
            icon: 'pi pi-info-circle',
            acceptClassName: 'p-button-danger',
            accept: async () => {
                try {
                    await axios.delete(`${API_BASE_URL}/admin/tinh-thanh/${rowData.id}`);
                    showToast('success', 'Thành công', 'Đã xóa vĩnh viễn');
                    fetchTinhThanhs();
                } catch (error) {
                    showToast('error', 'Lỗi', 'Không thể xóa');
                }
            }
        });
    };

    const fetchQuanHuyensByTinh = async (tinhId) => {
        try {
            const res = await axios.get(`${API_BASE_URL}/quan-huyen`, { params: { tinh_id: tinhId } });
            setQuanHuyens(res.data.data || []);
        } catch (error) {
            showToast('error', 'Lỗi', 'Không thể tải quận/huyện');
        }
    };

    const saveQuanHuyen = async () => {
        if (!quanHuyen.ten.trim()) {
            setErrorsQH({ ten: 'Tên không được để trống.' });
            return;
        }
        try {
            const data = { tinh_id: selectedTinhForQH.id, ten: quanHuyen.ten.trim() };
            if (isEditQHMode) {
                await axios.put(`${API_BASE_URL}/quan-huyen/${quanHuyen.id}`, data);
            } else {
                await axios.post(`${API_BASE_URL}/quan-huyen`, data);
            }
            showToast('success', 'Thành công', 'Lưu quận/huyện thành công');
            fetchQuanHuyensByTinh(selectedTinhForQH.id);
            setDialogAddEditQHVisible(false);
        } catch (error) {
            showToast('error', 'Lỗi', 'Có lỗi xảy ra');
        }
    };

    const deleteQuanHuyen = (rowData) => {
        confirmDialog({
            message: `Xóa quận/huyện "${rowData.ten}"?`,
            header: 'Xác nhận xóa',
            icon: 'pi pi-trash',
            accept: async () => {
                try {
                    await axios.delete(`${API_BASE_URL}/quan-huyen/${rowData.id}`);
                    showToast('success', 'Thành công', 'Đã xóa');
                    fetchQuanHuyensByTinh(selectedTinhForQH.id);
                } catch (error) {
                    showToast('error', 'Lỗi', 'Không thể xóa');
                }
            }
        });
    };

    const actionTinhTemplate = (rowData) => (
        <div className="flex gap-2 justify-content-center">
            <Button icon={rowData.hien_thi ? "pi pi-eye-slash" : "pi pi-eye"} rounded outlined severity={rowData.hien_thi ? 'warning' : 'success'} size="small" onClick={() => toggleVisibility(rowData)} tooltip="Ẩn/Hiện" />
            <Button icon="pi pi-pencil" rounded outlined severity="info" size="small" onClick={() => openEditTinhDialog(rowData)} tooltip="Sửa" />
            <Button icon="pi pi-map" rounded outlined severity="help" size="small" onClick={() => { setSelectedTinhForQH(rowData); fetchQuanHuyensByTinh(rowData.id); setDialogQHVisible(true); }} tooltip="Quận/Huyện" />
            {!rowData.hien_thi && <Button icon="pi pi-trash" rounded outlined severity="danger" size="small" onClick={() => deleteTinhThanhHard(rowData)} tooltip="Xóa vĩnh viễn" />}
        </div>
    );

    const filteredData = tinhThanhs.filter(t => t.ten.toLowerCase().includes(searchTermTinh.toLowerCase()));

    return (
        <div className="card shadow-2 border-round-xl p-4 m-3">
            <Toast ref={toast} />

            <div className="flex flex-column mb-4">
                <div className="flex flex-column md:flex-row md:justify-content-between md:align-items-center">
                    <h2 className="m-0 text-primary font-bold">Quản Lý Địa Danh</h2>
                    
                    {/* Căn chỉnh thanh tìm kiếm bên trái nút thêm */}
                    <div className="flex gap-2 mt-3 md:mt-0">
                        <span className="p-input-icon-left w-full md:w-20rem">
                            <i className="pi pi-search" />
                            <InputText 
                                placeholder="Tìm kiếm tỉnh/thành..." 
                                value={searchTermTinh} 
                                onChange={(e) => setSearchTermTinh(e.target.value)} 
                                className="w-full" 
                            />
                        </span>
                        <Button 
                            label="Thêm Tỉnh/Thành" 
                            icon="pi pi-plus" 
                            onClick={() => { setTinhThanh({ ten: '', slug: '', hien_thi: true }); setIsEditTinhMode(false); setDialogTinhVisible(true); }} 
                        />
                    </div>
                </div>

                {/* Di chuyển nút checkbox xuống dưới chữ tiêu đề */}
                <div className="flex align-items-center gap-2 mt-2 bg-gray-50 p-2 border-round w-max">
                    <Checkbox inputId="showHidden" checked={showHidden} onChange={(e) => setShowHidden(e.checked)} />
                    <label htmlFor="showHidden" className="text-sm cursor-pointer select-none font-medium">Hiện các tỉnh đã ẩn</label>
                </div>
            </div>

            <DataTable value={filteredData} paginator rows={10} className="p-datatable-sm" stripedRows responsiveLayout="scroll">
                <Column header="STT" body={(d, o) => o.rowIndex + 1} style={{ width: '4rem', textAlign: 'center' }} />
                <Column field="ten" header="Tên Tỉnh/Thành" sortable className="font-bold text-700" />
                <Column field="slug" header="Slug" />
                <Column header="Trạng thái" body={(r) => <Tag value={r.hien_thi ? "Hiển thị" : "Đã ẩn"} severity={r.hien_thi ? "success" : "danger"} rounded />} style={{ width: '10rem', textAlign: 'center' }} />
                <Column header="Thao tác" body={actionTinhTemplate} style={{ width: '15rem', textAlign: 'center' }} />
            </DataTable>

            {/* Dialog Tỉnh/Thành */}
            <Dialog header={isEditTinhMode ? "Cập nhật Tỉnh/Thành" : "Thêm Tỉnh/Thành"} visible={dialogTinhVisible} style={{ width: '450px' }} onHide={() => setDialogTinhVisible(false)} modal footer={
                <div className="mt-2">
                    <Button label="Hủy" onClick={() => setDialogTinhVisible(false)} className="p-button-text text-600" />
                    <Button label="Lưu thông tin" icon="pi pi-check" onClick={saveTinhThanh} />
                </div>
            }>
                <div className="p-fluid">
                    <div className="field mb-3">
                        <label className="font-bold mb-2 block">Tên Tỉnh/Thành *</label>
                        <InputText value={tinhThanh.ten} onChange={(e) => setTinhThanh({...tinhThanh, ten: e.target.value})} className={errorsTinh.ten ? 'p-invalid' : ''} />
                        {errorsTinh.ten && <small className="p-error block">{errorsTinh.ten}</small>}
                    </div>
                    <div className="field mb-3">
                        <label className="font-bold mb-2 block">Slug</label>
                        <InputText value={tinhThanh.slug} onChange={(e) => setTinhThanh({...tinhThanh, slug: e.target.value})} placeholder="Để trống tự tạo" />
                    </div>
                    <div className="field-checkbox flex align-items-center gap-2 p-3 bg-bluegray-50 border-round">
                        <Checkbox 
                            inputId="ht" 
                            checked={tinhThanh.hien_thi} 
                            onChange={(e) => setTinhThanh({...tinhThanh, hien_thi: e.checked})} 
                        />
                        <label htmlFor="ht" className="cursor-pointer font-semibold">Hiển thị công khai trên hệ thống</label>
                    </div>
                </div>
            </Dialog>

            {/* Dialog Quận/Huyện */}
            <Dialog header={<span><i className="pi pi-map-marker mr-2"></i>Quận/Huyện thuộc: <b>{selectedTinhForQH?.ten}</b></span>} visible={dialogQHVisible} style={{ width: '60vw' }} onHide={() => setDialogQHVisible(false)} modal>
                <div className="flex justify-content-end mb-3">
                    <Button label="Thêm mới Quận/Huyện" icon="pi pi-plus" size="small" severity="success" onClick={() => { setQuanHuyen({ten: ''}); setIsEditQHMode(false); setDialogAddEditQHVisible(true); }} />
                </div>
                <DataTable value={quanHuyens} paginator rows={5} className="p-datatable-sm shadow-1 border-round" emptyMessage="Không có quận/huyện nào.">
                    <Column field="id" header="ID" style={{ width: '5rem' }} />
                    <Column field="ten" header="Tên Quận/Huyện" sortable />
                    <Column header="Thao tác" body={(r) => (
                        <div className="flex gap-2">
                            <Button icon="pi pi-pencil" rounded outlined size="small" severity="info" onClick={() => { setQuanHuyen(r); setIsEditQHMode(true); setDialogAddEditQHVisible(true); }} />
                            <Button icon="pi pi-trash" rounded outlined size="small" severity="danger" onClick={() => deleteQuanHuyen(r)} />
                        </div>
                    )} style={{ width: '8rem' }} />
                </DataTable>
            </Dialog>

            {/* Dialog Add/Edit Quận Huyện */}
            <Dialog header={isEditQHMode ? "Sửa Quận/Huyện" : "Thêm Quận/Huyện"} visible={dialogAddEditQHVisible} style={{ width: '350px' }} onHide={() => setDialogAddEditQHVisible(false)} modal footer={
                <div>
                    <Button label="Hủy" onClick={() => setDialogAddEditQHVisible(false)} className="p-button-text" />
                    <Button label="Xác nhận" icon="pi pi-check" onClick={saveQuanHuyen} />
                </div>
            }>
                <div className="p-fluid">
                    <div className="field">
                        <label className="font-bold block mb-2">Tên Quận/Huyện *</label>
                        <InputText value={quanHuyen.ten} onChange={(e) => setQuanHuyen({...quanHuyen, ten: e.target.value})} className={errorsQH.ten ? 'p-invalid' : ''} />
                        {errorsQH.ten && <small className="p-error">{errorsQH.ten}</small>}
                    </div>
                </div>
            </Dialog>
        </div>
    );
};

export default QuanLyDiaDiem;