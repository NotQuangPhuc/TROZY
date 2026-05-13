import { Button } from 'primereact/button';
import { Chart } from 'primereact/chart';
import { Column } from 'primereact/column';
import { DataTable } from 'primereact/datatable';
import { Menu } from 'primereact/menu';
import { Calendar } from 'primereact/calendar';
import { Tag } from 'primereact/tag';
import React, { useContext, useEffect, useRef, useState } from 'react';
import { LayoutContext } from '../layout/context/layoutcontext';
import axios from 'axios';

const Dashboard = () => {
    // --- States Thống kê ---
    const [stats, setStats] = useState({
        totalPosts: 0,
        totalRevenue: 0,
        totalUsers: 0,
        totalActivePackages: 0
    });
    
    const [recentListings, setRecentListings] = useState([]);
    const [salesData, setSalesData] = useState({});
    const [notifications, setNotifications] = useState([]);
    const [loading, setLoading] = useState(false);
    
    const { layoutConfig } = useContext(LayoutContext);
    const menuRef = useRef(null);
    const [lineOptions, setLineOptions] = useState(null);

    // --- Filter States ---
    const [dateRange, setDateRange] = useState(null);
    const [selectedMonth, setSelectedMonth] = useState(null);

    const API_BASE = 'http://localhost:3000/api';

    // --- Logic khởi tạo biểu đồ ---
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

    // --- Fetch & Process Data ---
    const fetchData = async () => {
        setLoading(true);
        try {
            // 1. Lấy dữ liệu Người dùng & Tin đăng
            const [usersRes, listingsRes, ordersRes] = await Promise.all([
                axios.get(`${API_BASE}/nguoi_dung/users`),
                axios.get(`${API_BASE}/listings/home`),
                axios.get(`${API_BASE}/goi-da-mua?limit=1000`)
            ]);

            const allUsers = usersRes.data.data || [];
            const allListings = listingsRes.data.data || [];
            const allOrders = ordersRes.data.data || [];

            // 2. Tính toán doanh thu & lọc dữ liệu
            const revenue = allOrders.reduce((sum, order) => sum + parseFloat(order.tong_tien || 0), 0);
            
            setStats({
                totalPosts: allListings.length,
                totalRevenue: revenue,
                totalUsers: allUsers.length,
                totalActivePackages: allOrders.filter(o => o.trang_thai === 'hoat_dong').length
            });

            setRecentListings(allListings.slice(0, 5));
            
            // 3. Xử lý thông báo (Các đơn hàng mới nhất)
            setNotifications(allOrders.slice(0, 5).map(o => ({
                user: o.ho_ten,
                action: `đã mua gói "${o.ten_goi}"`,
                amount: o.tong_tien,
                time: new Date(o.ngay_mua).toLocaleDateString('vi-VN')
            })));

            // 4. Xử lý biểu đồ doanh thu theo tháng (12 tháng gần nhất)
            processChartData(allOrders);

        } catch (error) {
            console.error("Dashboard error:", error);
        } finally {
            setLoading(false);
        }
    };

    const processChartData = (orders) => {
        const labels = ['T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'T8', 'T9', 'T10', 'T11', 'T12'];
        const data = Array(12).fill(0);
        const currentYear = new Date().getFullYear();

        orders.forEach(order => {
            const date = new Date(order.ngay_mua);
            if (date.getFullYear() === currentYear) {
                data[date.getMonth()] += parseFloat(order.tong_tien || 0);
            }
        });

        setSalesData({
            labels,
            datasets: [{
                label: `Doanh thu năm ${currentYear}`,
                data,
                fill: false,
                backgroundColor: '#2f4860',
                borderColor: '#2f4860',
                tension: 0.4
            }]
        });
    };

    useEffect(() => {
        fetchData();
        initChartOptions();
    }, [layoutConfig.colorScheme]);

    const formatCurrency = (v) => v.toLocaleString('vi-VN', { style: 'currency', currency: 'VND' });

    return (
        <div className="grid">
            {/* Header & Filter */}
            <div className="col-12">
                <div className="card flex flex-column md:flex-row md:align-items-center justify-content-between gap-3">
                    <div>
                        <h4 className="m-0 font-bold text-primary uppercase">Trung tâm điều khiển Trozy</h4>
                        <small className="text-500">Thống kê dữ liệu hệ thống nhà trọ thời gian thực</small>
                    </div>
                    <div className="flex gap-2">
                        <Calendar value={selectedMonth} onChange={(e) => setSelectedMonth(e.value)} view="month" dateFormat="mm/yy" placeholder="Lọc theo tháng" className="w-12rem" />
                        <Button icon="pi pi-refresh" outlined onClick={fetchData} loading={loading} />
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
                        <Button label="Xem tất cả" icon="pi pi-arrow-right" iconPos="right" className="p-button-text p-button-sm" />
                    </div>
                    <DataTable value={recentListings} rows={5} paginator className="p-datatable-sm shadow-1 border-round overflow-hidden">
                        <Column field="tieu_de" header="Tiêu đề" sortable style={{ width: '40%' }} className="font-semibold" />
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
                    <Chart type="line" data={salesData} options={lineOptions} style={{ position: 'relative', width: '100%' }} />
                </div>
            </div>

            {/* Notifications / Activities */}
            <div className="col-12 xl:col-5">
                <div className="card shadow-2 border-round-xl">
                    <div className="flex align-items-center justify-content-between mb-4">
                        <h5 className="m-0 font-bold">Giao dịch gần đây</h5>
                        <Button type="button" icon="pi pi-ellipsis-v" className="p-button-rounded p-button-text p-button-plain" onClick={(e) => menuRef.current.toggle(e)} />
                        <Menu ref={menuRef} popup model={[{ label: 'Xuất báo cáo', icon: 'pi pi-file-excel' }, { label: 'Tải lại', icon: 'pi pi-refresh' }]} />
                    </div>

                    <ul className="p-0 mx-0 mt-0 mb-4 list-none">
                        {notifications.map((notif, index) => (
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
                        ))}
                    </ul>
                    <Button label="Xem báo cáo doanh thu" severity="info" outlined className="w-full mt-3" />
                </div>
                
                {/* Một Card nhỏ phụ về người dùng */}
                <div className="card mt-4 bg-primary text-white border-round-xl shadow-4 p-4">
                    <div className="flex justify-content-between align-items-start">
                        <div>
                            <div className="text-xl font-bold mb-2">Hệ thống ổn định</div>
                            <p className="m-0 opacity-80">Chào mừng Admin trở lại. Bạn có <b>{stats.totalUsers}</b> người dùng và <b>{stats.totalPosts}</b> tin đăng cần quản lý.</p>
                        </div>
                        <i className="pi pi-shield text-4xl opacity-50"></i>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Dashboard;