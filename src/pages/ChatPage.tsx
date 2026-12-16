import { useAppDispatch, useAppSelector } from '../store/store';
import { logout, restoreSession } from '../features/auth/authSlice';

export default function ChatPage() {
    const dispatch = useAppDispatch();
    const { user, link } = useAppSelector((s) => s.auth);

    return (
        <div style={{ padding: 20 }}>
            {link !== 'up' && (
                <p style={{ background: '#7f1d1d', color: '#fff', padding: 8 }}>
                    {link === 'reconnecting'
                        ? 'Mất kết nối — đang tự kết nối lại…'
                        : 'Chưa kết nối server.'}
                    {link === 'down' && (
                        <button onClick={() => dispatch(restoreSession())} style={{ marginLeft: 8 }}>
                            Thử lại
                        </button>
                    )}
                </p>
            )}

            <p>
                Xin chào <b>{user}</b> — kết nối: {link}
            </p>

            <button onClick={() => dispatch(logout())}>Đăng xuất</button>
        </div>
    );
}