import getConfig from 'next/config';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { classNames } from 'primereact/utils';
import React, { forwardRef, useContext, useImperativeHandle, useRef, useEffect, useState } from 'react';
import { LayoutContext } from './context/layoutcontext';
import { ConfirmDialog, confirmDialog } from 'primereact/confirmdialog';
import { Avatar } from 'primereact/avatar';
import { Badge } from 'primereact/badge';
import { Button } from 'primereact/button';
import { Divider } from 'primereact/divider';

const AppTopbar = forwardRef((props, ref) => {
    const { layoutConfig, layoutState, onMenuToggle, showProfileSidebar } = useContext(LayoutContext);
    const menubuttonRef = useRef(null);
    const topbarmenuRef = useRef(null);
    const topbarmenubuttonRef = useRef(null);
    const contextPath = getConfig().publicRuntimeConfig.contextPath;
    const router = useRouter();

    const [adminUser, setAdminUser] = useState(null);
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [avatarUrl, setAvatarUrl] = useState(null);

    // ✅ Load thông tin admin từ localStorage
    useEffect(() => {
        // ✅ Thử cả 2 keys: 'admin_user' và 'user'
        const storedAdmin = localStorage.getItem('admin_user') || localStorage.getItem('user');
        
        if (storedAdmin) {
            try {
                const user = JSON.parse(storedAdmin);
                
                // ✅ DEBUG: Log toàn bộ user
                console.log('👤 User từ localStorage:', user);
                console.log('🖼️ anh_dai_dien:', user.anh_dai_dien);
                console.log('🔑 vai_tro:', user.vai_tro);
                
                const loginTime = new Date(user.loginTime || new Date());
                const now = new Date();
                const hoursDiff = (now - loginTime) / (1000 * 60 * 60);
                
                if (hoursDiff < 24 && user.vai_tro === 'quan_tri') {
                    setAdminUser(user);
                    setIsAuthenticated(true);
                    
                    // ✅ Xử lý avatar
                    if (user.anh_dai_dien) {
                        if (user.anh_dai_dien.startsWith('http')) {
                            setAvatarUrl(user.anh_dai_dien);
                        } else {
                            const backendUrl = 'http://localhost:3000';
                            const cleanPath = user.anh_dai_dien.startsWith('/') 
                                ? user.anh_dai_dien 
                                : `/${user.anh_dai_dien}`;
                            setAvatarUrl(`${backendUrl}${cleanPath}`);
                        }
                    } else {
                        console.log('⚠️ Không có anh_dai_dien, dùng UI Avatars');
                    }
                } else {
                    handleLogout();
                }
            } catch (e) {
                console.error('❌ Lỗi parse user:', e);
                handleLogout();
            }
        }
    }, []);

    const performLogout = () => {
        localStorage.removeItem('admin_user');
        localStorage.removeItem('user');
        localStorage.removeItem('token');
        setAdminUser(null);
        setIsAuthenticated(false);
        setAvatarUrl(null);
        router.push('/auth/login');
    };

    const confirmLogout = () => {
        confirmDialog({
            message: `Bạn có chắc chắn muốn đăng xuất khỏi tài khoản "${adminUser?.ho_ten || 'Admin'}"?`,
            header: 'Xác nhận Đăng xuất',
            icon: 'pi pi-exclamation-triangle',
            acceptLabel: 'Đăng xuất',
            rejectLabel: 'Hủy',
            acceptClassName: 'p-button-danger',
            accept: () => performLogout(),
        });
    };

    const handleLogout = () => {
        performLogout();
    };

    // ✅ ✅ FIX: Dùng UI Avatars làm fallback (đáng tin cậy hơn Cloudinary)
    const getFallbackAvatar = () => {
        const name = adminUser?.ho_ten || 'Admin';
        const initials = name.charAt(0).toUpperCase();
        return `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=6366f1&color=fff&size=128&bold=true`;
    };

    useImperativeHandle(ref, () => ({
        menubutton: menubuttonRef.current,
        topbarmenu: topbarmenuRef.current,
        topbarmenubuttonRef: topbarmenubuttonRef.current
    }));

    return (
        <div className="layout-topbar">
            <ConfirmDialog />

            <Link href="/">
                <a className="layout-topbar-logo">
                    <span style={{ fontWeight: 'bold', fontSize: '1.5rem' }}>TROZY</span>
                </a>
            </Link>

            <button ref={menubuttonRef} type="button" className="p-link layout-menu-button layout-topbar-button" onClick={onMenuToggle}>
                <i className="pi pi-bars" />
            </button>

            <button ref={topbarmenubuttonRef} type="button" className="p-link layout-topbar-menu-button layout-topbar-button" onClick={showProfileSidebar}>
                <i className="pi pi-ellipsis-v" />
            </button>

            <div ref={topbarmenuRef} className={classNames('layout-topbar-menu', { 'layout-topbar-menu-mobile-active': layoutState.profileSidebarVisible })}>
                
                {isAuthenticated && adminUser ? (
                    <div className="flex align-items-center gap-3 px-3 py-2 border-round hover:surface-100 transition-all transition-duration-200 cursor-pointer"
                         onClick={confirmLogout}
                         title="Click để đăng xuất">
                        
                        {/* ✅ Avatar với fallback UI Avatars */}
                        <Avatar 
                            image={avatarUrl || getFallbackAvatar()}
                            shape="circle"
                            size="large"
                            className="shadow-2"
                            onError={(e) => {
                                console.warn('⚠️ Avatar load failed, using UI Avatars');
                                e.target.src = getFallbackAvatar();
                            }}
                            style={{ 
                                width: '40px', 
                                height: '40px',
                                objectFit: 'cover'
                            }}
                        />
                        
                        <div className="flex flex-column gap-1">
                            <span className="font-bold text-sm text-900 line-height-1">
                                {adminUser.ho_ten || 'Admin'}
                            </span>
                            <Badge 
                                value="Quản trị viên" 
                                severity="danger" 
                                className="text-xs"
                                style={{ fontSize: '0.65rem' }}
                            />
                        </div>

                        <Divider layout="vertical" className="mx-2" style={{ height: '35px' }} />

                        <Button 
                            icon="pi pi-sign-out" 
                            label=""
                            className="p-button-text p-button-sm p-button-danger"
                            onClick={(e) => {
                                e.stopPropagation();
                                confirmLogout();
                            }}
                            tooltip="Đăng xuất"
                            tooltipOptions={{ position: 'bottom' }}
                        />
                        
                    </div>
                ) : (
                    <Link href="/auth/login">
                        <button type="button" className="p-link layout-topbar-button">
                            <i className="pi pi-sign-in"></i>
                            <span className="ml-2 text-sm font-medium">Đăng nhập Admin</span>
                        </button>
                    </Link>
                )}
            </div>
        </div>
    );
});

export default AppTopbar;