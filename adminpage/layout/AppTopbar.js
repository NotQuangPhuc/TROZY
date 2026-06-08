import getConfig from 'next/config';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { classNames } from 'primereact/utils';
import React, {
    forwardRef,
    useContext,
    useImperativeHandle,
    useRef,
    useEffect,
    useState
} from 'react';

import { LayoutContext } from './context/layoutcontext';

import { ConfirmDialog, confirmDialog } from 'primereact/confirmdialog';
import { Avatar } from 'primereact/avatar';
import { Badge } from 'primereact/badge';
import { Button } from 'primereact/button';
import { Divider } from 'primereact/divider';

const AppTopbar = forwardRef((props, ref) => {
    const { layoutState, onMenuToggle, showProfileSidebar } =
        useContext(LayoutContext);

    const menubuttonRef = useRef(null);
    const topbarmenuRef = useRef(null);
    const topbarmenubuttonRef = useRef(null);

    getConfig().publicRuntimeConfig.contextPath;

    const router = useRouter();

    const [mounted, setMounted] = useState(false);
    const [adminUser, setAdminUser] = useState(null);
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [avatarSrc, setAvatarSrc] = useState('');

    const DEFAULT_AVATAR =
        'https://res.cloudinary.com/di4higxxz/image/upload/v1778316455/user_avatars/default_avatar.png';

    const getAvatarUrl = (user) => {
        if (!user) return DEFAULT_AVATAR;

        const avatar =
            user.anh_dai_dien ||
            user.avatar ||
            '';

        if (!avatar) {
            return DEFAULT_AVATAR;
        }

        if (avatar.startsWith('http')) {
            return avatar;
        }

        return `http://localhost:3000${avatar}`;
    };

    const performLogout = () => {
        if (typeof window !== 'undefined') {
            localStorage.removeItem('admin_user');
            localStorage.removeItem('user');
            localStorage.removeItem('token');
        }

        setAdminUser(null);
        setIsAuthenticated(false);

        router.push('/auth/login');
    };

    useEffect(() => {
        setMounted(true);

        if (typeof window === 'undefined') return;

        const storedAdmin =
            localStorage.getItem('admin_user') ||
            localStorage.getItem('user');

        if (!storedAdmin) return;

        try {
            const parsedData = JSON.parse(storedAdmin);

            const user =
                parsedData.user || parsedData;

            console.log('Admin User:', user);

            const loginTime = new Date(
                user.loginTime || new Date()
            );

            const now = new Date();

            const hoursDiff =
                (now - loginTime) / (1000 * 60 * 60);

            if (
                hoursDiff < 24 &&
                user.vai_tro === 'quan_tri'
            ) {
                setAdminUser(user);
                setAvatarSrc(getAvatarUrl(user));
                setIsAuthenticated(true);
            } else {
                performLogout();
            }
        } catch (error) {
            console.error(error);
            performLogout();
        }
    }, []);

    const confirmLogout = () => {
        confirmDialog({
            message: `Bạn có chắc chắn muốn đăng xuất khỏi tài khoản "${
                adminUser?.ho_ten || 'Admin'
            }"?`,
            header: 'Xác nhận đăng xuất',
            icon: 'pi pi-exclamation-triangle',
            acceptLabel: 'Đăng xuất',
            rejectLabel: 'Hủy',
            acceptClassName: 'p-button-danger',
            accept: performLogout
        });
    };

    useImperativeHandle(ref, () => ({
        menubutton: menubuttonRef.current,
        topbarmenu: topbarmenuRef.current,
        topbarmenubuttonRef:
            topbarmenubuttonRef.current
    }));

    // Tránh lỗi Hydration
    if (!mounted) {
        return (
            <div className="layout-topbar">
                <div className="layout-topbar-logo">
                    <span
                        style={{
                            fontWeight: 'bold',
                            fontSize: '1.5rem'
                        }}
                    >
                        TROZY
                    </span>
                </div>
            </div>
        );
    }

    return (
        <div className="layout-topbar">
            <ConfirmDialog />

            <Link href="/">
                <a className="layout-topbar-logo">
                    <span
                        style={{
                            fontWeight: 'bold',
                            fontSize: '1.5rem'
                        }}
                    >
                        TROZY
                    </span>
                </a>
            </Link>

            <button
                ref={menubuttonRef}
                type="button"
                className="p-link layout-menu-button layout-topbar-button"
                onClick={onMenuToggle}
            >
                <i className="pi pi-bars" />
            </button>

            <button
                ref={topbarmenubuttonRef}
                type="button"
                className="p-link layout-topbar-menu-button layout-topbar-button"
                onClick={showProfileSidebar}
            >
                <i className="pi pi-ellipsis-v" />
            </button>

            <div
                ref={topbarmenuRef}
                className={classNames(
                    'layout-topbar-menu',
                    {
                        'layout-topbar-menu-mobile-active':
                            layoutState.profileSidebarVisible
                    }
                )}
            >
                {isAuthenticated && adminUser ? (
                    <div
                        className="flex align-items-center gap-3 px-3 py-2 border-round cursor-pointer"
                    >
                        <Avatar
                            image={avatarSrc}
                            shape="circle"
                            size="large"
                            className="shadow-2"
                            style={{
                                width: '42px',
                                height: '42px'
                            }}
                            onImageError={() =>
                                setAvatarSrc(DEFAULT_AVATAR)
                            }
                        />

                        <div className="flex flex-column gap-1">
                            <span className="font-bold text-sm">
                                {adminUser.ho_ten}
                            </span>

                            <Badge
                                value="Quản trị viên"
                                severity="danger"
                                style={{
                                    fontSize: '0.65rem'
                                }}
                            />
                        </div>

                        <Divider
                            layout="vertical"
                            className="mx-2"
                            style={{ height: '35px' }}
                        />

                        <Button
                            icon="pi pi-sign-out"
                            className="p-button-text p-button-sm p-button-danger"
                            tooltip="Đăng xuất"
                            onClick={(e) => {
                                e.stopPropagation();
                                confirmLogout();
                            }}
                        />
                    </div>
                ) : (
                    <Link href="/auth/login">
                        <button
                            type="button"
                            className="p-link layout-topbar-button"
                        >
                            <i className="pi pi-sign-in" />
                            <span className="ml-2">
                                Đăng nhập Admin
                            </span>
                        </button>
                    </Link>
                )}
            </div>
        </div>
    );
});

AppTopbar.displayName = 'AppTopbar';

export default AppTopbar;