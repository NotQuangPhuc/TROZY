import getConfig from 'next/config';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { classNames } from 'primereact/utils';
import React, { forwardRef, useContext, useImperativeHandle, useRef, useEffect, useState } from 'react';
import { LayoutContext } from './context/layoutcontext';
import { ConfirmDialog, confirmDialog } from 'primereact/confirmdialog';

const AppTopbar = forwardRef((props, ref) => {
    const { layoutConfig, layoutState, onMenuToggle, showProfileSidebar } = useContext(LayoutContext);
    const menubuttonRef = useRef(null);
    const topbarmenuRef = useRef(null);
    const topbarmenubuttonRef = useRef(null);
    const contextPath = getConfig().publicRuntimeConfig.contextPath;
    const router = useRouter();

    const [isAuthenticated, setIsAuthenticated] = useState(false);

    useEffect(() => {
        const user = localStorage.getItem('user');
        if (user) {
            setIsAuthenticated(true);
        }
        // Đã xóa: Cho phép người dùng xem Topbar mà không cần login
    }, []);

    const performLogout = () => {
        localStorage.removeItem('user');
        setIsAuthenticated(false);
        router.push('/auth/login');
    };

    const confirmLogout = () => {
        confirmDialog({
            message: 'Bạn có chắc chắn muốn đăng xuất?',
            header: 'Xác nhận Đăng xuất',
            icon: 'pi pi-exclamation-triangle',
            acceptLabel: 'Đăng xuất',
            rejectLabel: 'Hủy',
            accept: () => performLogout(),
        });
    };

    useImperativeHandle(ref, () => ({
        menubutton: menubuttonRef.current,
        topbarmenu: topbarmenuRef.current,
        topbarmenubutton: topbarmenubuttonRef.current
    }));

    return (
        <div className="layout-topbar">
            <ConfirmDialog />

            <Link href="/">
                <a className="layout-topbar-logo">
                    {/* <img src={`${contextPath}/layout/images/logo-${layoutConfig.colorScheme !== 'light' ? 'white' : 'dark'}.png`} width="40px" height={'40px'} alt="logo" /> */}
                    <span>TROZY</span>
                </a>
            </Link>

            <button ref={menubuttonRef} type="button" className="p-link layout-menu-button layout-topbar-button" onClick={onMenuToggle}>
                <i className="pi pi-bars" />
            </button>

            <button ref={topbarmenubuttonRef} type="button" className="p-link layout-topbar-menu-button layout-topbar-button" onClick={showProfileSidebar}>
                <i className="pi pi-ellipsis-v" />
            </button>

            <div ref={topbarmenuRef} className={classNames('layout-topbar-menu', { 'layout-topbar-menu-mobile-active': layoutState.profileSidebarVisible })}>
                {/* Nút Tài khoản */}
                <Link href="/uikit/nguoidung">
                    <button type="button" className="p-link layout-topbar-button">
                        <i className="pi pi-user"></i>
                        <span>Profile</span>
                    </button>
                </Link>

                {/* Nút Đăng xuất chỉ hiện khi đã có user */}
                {isAuthenticated && (
                    <button type="button" className="p-link layout-topbar-button" onClick={confirmLogout}>
                        <i className="pi pi-sign-out"></i>
                        <span>Đăng xuất</span>
                    </button>
                )}
            </div>
        </div>
    );
});

export default AppTopbar;