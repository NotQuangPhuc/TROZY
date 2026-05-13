import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { InputText } from 'primereact/inputtext';
import { Button } from 'primereact/button';
import { Message } from 'primereact/message';
import { Toast } from 'primereact/toast';
import { useRouter } from 'next/router';
import { Password } from 'primereact/password';

const AccountInfo = () => {
    const [user, setUser] = useState(null);
    const [maNguoiDung, setMaNguoiDung] = useState('');
    const [hoTen, setHoTen] = useState('');
    const [email, setEmail] = useState('');
    const [soDienThoai, setSoDienThoai] = useState('');
    
    const [oldPassword, setOldPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmNewPassword, setConfirmNewPassword] = useState('');

    const [loading, setLoading] = useState(false);
    const [passwordChangeLoading, setPasswordChangeLoading] = useState(false);
    
    const [message, setMessage] = useState(null);
    const [passwordMessage, setPasswordMessage] = useState(null);

    const toast = useRef(null);
    const router = useRouter();

    useEffect(() => {
        const storedUser = localStorage.getItem('user');
        if (storedUser) {
            const parsedUser = JSON.parse(storedUser);
            setUser(parsedUser);
            setMaNguoiDung(parsedUser.MaNguoiDung || '');
            setHoTen(parsedUser.HoTen || '');
            setEmail(parsedUser.Email || '');
            setSoDienThoai(parsedUser.SoDienThoai || '');
        }
        // Đã xóa: Không chuyển hướng, để return bên dưới xử lý hiển thị
    }, []);

    // ... các hàm handleSaveChanges, handleChangePassword giữ nguyên ...

    // Giao diện khi chưa đăng nhập
    if (!user) {
        return (
            <div className="grid">
                <div className="col-12">
                    <div className="card text-center py-8">
                        <i className="pi pi-lock text-6xl text-blue-500 mb-4"></i>
                        <h3>Vui lòng đăng nhập</h3>
                        <p className="text-600 mb-5">Bạn cần đăng nhập để quản lý thông tin tài khoản của mình.</p>
                        <Button label="Đi tới trang Đăng nhập" icon="pi pi-sign-in" onClick={() => router.push('/auth/login')} />
                    </div>
                </div>
            </div>
        );
    }

    // Giao diện khi đã đăng nhập (Giữ nguyên phần return cũ của bạn)
    return (
        <div className="grid">
             {/* Toàn bộ phần nội dung Form thông tin tài khoản và đổi mật khẩu của bạn nằm ở đây */}
             <Toast ref={toast} />
             <div className="col-12">
                <div className="card">
                    <h4>Thông tin tài khoản</h4>
                    {/* ... các field InputText ... */}
                    <Button label="Lưu thay đổi" icon="pi pi-check" onClick={handleSaveChanges} loading={loading} className="mt-3" />
                </div>
             </div>
             {/* ... phần đổi mật khẩu ... */}
        </div>
    );
};

export default AccountInfo;