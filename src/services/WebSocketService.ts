import type { WsResponse, SendChatPayload } from '../types/api';

const SERVER_URL = 'wss://chat.longapp.io.vn/chat/chat';
const REQUEST_TIMEOUT = 15_000;
const KEEPALIVE_INTERVAL = 60_000;


export const EVENTS = {
    REGISTER: 'REGISTER',
    LOGIN: 'LOGIN',
    RE_LOGIN: 'RE_LOGIN',
    LOGOUT: 'LOGOUT',
    GET_USER_LIST: 'GET_USER_LIST',
    CREATE_ROOM: 'CREATE_ROOM',
    JOIN_ROOM: 'JOIN_ROOM',
    OUT_ROOM: 'OUT_ROOM',
    CHAT_PEOPLE_GET_MES: 'CHAT_PEOPLE_GET_MES',
    SEND_CHAT: 'SEND_CHAT',
    CHAT_CHECK_USER_ONLINE: 'CHAT_CHECK_USER_ONLINE',
    CHAT_CHECK_USER_EXIST: 'CHAT_CHECK_USER_EXIST',
} as const;

const REQUEST_EVENT_BY_RESPONSE_EVENT = new Map<string, string>([
    ['CHECK_USER_ONLINE', EVENTS.CHAT_CHECK_USER_ONLINE],
    ['CHECK_USER_EXIST', EVENTS.CHAT_CHECK_USER_EXIST],
    ['GET_ROOM_CHAT_MES', EVENTS.CHAT_PEOPLE_GET_MES],
]);

export interface CloseInfo { code: number; reason: string; intentional: boolean; }
type PushListener = (res: WsResponse) => void;
type CloseListener = (info: CloseInfo) => void;

interface Pending {
    resolve: (res: WsResponse) => void;
    reject: (err: Error) => void;
    timer: ReturnType<typeof setTimeout>;
}

class WebSocketService {
    private static _instance: WebSocketService | null = null;

    private ws: WebSocket | null = null;
    private connectPromise: Promise<void> | null = null;
    private pending = new Map<string, Pending[]>();
    private pushListeners = new Set<PushListener>();
    private closeListeners = new Set<CloseListener>();
    private keepaliveTimer: ReturnType<typeof setInterval> | null = null;
    private keepaliveUser: string | null = null;
    private closedByUser = false;
    private logoutSent = false;

    private constructor() {}
    static get instance(): WebSocketService {
        this._instance ??= new WebSocketService();
        return this._instance;
    }

    connect(): Promise<void> {
        if (this.ws?.readyState === WebSocket.OPEN) return Promise.resolve();
        if (this.connectPromise) return this.connectPromise;

        this.closedByUser = false;
        this.logoutSent = false;
        this.connectPromise = new Promise<void>((resolve, reject) => {
            const ws = new WebSocket(SERVER_URL);
            this.ws = ws;
            ws.onopen = () => { this.connectPromise = null; resolve(); };
            ws.onerror = () => {
                this.connectPromise = null;
                reject(new Error('Không kết nối được WebSocket'));
            };
            ws.onclose = (e) => {
                this.connectPromise = null;
                this.failAllPending(new Error('Kết nối đã đóng'));
                const intentional =
                    this.closedByUser || this.logoutSent ||
                    (e.code === 1000 && e.reason === 'User logout');
                this.closeListeners.forEach((cb) => cb({ code: e.code, reason: e.reason, intentional }));
            };
            ws.onmessage = (e) => this.route(e.data);
        });
        return this.connectPromise;
    }


    send<T = unknown>(event: string, data?: Record<string, unknown>): Promise<WsResponse<T>> {
        return new Promise((resolve, reject) => {
            if (this.ws?.readyState !== WebSocket.OPEN) {
                reject(new Error('Chưa kết nối WebSocket'));
                return;
            }
            if (event === EVENTS.LOGOUT) this.logoutSent = true;

            const item: Pending = {
                resolve: resolve as (res: WsResponse) => void,
                reject,
                timer: setTimeout(() => {
                    this.removePending(event, item);
                    reject(new Error(`Timeout chờ response: ${event}`));
                }, REQUEST_TIMEOUT),
            };
            const queue = this.pending.get(event) ?? [];
            queue.push(item);
            this.pending.set(event, queue);

            this.ws.send(JSON.stringify({ action: 'onchat', data: { event, ...(data ? { data } : {}) } }));
        });
    }


    sendChat(payload: SendChatPayload): void {
        if (this.ws?.readyState !== WebSocket.OPEN) throw new Error('Chưa kết nối WebSocket');
        this.ws.send(JSON.stringify({ action: 'onchat', data: { event: EVENTS.SEND_CHAT, data: payload } }));
    }

    onPush(listener: PushListener): () => void {
        this.pushListeners.add(listener);
        return () => { this.pushListeners.delete(listener); };
    }

    onClose(listener: CloseListener): () => void {
        this.closeListeners.add(listener);
        return () => { this.closeListeners.delete(listener); };
    }

    startKeepalive(user: string): void {
        this.keepaliveUser = user;
        if (this.keepaliveTimer !== null) return;
        this.keepaliveTimer = setInterval(() => {
            if (this.ws?.readyState === WebSocket.OPEN && this.keepaliveUser) {
                this.send(EVENTS.CHAT_CHECK_USER_ONLINE, { user: this.keepaliveUser }).catch(() => {});
            }
        }, KEEPALIVE_INTERVAL);
    }

    stopKeepalive(): void {
        if (this.keepaliveTimer !== null) { clearInterval(this.keepaliveTimer); this.keepaliveTimer = null; }
        this.keepaliveUser = null;
    }

    close(): void {
        this.closedByUser = true;
        this.stopKeepalive();
        this.ws?.close();
        this.ws = null;
    }


    private route(raw: unknown): void {
        if (typeof raw !== 'string') return;
        let res: WsResponse;
        try { res = JSON.parse(raw); } catch { return; }


        if (res.event === EVENTS.SEND_CHAT) {
            this.pushListeners.forEach((l) => l(res));
            return;
        }

        const requestEvent = REQUEST_EVENT_BY_RESPONSE_EVENT.get(res.event) ?? res.event;

        const queue = this.pending.get(requestEvent);
        if (queue?.length) {
            const item = queue.shift()!;
            clearTimeout(item.timer);
            item.resolve(res);
            return;
        }


        this.pushListeners.forEach((l) => l(res));
    }

    private removePending(event: string, item: Pending): void {
        const queue = this.pending.get(event);
        if (!queue) return;
        const i = queue.indexOf(item);
        if (i !== -1) queue.splice(i, 1);
    }

    private failAllPending(err: Error): void {
        this.pending.forEach((queue) =>
            queue.forEach((p) => { clearTimeout(p.timer); p.reject(err); }),
        );
        this.pending.clear();
    }
}

export const wsService = WebSocketService.instance;