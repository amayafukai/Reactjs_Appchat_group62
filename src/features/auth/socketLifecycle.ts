import { wsService, EVENTS } from '../../services/WebSocketService';
import type { AuthData } from '../../types/api';
import type { AppStore } from '../../store/store';
import { codeUpdated, connectionChanged, sessionExpired } from './authSlice';
import { saveSession, clearSession } from './session';

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
let started = false;
let reconnecting = false;
let delay = 1000;

export function startSocketLifecycle(store: AppStore): void {
    if (started) return;
    started = true;

    wsService.onClose(async ({ intentional }) => {
        store.dispatch(connectionChanged('down'));
        if (intentional || reconnecting) return;

        const auth = store.getState().auth;
        if (auth.status !== 'authed' || !auth.user) return;

        reconnecting = true;
        store.dispatch(connectionChanged('reconnecting'));
        try {
            while (true) {
                const cur = store.getState().auth;
                if (cur.status !== 'authed' || !cur.user || !cur.code) return;

                await sleep(delay);
                delay = Math.min(delay * 2, 30_000);

                try {
                    await wsService.connect();
                    const res = await wsService.send<AuthData>(EVENTS.RE_LOGIN, {
                        user: cur.user, code: cur.code,
                    });
                    if (res.status === 'success' && res.data) {
                        const session = { user: cur.user, code: res.data.RE_LOGIN_CODE };
                        saveSession(session);
                        store.dispatch(codeUpdated(session.code));
                        wsService.startKeepalive(cur.user);
                        store.dispatch(connectionChanged('up'));

                        return;
                    }
                    clearSession();
                    wsService.stopKeepalive();
                    store.dispatch(sessionExpired());
                    return;
                } catch {

                }
            }
        } finally {
            reconnecting = false;
            delay = 1000;
        }
    });
}