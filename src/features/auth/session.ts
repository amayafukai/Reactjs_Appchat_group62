
const KEY = 'nlu_chat_session';

export interface Session { user: string; code: string; }

export function loadSession(): Session | null {
    try {
        const raw = localStorage.getItem(KEY);
        return raw ? (JSON.parse(raw) as Session) : null;
    } catch { return null; }
}
export function saveSession(s: Session): void {
    localStorage.setItem(KEY, JSON.stringify(s));
}
export function clearSession(): void {
    localStorage.removeItem(KEY);
}