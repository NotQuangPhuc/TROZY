import getConfig from 'next/config';
import React, { useContext, useEffect, useState } from 'react';
import AppMenuitem from './AppMenuitem';
import { LayoutContext } from './context/layoutcontext';
import { MenuProvider } from './context/menucontext';
import { useRouter } from 'next/router';

const AppMenu = () => {
    const { layoutConfig } = useContext(LayoutContext);
    const contextPath = getConfig().publicRuntimeConfig.contextPath;
    const router = useRouter();

    const [isAuthenticated, setIsAuthenticated] = useState(false);

    useEffect(() => {
        const user = localStorage.getItem('user');
        if (user) {
            setIsAuthenticated(true);
        }
        // Đã xóa: Không còn tự động đá người dùng sang trang login ở đây
    }, []);

    const model = [
        {
            label: 'Trang chủ',
            items: [{ label: 'Dashboard', icon: 'pi pi-fw pi-home', to: '/' }]
        },
        {
            label: 'Quản lý',
            items: [
                { label: 'Người dùng', icon: 'pi pi-fw pi-users', to: '/uikit/nguoidung' },
                { label: 'Tin đăng', icon: 'pi pi-fw pi-list', to: '/uikit/tindang' },
                { label: 'Địa danh', icon: 'pi pi-fw pi-map-marker', to: '/uikit/diadanh' },
                { label: 'Bài viết', icon: 'pi pi-fw pi-file-edit', to: '/uikit/baiviet' },
                { label: 'Gói dịch vụ', icon: 'pi pi-fw pi-gift', to: '/uikit/goidichvu' },
                { label: 'Gói đã mua', icon: 'pi pi-fw pi-wallet', to: '/uikit/goidamua' },
                { label: 'Liên hệ', icon: 'pi pi-fw pi-inbox', to: '/uikit/lienhe' },
            ]
        }
    ];

    return (
        <MenuProvider>
            <ul className="layout-menu">
                {model.map((item, i) => {
                    return !item.seperator ? <AppMenuitem item={item} root={true} index={i} key={item.label} /> : <li className="menu-separator"></li>;
                })}
            </ul>
        </MenuProvider>
    );
};

export default AppMenu;