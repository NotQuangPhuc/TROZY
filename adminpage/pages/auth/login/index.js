import getConfig from 'next/config';
import { useRouter } from 'next/router';
import React, { useContext, useState } from 'react';
import AppConfig from '../../../layout/AppConfig';
import { Checkbox } from 'primereact/checkbox';
import { Button } from 'primereact/button';
import { Password } from 'primereact/password';
import { LayoutContext } from '../../../layout/context/layoutcontext';
import { InputText } from 'primereact/inputtext';
import { classNames } from 'primereact/utils';
import { Message } from 'primereact/message';

const LoginPage = () => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [checked, setChecked] = useState(false);
    const [loading, setLoading] = useState(false);
    const [errorMessage, setErrorMessage] = useState(null);

    const { layoutConfig } = useContext(LayoutContext);
    const contextPath = getConfig().publicRuntimeConfig.contextPath;
    const router = useRouter();

    const containerClassName = classNames('surface-ground flex align-items-center justify-content-center min-h-screen min-w-screen overflow-hidden', { 'p-input-filled': layoutConfig.inputStyle === 'filled' });

    // ✅ Hàm xử lý đăng nhập Admin-only
    const handleLogin = async () => {
        // Validate frontend
        if (!email.trim() || !password.trim()) {
            setErrorMessage('Vui lòng nhập Email và Mật khẩu');
            return;
        }

        setLoading(true);
        setErrorMessage(null);

        try {
            // ✅ Gọi API đăng nhập (điều chỉnh URL theo backend của bạn)
            const response = await fetch('http://localhost:3000/api/nguoi_dung/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, mat_khau: password }),
            });

            const data = await response.json();

            if (response.ok && data.success) {
                const user = data.data?.user;
                
                // ✅ KIỂM TRA VAI TRÒ: Chỉ cho phép admin
                if (user?.vai_tro !== 'quan_tri') {
                    setErrorMessage('❌ Tài khoản này không có quyền truy cập quản trị. Vui lòng liên hệ Admin.');
                    setLoading(false);
                    return;
                }

                // ✅ Lưu thông tin admin vào localStorage
                const adminData = {
                    id: user.id,
                    ho_ten: user.ho_ten,
                    email: user.email,
                    vai_tro: user.vai_tro,
                    anh_dai_dien: user.anh_dai_dien,
                    token: data.data?.token,
                    loginTime: new Date().toISOString(),
                };
                localStorage.setItem('admin_user', JSON.stringify(adminData));

                // ✅ Redirect về dashboard admin
                router.push('/');
                
            } else {
                setErrorMessage(data.message || 'Email hoặc mật khẩu không đúng');
            }
        } catch (error) {
            console.error('Lỗi đăng nhập:', error);
            setErrorMessage('Không thể kết nối đến server. Vui lòng thử lại.');
        } finally {
            setLoading(false);
        }
    };

    // ✅ Handle Enter key
    const handleKeyPress = (e) => {
        if (e.key === 'Enter') {
            handleLogin();
        }
    };

    return (
        <div className={containerClassName}>
            <div className="flex flex-column align-items-center justify-content-center">
                <div style={{ borderRadius: '56px', padding: '0.3rem', background: 'linear-gradient(180deg, var(--primary-color) 10%, rgba(33, 150, 243, 0) 30%)' }}>
                    <div className="w-full surface-card py-8 px-5 sm:px-8" style={{ borderRadius: '53px' }}>
                        <div className="text-center mb-5">
                            <img src={`${contextPath}/layout/images/logo-${layoutConfig.colorScheme === 'light' ? 'dark' : 'white'}.png`} className="mb-5 w-6rem flex-shrink-0" />
                            <div className="text-900 text-3xl font-medium mb-3">Admin Panel</div>
                            <span className="text-600 font-medium">Đăng nhập để quản lý hệ thống</span>
                        </div>

                        <div>
                            {errorMessage && (
                                <Message 
                                    severity="error" 
                                    text={errorMessage} 
                                    className="w-full mb-3" 
                                    onDismiss={() => setErrorMessage(null)}
                                    dismissable
                                />
                            )}

                            <label htmlFor="email1" className="block text-900 text-xl font-medium mb-2">
                                Email Admin
                            </label>
                            <InputText
                                id="email1"
                                type="email"
                                placeholder="admin@trozy.com"
                                className="w-full md:w-30rem mb-5"
                                style={{ padding: '1rem' }}
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                onKeyPress={handleKeyPress}
                                disabled={loading}
                            />

                            <label htmlFor="password1" className="block text-900 font-medium text-xl mb-2">
                                Mật khẩu
                            </label>
                            <Password
                                id="password1"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                placeholder="••••••••"
                                toggleMask
                                className="w-full mb-5"
                                inputClassName="w-full p-3 md:w-30rem"
                                feedback={false}
                                onKeyPress={handleKeyPress}
                                disabled={loading}
                            />

                            <div className="flex align-items-center justify-content-between mb-5 gap-5">
                                <div className="flex align-items-center">
                                    <Checkbox 
                                        inputId="rememberme1" 
                                        checked={checked} 
                                        onChange={(e) => setChecked(e.checked)} 
                                        className="mr-2"
                                        disabled={loading}
                                    />
                                    <label htmlFor="rememberme1">Ghi nhớ đăng nhập</label>
                                </div>
                                <a className="font-medium no-underline ml-2 text-right cursor-pointer" style={{ color: 'var(--primary-color)' }}>
                                    Quên mật khẩu?
                                </a>
                            </div>
                            
                            <Button
                                label={loading ? 'Đang đăng nhập...' : 'Đăng nhập Admin'}
                                icon={loading ? 'pi pi-spin pi-spinner' : 'pi pi-sign-in'}
                                iconPos="left"
                                className="w-full p-3 text-xl"
                                onClick={handleLogin}
                                loading={loading}
                                disabled={loading}
                            />
                            
                            <div className="text-center mt-4">
                                <small className="text-500">
                                    Chỉ tài khoản có vai trò <strong>Admin</strong> mới được phép truy cập.
                                </small>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

LoginPage.getLayout = function getLayout(page) {
    return (
        <React.Fragment>
            {page}
        </React.Fragment>
    );
};

export default LoginPage;