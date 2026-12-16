
import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAppSelector ,useAppDispatch } from '../store/hooks';
import { login, clearError } from '../features/auth/authSlice';
import { register } from '../features/auth/authSlice';

const USER_RE = /^[A-Za-z0-9_]+$/; // chỉ chữ, số gạch dưới

export default function RegisterPage() {
    const dispatch = useAppDispatch();
    const navigate = useNavigate();
    const { busy, error, status } = useAppSelector((s) => s.auth);

    const [user, setUser] = useState('');
    const [pass, setPass] = useState('');
    const [localErr, setLocalErr] = useState<string | null>(null);

    if (status === 'authed') return <Navigate to="/" replace />;

    async function onSubmit(e: FormEvent) {
        e.preventDefault();
        dispatch(clearError());

        if (!USER_RE.test(user))
            return setLocalErr('Username chỉ gồm chữ, số và gạch dưới');

        if (!pass)
            return setLocalErr('Bạn chưa nhập mật khẩu');

        setLocalErr(null);

        const reg = await dispatch(register({ user, pass }));

        if (register.fulfilled.match(reg)) {
            const li = await dispatch(login({ user, pass }));

            if (login.fulfilled.match(li)) {
                navigate('/');
            }
        }
    }

    return (
        <form
            onSubmit={onSubmit}
            style={{
                maxWidth: 320,
                margin: '80px auto',
                display: 'grid',
                gap: 10
            }}
        >
            <h2>Đăng ký</h2>

            <input
                placeholder="Username"
                value={user}
                onChange={(e) => setUser(e.target.value)}
            />

            <input
                placeholder="Mật khẩu"
                type="password"
                value={pass}
                onChange={(e) => setPass(e.target.value)}
            />

            {(localErr || error) && (
                <p style={{ color: 'crimson' }}>
                    {localErr ?? error}
                </p>
            )}

            <button disabled={busy}>
                {busy ? 'Đang xử lý…' : 'Đăng ký'}
            </button>

            <Link to="/login">Đã có tài khoản? Đăng nhập</Link>
        </form>
    );
}
