import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { wsService, EVENTS } from '../../services/WebSocketService';
import type { AuthData } from '../../types/api';
import { loadSession, saveSession, clearSession } from './session';

export type AuthStatus = 'pending' | 'guest' | 'authed';
export type LinkStatus = 'down' | 'connecting' | 'up' | 'reconnecting';

interface AuthState {
    user: string | null;
    code: string | null;
    status: AuthStatus;
    link: LinkStatus;
    busy: boolean;
    error: string | null;
}

const initialState: AuthState = {
    user: null, code: null, status: 'pending', link: 'down', busy: false, error: null,
};


async function connectAndSend<T>(event: string, data?: Record<string, unknown>) {
    await wsService.connect();
    return wsService.send<T>(event, data);
}

export const register = createAsyncThunk(
    'auth/register',
    async (cred: { user: string; pass: string }, { rejectWithValue }) => {
        try {
            const res = await connectAndSend<string>(EVENTS.REGISTER, cred);
            if (res.status === 'error') return rejectWithValue(res.mes ?? 'Đăng ký thất bại');
            return res.data; // "Creating account successful" — trang sẽ tự login tiếp
        } catch (e) { return rejectWithValue((e as Error).message); }
    },
);

export const login = createAsyncThunk(
    'auth/login',
    async (cred: { user: string; pass: string }, { rejectWithValue }) => {
        try {
            const res = await connectAndSend<AuthData>(EVENTS.LOGIN, cred);
            if (res.status === 'error' || !res.data) {
                return rejectWithValue(res.mes ?? 'Đăng nhập thất bại');
            }

            const session = { user: cred.user, code: res.data.RE_LOGIN_CODE };
            saveSession(session);
            wsService.startKeepalive(cred.user);
            return session;
        } catch (e) { return rejectWithValue((e as Error).message); }
    },
);

export const restoreSession = createAsyncThunk(
    'auth/restore',
    async (_, { rejectWithValue }) => {
        const saved = loadSession();
        if (!saved) return null;
        try {
            const res = await connectAndSend<AuthData>(EVENTS.RE_LOGIN, {
                user: saved.user, code: saved.code,
            });
            if (res.status === 'error' || !res.data) {
                clearSession();
                return rejectWithValue(res.mes ?? 'Phiên đã hết hạn, vui lòng đăng nhập lại');
            }
            const session = { user: saved.user, code: res.data.RE_LOGIN_CODE }; // code MỚI
            saveSession(session);
            wsService.startKeepalive(saved.user);
            return { ...session, online: true };
        } catch {
            return { ...saved, online: false };
        }
    },
);

export const logout = createAsyncThunk('auth/logout', async () => {
    try { await wsService.send(EVENTS.LOGOUT); } catch { /* socket dong nen bo qua */ }
    wsService.stopKeepalive();
    clearSession();

});

const authSlice = createSlice({
    name: 'auth',
    initialState,
    reducers: {
        codeUpdated(state, action: PayloadAction<string>) { state.code = action.payload; },
        connectionChanged(state, action: PayloadAction<LinkStatus>) { state.link = action.payload; },
        sessionExpired(state) {
            state.user = null; state.code = null;
            state.status = 'guest'; state.link = 'down';
            state.error = 'Phiên đã hết hạn, vui lòng đăng nhập lại';
        },
        clearError(state) { state.error = null; },
    },
    extraReducers: (builder) => {
        builder
            .addCase(register.pending, (s) => { s.busy = true; s.error = null; })
            .addCase(register.fulfilled, (s) => { s.busy = false; })
            .addCase(register.rejected, (s, a) => { s.busy = false; s.error = a.payload as string; })

            .addCase(login.pending, (s) => { s.busy = true; s.error = null; })
            .addCase(login.fulfilled, (s, a) => {
                s.busy = false; s.user = a.payload.user; s.code = a.payload.code;
                s.status = 'authed'; s.link = 'up';
            })
            .addCase(login.rejected, (s, a) => { s.busy = false; s.error = a.payload as string; })

            .addCase(restoreSession.pending, (s) => { s.busy = true; })
            .addCase(restoreSession.fulfilled, (s, a) => {
                s.busy = false;
                if (a.payload === null) { s.status = 'guest'; return; }
                s.user = a.payload.user; s.code = a.payload.code;
                s.status = 'authed';
                s.link = a.payload.online ? 'up' : 'down';
            })
            .addCase(restoreSession.rejected, (s, a) => {
                s.busy = false; s.status = 'guest'; s.error = a.payload as string;
            })

            .addCase(logout.fulfilled, (s) => {
                s.user = null; s.code = null; s.status = 'guest'; s.link = 'down'; s.error = null;
            });
    },
});

export const { codeUpdated, connectionChanged, sessionExpired, clearError } = authSlice.actions;
export default authSlice.reducer;