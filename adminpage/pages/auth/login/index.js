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
import { Message } from 'primereact/message'; // Import Message component để hiển thị lỗi

const LoginPage = () => {
    const [email, setEmail] = useState(''); // Thêm state cho email
    const [password, setPassword] = useState('');
    const [checked, setChecked] = useState(false);
    const [loading, setLoading] = useState(false); // State để quản lý trạng thái loading của nút
    const [errorMessage, setErrorMessage] = useState(null); // State để hiển thị thông báo lỗi

    const { layoutConfig } = useContext(LayoutContext);
    const contextPath = getConfig().publicRuntimeConfig.contextPath;
    const router = useRouter();

    const containerClassName = classNames('surface-ground flex align-items-center justify-content-center min-h-screen min-w-screen overflow-hidden', { 'p-input-filled': layoutConfig.inputStyle === 'filled' });

    // Hàm xử lý đăng nhập
    const handleLogin = async () => {
        setLoading(true); // Bắt đầu loading
        setErrorMessage(null); // Xóa thông báo lỗi cũ

        try {
            const response = await fetch('http://localhost:3000/users/loginAdmin', { // Đảm bảo đường dẫn này khớp với route API của bạn
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ email, matKhau: password }), // Gửi email và matKhau
            });

            const data = await response.json();

            if (response.ok) {
                // Đăng nhập thành công
                if (data.user && data.user.QuyenHan === 'Admin') { // Kiểm tra quyền hạn là 'Admin'
                    // Lưu thông tin người dùng vào localStorage hoặc context nếu cần
                    localStorage.setItem('user', JSON.stringify(data.user));
                    router.push('/'); // Điều hướng đến trang chính
                } else {
                    setErrorMessage('Bạn không có quyền truy cập quản trị.');
                }
            } else {
                // Đăng nhập thất bại
                setErrorMessage(data.message || 'Đăng nhập không thành công. Vui lòng kiểm tra lại Email và Mật khẩu.');
            }
        } catch (error) {
            console.error('Lỗi khi gọi API đăng nhập:', error);
            setErrorMessage('Có lỗi xảy ra. Vui lòng thử lại sau.');
        } finally {
            setLoading(false); // Kết thúc loading
        }
    };

    return (
        <div className={containerClassName}>
            <div className="flex flex-column align-items-center justify-content-center">
                <div style={{ borderRadius: '56px', padding: '0.3rem', background: 'linear-gradient(180deg, var(--primary-color) 10%, rgba(33, 150, 243, 0) 30%)' }}>
                    <div className="w-full surface-card py-8 px-5 sm:px-8" style={{ borderRadius: '53px' }}>
                        <div className="text-center mb-5">
                            <img src={`${contextPath}/layout/images/logo-${layoutConfig.colorScheme === 'light' ? 'dark' : 'white'}.png`} className="mb-5 w-6rem flex-shrink-0" />
                            <div className="text-900 text-3xl font-medium mb-3">Xin chào!</div>
                            <span className="text-600 font-medium">Đăng nhập để tiếp tục</span>
                        </div>

                        <div>
                            {errorMessage && <Message severity="error" text={errorMessage} className="w-full mb-3" />} {/* Hiển thị thông báo lỗi */}

                            <label htmlFor="email1" className="block text-900 text-xl font-medium mb-2">
                                Email
                            </label>
                            <InputText
                                id="email1" // Đổi inputid thành id
                                type="text"
                                placeholder="Email address"
                                className="w-full md:w-30rem mb-5"
                                style={{ padding: '1rem' }}
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                            />

                            <label htmlFor="password1" className="block text-900 font-medium text-xl mb-2">
                                Password
                            </label>
                            <Password
                                id="password1" // Đổi inputid thành id
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                placeholder="Password"
                                toggleMask
                                className="w-full mb-5"
                                inputClassName="w-full p-3 md:w-30rem"
                                feedback={false} // Tắt hiển thị strength meter nếu không cần thiết
                            ></Password>

                            <div className="flex align-items-center justify-content-between mb-5 gap-5">
                                <div className="flex align-items-center">
                                    <Checkbox inputid="rememberme1" checked={checked} onChange={(e) => setChecked(e.checked)} className="mr-2"></Checkbox>
                                    <label htmlFor="rememberme1">Remember me</label>
                                </div>
                                <a className="font-medium no-underline ml-2 text-right cursor-pointer" style={{ color: 'var(--primary-color)' }}>
                                    Forgot password?
                                </a>
                            </div>
                            <Button
                                label="Sign In"
                                className="w-full p-3 text-xl"
                                onClick={handleLogin} // Gọi hàm handleLogin khi click
                                loading={loading} // Hiển thị trạng thái loading của nút
                            ></Button>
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
            <AppConfig simple />
        </React.Fragment>
    );
};
export default LoginPage;