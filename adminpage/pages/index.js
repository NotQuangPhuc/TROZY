import { Button } from 'primereact/button';
import { Chart } from 'primereact/chart';
import { Column } from 'primereact/column';
import { DataTable } from 'primereact/datatable';
import { Menu } from 'primereact/menu';
import { Calendar } from 'primereact/calendar';
import { Tag } from 'primereact/tag';
import { Dialog } from 'primereact/dialog';
import { Toast } from 'primereact/toast';
import React, { useContext, useEffect, useRef, useState } from 'react';
import { LayoutContext } from '../layout/context/layoutcontext';
import axios from 'axios';

// ✅ Import thư viện xuất Excel
import * as XLSX from 'xlsx';
import { saveAs } from 'file-saver';

const Dashboard = () => {
    // --- States Thống kê ---
    const [stats, setStats] = useState({
        totalPosts: 0,
        totalRevenue: 0,
        totalUsers: 0,
        totalActivePackages: 0
    });

    const [pendingApprovals, setPendingApprovals] = useState(0);
    const [newContacts, setNewContacts] = useState(0);
    const [expiringPosts, setExpiringPosts] = useState(0);
    
    const [recentListings, setRecentListings] = useState([]);
    const [salesData, setSalesData] = useState({});
    const [notifications, setNotifications] = useState([]);
    const [loading, setLoading] = useState(false);
    
    const [selectedMonth, setSelectedMonth] = useState(null);
    const [reportModalVisible, setReportModalVisible] = useState(false);
    const [reportData, setReportData] = useState(null);
    const [reportLoading, setReportLoading] = useState(false);
    
    const { layoutConfig } = useContext(LayoutContext);
    const menuRef = useRef(null);
    const toast = useRef(null);
    const [lineOptions, setLineOptions] = useState(null);

    const API_BASE = 'http://localhost:3000/api';

    const [allData, setAllData] = useState({
        users: [],
        listings: [],
        orders: []
    });

    const filterDataByMonth = (data, date) => {
        if (!date) return data;
        
        return data.filter(item => {
            const itemDate = new Date(item.ngay_mua || item.ngay_dang || item.ngay_tao);
            return itemDate.getMonth() === date.getMonth() && 
                itemDate.getFullYear() === date.getFullYear();
        });
    };

    const initChartOptions = () => {
        const isLight = layoutConfig.colorScheme === 'light';
        const color = isLight ? '#495057' : '#ebedef';
        const gridColor = isLight ? '#ebedef' : 'rgba(160, 167, 181, .3)';

        setLineOptions({
            plugins: { legend: { labels: { color } } },
            scales: {
                x: { ticks: { color }, grid: { color: gridColor } },
                y: { ticks: { color }, grid: { color: gridColor } }
            }
        });
    };

    const buildDateParams = () => {
        if (!selectedMonth) return '';
        const month = selectedMonth.getMonth() + 1;
        const year = selectedMonth.getFullYear();
        return `&month=${month}&year=${year}`;
    };

    const fetchData = async () => {
        setLoading(true);
        try {
            const [usersRes, listingsRes, ordersRes, contactsRes] = await Promise.all([
                axios.get(`${API_BASE}/nguoi_dung/users?limit=1000`),
                axios.get(`${API_BASE}/listings/home?limit=1000`),  // ✅ Tăng limit để đếm chính xác
                axios.get(`${API_BASE}/goi-da-mua?limit=1000`),
                axios.get(`${API_BASE}/lien-he?limit=1000`).catch(() => ({ data: { data: [] } }))  // ✅ Thêm API liên hệ
            ]);

            const allUsers = usersRes.data.data || [];
            const allListings = listingsRes.data.data || [];
            const allOrders = ordersRes.data.data || [];
            const allContacts = contactsRes.data.data || [];
            
            setAllData({ users: allUsers, listings: allListings, orders: allOrders });
            
            // ✅ Tính toán cảnh báo
            const pending = allListings.filter(l => l.trang_thai === 'cho_duyet').length;
            const newContactCount = allContacts.filter(c => c.trang_thai === 'moi').length;
            
            // Tin sắp hết hạn (trong 7 ngày tới)
            const now = new Date();
            const sevenDaysLater = new Date(now);
            sevenDaysLater.setDate(now.getDate() + 7);
            const expiring = allListings.filter(l => {
                if (!l.ngay_het_han || l.trang_thai !== 'da_duyet') return false;
                const expiryDate = new Date(l.ngay_het_han);
                return expiryDate <= sevenDaysLater && expiryDate > now;
            }).length;
            
            setPendingApprovals(pending);
            setNewContacts(newContactCount);
            setExpiringPosts(expiring);
            
            // ... phần code còn lại giữ nguyên
            const filteredOrders = filterDataByMonth(allOrders, selectedMonth);
            const filteredListings = filterDataByMonth(allListings, selectedMonth);
            const filteredUsers = filterDataByMonth(allUsers, selectedMonth);

            const revenue = filteredOrders.reduce((sum, order) => sum + parseFloat(order.tong_tien || 0), 0);
            
            setStats({
                totalPosts: filteredListings.length,
                totalRevenue: revenue,
                totalUsers: filteredUsers.length,
                totalActivePackages: filteredOrders.filter(o => o.trang_thai === 'hoat_dong').length
            });

            setRecentListings(filteredListings.slice(0, 5));
            
            setNotifications(filteredOrders.slice(0, 5).map(o => ({
                user: o.ho_ten,
                action: `đã mua gói "${o.ten_goi}"`,
                amount: o.tong_tien,
                time: new Date(o.ngay_mua).toLocaleDateString('vi-VN')
            })));

            processChartData(filteredOrders);

        } catch (error) {
            console.error("Dashboard error:", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, [selectedMonth]);

    useEffect(() => {
        initChartOptions();
    }, [layoutConfig.colorScheme]);

    const processChartData = (orders) => {
        const labels = ['T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'T8', 'T9', 'T10', 'T11', 'T12'];
        const data = Array(12).fill(0);
        const displayYear = selectedMonth ? selectedMonth.getFullYear() : new Date().getFullYear();

        orders.forEach(order => {
            const date = new Date(order.ngay_mua);
            if (date.getFullYear() === displayYear) {
                data[date.getMonth()] += parseFloat(order.tong_tien || 0);
            }
        });

        setSalesData({
            labels,
            datasets: [{
                label: `Doanh thu năm ${displayYear}`,
                data,
                fill: false,
                backgroundColor: '#2f4860',
                borderColor: '#2f4860',
                tension: 0.4
            }]
        });
    };

    const formatCurrency = (v) => v?.toLocaleString('vi-VN', { style: 'currency', currency: 'VND' }) || '0 ₫';

    const handleViewAllListings = () => {
        window.location.href = 'http://localhost:3002/uikit/tindang/';
    };

    // ✅ HÀM XUẤT EXCEL GIAO DỊCH
    const handleExportTransactionsExcel = () => {
        try {
            const filteredOrders = filterDataByMonth(allData.orders, selectedMonth);
            
            if (filteredOrders.length === 0) {
                toast.current.show({
                    severity: 'warn',
                    summary: 'Không có dữ liệu',
                    detail: 'Không có giao dịch nào để xuất',
                    life: 3000
                });
                return;
            }

            const excelData = filteredOrders.map((order, index) => ({
                'STT': index + 1,
                'Mã đơn hàng': order.id || '',
                'Khách hàng': order.ho_ten || 'N/A',
                'Email': order.email || '',
                'Số điện thoại': order.so_dien_thoai || '',
                'Tên gói dịch vụ': order.ten_goi || '',
                'Số tiền': parseFloat(order.tong_tien || 0),
                'Phương thức TT': order.phuong_thuc_thanh_toan || 'N/A',
                'Trạng thái': order.trang_thai === 'hoat_dong' ? 'Đang hoạt động' : 
                            order.trang_thai === 'hoan_tat' ? 'Hoàn tất' : 
                            order.trang_thai === 'huy' ? 'Đã hủy' : order.trang_thai || 'N/A',
                'Ngày mua': order.ngay_mua ? new Date(order.ngay_mua).toLocaleString('vi-VN') : '',
                'Ngày kết thúc': order.ngay_ket_thuc ? new Date(order.ngay_ket_thuc).toLocaleString('vi-VN') : ''  // ✅ SỬA: dùng ngay_ket_thuc
            }));

            // ✅ Tạo workbook và worksheet
            const wb = XLSX.utils.book_new();
            const ws = XLSX.utils.json_to_sheet(excelData);

            // ✅ Thiết lập độ rộng cột
            ws['!cols'] = [
                { wch: 5 },   // STT
                { wch: 12 },  // Mã đơn hàng
                { wch: 20 },  // Khách hàng
                { wch: 25 },  // Email
                { wch: 15 },  // SĐT
                { wch: 25 },  // Tên gói
                { wch: 15 },  // Số tiền
                { wch: 15 },  // Phương thức TT
                { wch: 15 },  // Trạng thái
                { wch: 20 },  // Ngày mua
                { wch: 15 }   // Ngày hết hạn
            ];

            // ✅ Thêm sheet vào workbook
            const sheetName = selectedMonth 
                ? `Giao dịch ${selectedMonth.toLocaleDateString('vi-VN', { month: '2-digit', year: 'numeric' })}`
                : 'Tất cả giao dịch';
            
            XLSX.utils.book_append_sheet(wb, ws, sheetName);

            // ✅ Thêm sheet tổng hợp
            const summaryData = [
                { 'Chỉ số': 'Tổng số giao dịch', 'Giá trị': filteredOrders.length },
                { 'Chỉ số': 'Tổng doanh thu', 'Giá trị': filteredOrders.reduce((sum, o) => sum + parseFloat(o.tong_tien || 0), 0) },
                { 'Chỉ số': 'Giao dịch thành công', 'Giá trị': filteredOrders.filter(o => o.trang_thai === 'hoat_dong' || o.trang_thai === 'hoan_tat').length },
                { 'Chỉ số': 'Giao dịch đã hủy', 'Giá trị': filteredOrders.filter(o => o.trang_thai === 'huy').length },
                { 'Chỉ số': 'Giá trị trung bình', 'Giá trị': filteredOrders.reduce((sum, o) => sum + parseFloat(o.tong_tien || 0), 0) / (filteredOrders.length || 1) }
            ];
            const wsSummary = XLSX.utils.json_to_sheet(summaryData);
            wsSummary['!cols'] = [{ wch: 25 }, { wch: 20 }];
            XLSX.utils.book_append_sheet(wb, wsSummary, 'Tổng hợp');

            // ✅ Xuất file
            const wbout = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
            const blob = new Blob([wbout], { type: 'application/octet-stream' });
            
            const fileName = selectedMonth 
                ? `GiaoDich_${selectedMonth.toLocaleDateString('vi-VN', { month: '2-digit', year: 'numeric' }).replace('/', '-')}.xlsx`
                : `TatCa_GiaoDich_${new Date().toISOString().slice(0, 10)}.xlsx`;
            
            saveAs(blob, fileName);

            toast.current.show({
                severity: 'success',
                summary: 'Xuất Excel thành công',
                detail: `Đã xuất ${filteredOrders.length} giao dịch`,
                life: 3000
            });

        } catch (error) {
            console.error("Lỗi xuất Excel:", error);
            toast.current.show({
                severity: 'error',
                summary: 'Lỗi',
                detail: 'Không thể xuất file Excel',
                life: 3000
            });
        }
    };

    const handleViewRevenueReport = async () => {
        setReportModalVisible(true);
        setReportLoading(true);
        
        try {
            const dateParams = buildDateParams();
            const res = await axios.get(`${API_BASE}/goi-da-mua/report?summary=true${dateParams}`);
            setReportData(res.data);
        } catch (error) {
            console.error("Lỗi fetch report:", error);
            setReportData({
                totalRevenue: stats.totalRevenue,
                totalOrders: notifications.length,
                averageOrder: stats.totalRevenue / (notifications.length || 1)
            });
        } finally {
            setReportLoading(false);
        }
    };

    // ✅ Footer cho modal báo cáo - có nút xuất Excel
    const reportModalFooter = (
        <div className="flex justify-content-end gap-2">
            <Button label="Đóng" severity="secondary" onClick={() => setReportModalVisible(false)} />
            <Button 
                label="Xuất Excel" 
                icon="pi pi-file-excel" 
                severity="success" 
                outlined 
                onClick={handleExportTransactionsExcel}
            />
        </div>
    );

    return (
        <div className="grid">
            {/* ✅ Thêm Toast */}
            <Toast ref={toast} />

            {/* Header & Filter */}
            <div className="col-12">
                <div className="card flex flex-column md:flex-row md:align-items-center justify-content-between gap-3">
                    <div>
                        <h4 className="m-0 font-bold text-primary uppercase">Trung tâm điều khiển Trozy</h4>
                        <small className="text-500">Thống kê dữ liệu hệ thống nhà trọ thời gian thực</small>
                    </div>
                    <div className="flex gap-2">
                        <Calendar 
                            value={selectedMonth} 
                            onChange={(e) => setSelectedMonth(e.value)} 
                            view="month" 
                            dateFormat="mm/yy" 
                            placeholder="Lọc theo tháng" 
                            className="w-12rem"
                            showIcon
                        />
                        <Button 
                            icon="pi pi-refresh" 
                            outlined 
                            onClick={fetchData} 
                            loading={loading} 
                            tooltip="Tải lại dữ liệu"
                        />
                    </div>
                </div>
            </div>

            {/* KPI Cards */}
            <div className="col-12 lg:col-6 xl:col-3">
                <div className="card mb-0 border-left-3 border-blue-500 shadow-1">
                    <div className="flex justify-content-between mb-3">
                        <div>
                            <span className="block text-500 font-medium mb-3">Tổng Tin Đăng</span>
                            <div className="text-900 font-bold text-2xl">{stats.totalPosts}</div>
                        </div>
                        <div className="flex align-items-center justify-content-center bg-blue-100 border-round" style={{ width: '2.5rem', height: '2.5rem' }}>
                            <i className="pi pi-home text-blue-500 text-xl" />
                        </div>
                    </div>
                    <span className="text-green-500 font-medium">Bất động sản </span>
                    <span className="text-500">đang quản lý</span>
                </div>
            </div>

            <div className="col-12 lg:col-6 xl:col-3">
                <div className="card mb-0 border-left-3 border-orange-500 shadow-1">
                    <div className="flex justify-content-between mb-3">
                        <div>
                            <span className="block text-500 font-medium mb-3">Doanh Thu Gói</span>
                            <div className="text-900 font-bold text-2xl">{formatCurrency(stats.totalRevenue)}</div>
                        </div>
                        <div className="flex align-items-center justify-content-center bg-orange-100 border-round" style={{ width: '2.5rem', height: '2.5rem' }}>
                            <i className="pi pi-wallet text-orange-500 text-xl" />
                        </div>
                    </div>
                    <span className="text-green-500 font-medium">Tổng cộng </span>
                    <span className="text-500">từ trước tới nay</span>
                </div>
            </div>

            <div className="col-12 lg:col-6 xl:col-3">
                <div className="card mb-0 border-left-3 border-cyan-500 shadow-1">
                    <div className="flex justify-content-between mb-3">
                        <div>
                            <span className="block text-500 font-medium mb-3">Thành Viên</span>
                            <div className="text-900 font-bold text-2xl">{stats.totalUsers}</div>
                        </div>
                        <div className="flex align-items-center justify-content-center bg-cyan-100 border-round" style={{ width: '2.5rem', height: '2.5rem' }}>
                            <i className="pi pi-users text-cyan-500 text-xl" />
                        </div>
                    </div>
                    <span className="text-blue-500 font-medium">Chủ nhà & </span>
                    <span className="text-500">Người thuê</span>
                </div>
            </div>

            <div className="col-12 lg:col-6 xl:col-3">
                <div className="card mb-0 border-left-3 border-purple-500 shadow-1">
                    <div className="flex justify-content-between mb-3">
                        <div>
                            <span className="block text-500 font-medium mb-3">Gói Đang Active</span>
                            <div className="text-900 font-bold text-2xl">{stats.totalActivePackages}</div>
                        </div>
                        <div className="flex align-items-center justify-content-center bg-purple-100 border-round" style={{ width: '2.5rem', height: '2.5rem' }}>
                            <i className="pi pi-bolt text-purple-500 text-xl" />
                        </div>
                    </div>
                    <span className="text-purple-500 font-medium">Gói dịch vụ </span>
                    <span className="text-500">đang hiệu lực</span>
                </div>
            </div>

            {/* Recent Listings Table */}
            <div className="col-12 xl:col-7">
                <div className="card">
                    <div className="flex justify-content-between align-items-center mb-5">
                        <h5 className="m-0 font-bold">Tin đăng mới nhất</h5>
                        <Button 
                            label="Xem tất cả" 
                            icon="pi pi-arrow-right" 
                            iconPos="right" 
                            className="p-button-text p-button-sm" 
                            onClick={handleViewAllListings}
                        />
                    </div>
                    <DataTable 
                        value={recentListings} 
                        rows={5} 
                        paginator 
                        className="p-datatable-sm shadow-1 border-round overflow-hidden"
                        emptyMessage="Không có tin đăng nào"
                    >
                        <Column field="tieu_de" header="Tiêu đề" sortable style={{ width: '40%' }} className="font-semibold" body={(d) => (
                            <span className="text-900" title={d.tieu_de}>{d.tieu_de?.substring(0, 40)}{d.tieu_de?.length > 40 ? '...' : ''}</span>
                        )} />
                        <Column field="ten_tinh" header="Khu vực" />
                        <Column field="gia" header="Giá" body={(d) => <span className="text-green-600 font-bold">{d.gia?.toLocaleString()} Tr</span>} />
                        <Column field="trang_thai" header="Trạng thái" body={(d) => (
                            <Tag value={d.trang_thai === 'da_duyet' ? 'Đã đăng' : 'Chờ duyệt'} 
                                 severity={d.trang_thai === 'da_duyet' ? 'success' : 'warning'} rounded />
                        )} />
                    </DataTable>
                </div>

                <div className="card">
                    <h5 className="font-bold mb-4 text-primary">Biểu đồ tăng trưởng doanh thu</h5>
                    {selectedMonth && (
                        <Tag value={`Đang lọc: ${selectedMonth.toLocaleDateString('vi-VN', { month: 'long', year: 'numeric' })}`} 
                             severity="info" className="mb-3" onRemove={() => setSelectedMonth(null)} removable />
                    )}
                    <Chart type="line" data={salesData} options={lineOptions} style={{ position: 'relative', width: '100%', height: '300px' }} />
                </div>
            </div>

            {/* Notifications / Activities */}
            <div className="col-12 xl:col-5">
                <div className="card shadow-2 border-round-xl">
                    <div className="flex align-items-center justify-content-between mb-4">
                        <h5 className="m-0 font-bold">Giao dịch gần đây</h5>
                        <Button type="button" icon="pi pi-ellipsis-v" className="p-button-rounded p-button-text p-button-plain" onClick={(e) => menuRef.current.toggle(e)} />
                        <Menu ref={menuRef} popup model={[
                            { label: 'Xuất báo cáo', icon: 'pi pi-file-excel', command: handleExportTransactionsExcel }, 
                            { label: 'Xem chi tiết', icon: 'pi pi-chart-bar', command: handleViewRevenueReport },
                            { label: 'Tải lại', icon: 'pi pi-refresh', command: fetchData }
                        ]} />
                    </div>

                    <ul className="p-0 mx-0 mt-0 mb-4 list-none">
                        {notifications.length > 0 ? notifications.map((notif, index) => (
                            <li key={index} className="flex align-items-center py-3 border-bottom-1 surface-border">
                                <div className="w-3rem h-3rem flex align-items-center justify-content-center bg-blue-100 border-circle mr-3 flex-shrink-0">
                                    <i className="pi pi-shopping-cart text-xl text-blue-500" />
                                </div>
                                <div className="flex flex-column flex-1">
                                    <div className="flex justify-content-between align-items-center mb-1">
                                        <span className="text-900 font-bold">{notif.user}</span>
                                        <small className="text-500 font-medium">{notif.time}</small>
                                    </div>
                                    <span className="text-700 line-height-3">
                                        {notif.action} với số tiền <span className="text-blue-500 font-bold">{formatCurrency(notif.amount)}</span>
                                    </span>
                                </div>
                            </li>
                        )) : (
                            <li className="py-3 text-center text-500">Chưa có giao dịch nào</li>
                        )}
                    </ul>
                    
                    <Button 
                        label="Xem báo cáo doanh thu" 
                        severity="info" 
                        outlined 
                        className="w-full mt-3" 
                        icon="pi pi-chart-bar"
                        onClick={handleViewRevenueReport}
                    />
                </div>
                
                {/* ✅ Card Cảnh báo cần xử lý */}
                <div className="card mt-4 border-round-xl shadow-4 p-0 overflow-hidden" 
                    style={{ background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' }}>
                    <div className="p-4 text-white">
                        <div className="flex align-items-center justify-content-between mb-3">
                            <div className="flex align-items-center gap-2">
                                <i className="pi pi-bell text-xl" />
                                <span className="text-lg font-bold">Cảnh báo cần xử lý</span>
                            </div>
                            <Tag 
                                value={`${pendingApprovals + newContacts + expiringPosts} mục`} 
                                severity="danger" 
                                rounded 
                            />
                        </div>

                        <div className="flex flex-column gap-2">
                            {/* Tin chờ duyệt */}
                            <div 
                                className="flex align-items-center justify-content-between p-2 border-round hover:bg-white-alpha-20 cursor-pointer transition-duration-200"
                                onClick={() => window.location.href = 'http://localhost:3002/uikit/tindang'}
                            >
                                <div className="flex align-items-center gap-2">
                                    <div className="w-2rem h-2rem flex align-items-center justify-content-center bg-yellow-400 border-circle">
                                        <i className="pi pi-clock text-sm text-white" />
                                    </div>
                                    <span className="font-medium">Tin chờ duyệt</span>
                                </div>
                                <div className="flex align-items-center gap-2">
                                    <span className="font-bold text-lg">{pendingApprovals}</span>
                                    <i className="pi pi-arrow-right text-sm opacity-70" />
                                </div>
                            </div>

                            {/* Liên hệ mới */}
                            <div 
                                className="flex align-items-center justify-content-between p-2 border-round hover:bg-white-alpha-20 cursor-pointer transition-duration-200"
                                onClick={() => window.location.href = 'http://localhost:3002/uikit/lienhe'}
                            >
                                <div className="flex align-items-center gap-2">
                                    <div className="w-2rem h-2rem flex align-items-center justify-content-center bg-blue-400 border-circle">
                                        <i className="pi pi-inbox text-sm text-white" />
                                    </div>
                                    <span className="font-medium">Liên hệ mới</span>
                                </div>
                                <div className="flex align-items-center gap-2">
                                    <span className="font-bold text-lg">{newContacts}</span>
                                    <i className="pi pi-arrow-right text-sm opacity-70" />
                                </div>
                            </div>

                            {/* Tin sắp hết hạn */}
                            <div 
                                className="flex align-items-center justify-content-between p-2 border-round hover:bg-white-alpha-20 cursor-pointer transition-duration-200"
                                onClick={() => window.location.href = 'http://localhost:3002/uikit/tindang'}
                            >
                                <div className="flex align-items-center gap-2">
                                    <div className="w-2rem h-2rem flex align-items-center justify-content-center bg-orange-400 border-circle">
                                        <i className="pi pi-exclamation-triangle text-sm text-white" />
                                    </div>
                                    <span className="font-medium">Tin sắp hết hạn</span>
                                </div>
                                <div className="flex align-items-center gap-2">
                                    <span className="font-bold text-lg">{expiringPosts}</span>
                                    <i className="pi pi-arrow-right text-sm opacity-70" />
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* MODAL BÁO CÁO DOANH THU */}
            <Dialog 
                header="📊 Báo cáo doanh thu" 
                visible={reportModalVisible} 
                style={{ width: '50vw' }} 
                onHide={() => setReportModalVisible(false)}
                footer={reportModalFooter}
                breakpoints={{ '960px': '75vw', '640px': '90vw' }}
            >
                {reportLoading ? (
                    <div className="flex justify-content-center py-5">
                        <i className="pi pi-spin pi-spinner text-3xl text-primary" />
                    </div>
                ) : reportData ? (
                    <div className="grid">
                        <div className="col-12 md:col-4">
                            <div className="p-3 bg-blue-50 border-round text-center">
                                <div className="text-2xl font-bold text-blue-600">{formatCurrency(reportData.totalRevenue)}</div>
                                <div className="text-500 text-sm">Tổng doanh thu</div>
                            </div>
                        </div>
                        <div className="col-12 md:col-4">
                            <div className="p-3 bg-green-50 border-round text-center">
                                <div className="text-2xl font-bold text-green-600">{reportData.totalOrders || 0}</div>
                                <div className="text-500 text-sm">Số đơn hàng</div>
                            </div>
                        </div>
                        <div className="col-12 md:col-4">
                            <div className="p-3 bg-orange-50 border-round text-center">
                                <div className="text-2xl font-bold text-orange-600">{formatCurrency(reportData.averageOrder || 0)}</div>
                                <div className="text-500 text-sm">Giá trị trung bình</div>
                            </div>
                        </div>
                        
                        {selectedMonth && (
                            <div className="col-12 mt-3">
                                <Tag value={`Báo cáo tháng ${selectedMonth.toLocaleDateString('vi-VN', { month: 'long', year: 'numeric' })}`} severity="info" />
                            </div>
                        )}
                    </div>
                ) : (
                    <div className="text-center py-5 text-500">Không có dữ liệu báo cáo</div>
                )}
            </Dialog>
        </div>
    );
};

export default Dashboard;