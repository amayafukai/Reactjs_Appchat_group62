import type { SocketEventName, SocketRequest } from '../types/chat.types';

export function sendSocketEvent<T>(
    socket: WebSocket | null,
    event: SocketEventName,
    data?: T
): boolean {
    if (!socket || socket.readyState !== WebSocket.OPEN) {
        console.warn('Socket chưa sẵn sàng để gửi event:', event);
        return false;
    }

    const payload: SocketRequest<T> = {
        action: 'onchat',
        data: data !== undefined ? { event, data } : { event },
    };
    socket.send(JSON.stringify(payload));
    return true;
}