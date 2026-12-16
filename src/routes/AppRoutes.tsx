import {Navigate, Outlet, Route, Routes} from "react-router-dom";
import { useAppSelector  } from '../store/hooks';
import LoginPage from "../pages/LoginPage";
import RegisterPage from "../pages/RegisterPage";
import ChatPage from "../pages/ChatPage";

function ProtectedRoute() {
    const status = useAppSelector((s) => s.auth.status);
    if (status === 'pending') return <p>Đang khôi phục phiên…</p>;
    return status === 'authed' ? <Outlet /> : <Navigate to="/login" replace />;
}

export default function AppRoutes() {
    return (
        <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route element={<ProtectedRoute />}>
                <Route path="/" element={<ChatPage />} /> { }
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
    );
}