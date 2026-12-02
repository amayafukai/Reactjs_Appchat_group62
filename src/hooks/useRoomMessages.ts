import { useCallback, useEffect, useRef } from 'react';
import { useAppDispatch } from '../store/hooks';
import {
    addRoomMessage,
    markRoomOwned,
    setRoomDetail,
    setRoomError,
    setRoomLoadingHistory,
} from '../store/slices/roomSlice';
import type { SocketEventName, SocketResponse } from '../types/chat.types';
import type { RoomHistoryPayload, SendRoomChatPayload } from '../types/room.types';
import { normalizeRoomDetail, normalizeRoomMessage } from '../utils/roomParser';
import { sendSocketEvent } from '../utils/socketRequest';

const ROOM_HISTORY_EVENT: SocketEventName = 'CHAT_PEOPLE_GET_MES';

const HISTORY_TIMEOUT_MS = 15_000;

const SEND_ERROR_WINDOW_MS = 5_000;

export const useRoomMessages = (socket: WebSocket | null, currentUser: string) => {
    const dispatch = useAppDispatch();

    const pendingHistoryRef = useRef<{ name: string; page: number } | null>(null);
    const historyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const lastRoomSendAtRef = useRef(0);

    const clearHistoryTimer = useCallback(() => {
        if (historyTimerRef.current !== null) {
            clearTimeout(historyTimerRef.current);
            historyTimerRef.current = null;
        }
    }, []);

    const finishHistory = useCallback(() => {
        clearHistoryTimer();
        pendingHistoryRef.current = null;
        dispatch(setRoomLoadingHistory(false));
    }, [dispatch, clearHistoryTimer]);

    useEffect(() => clearHistoryTimer, [clearHistoryTimer]);

    useEffect(() => {
        if (!socket) return;

        const handleMessage = (event: MessageEvent) => {
            let response: SocketResponse<unknown>;
            try {
                response = JSON.parse(event.data as string);
            } catch {
                return;
            }
            const ok = response.status === 'success';

            switch (response.event) {
                case 'CHAT_PEOPLE_GET_MES':
                case 'GET_ROOM_CHAT_MES': {
                    const pending = pendingHistoryRef.current;
                    if (!pending) break;

                    if (ok && Array.isArray(response.data)) break;

                    if (!ok) {
                        finishHistory();
                        dispatch(setRoomError(response.mes ?? 'Không tải được lịch sử phòng'));
                        break;
                    }

                    const room = normalizeRoomDetail(response.data, pending.name);
                    if (!room) {
                        finishHistory();
                        dispatch(setRoomError('Dữ liệu lịch sử phòng không hợp lệ'));
                        break;
                    }

                    if (room.name !== pending.name) {
                        dispatch(setRoomDetail({ room, page: 1 }));
                        break;
                    }

                    finishHistory();
                    dispatch(setRoomDetail({ room, page: pending.page }));
                    if (room.own === currentUser) dispatch(markRoomOwned(room.name));
                    break;
                }

                case 'SEND_CHAT': {
                    if (!ok) {
                        if (Date.now() - lastRoomSendAtRef.current < SEND_ERROR_WINDOW_MS) {
                            dispatch(setRoomError(response.mes ?? 'Gửi tin nhắn thất bại'));
                        }
                        break;
                    }

                    const raw = response.data as { type?: unknown; to?: unknown } | undefined;
                    if (!raw || (raw.type !== 1 && raw.type !== 'room')) break;

                    const message = normalizeRoomMessage(
                        response.data,
                        typeof raw.to === 'string' ? raw.to : ''
                    );
                    if (!message || !message.to) break;

                    if (message.name === currentUser) break;

                    dispatch(addRoomMessage(message));
                    break;
                }

                default:
                    break;
            }
        };

        socket.addEventListener('message', handleMessage);
        return () => socket.removeEventListener('message', handleMessage);
    }, [socket, currentUser, dispatch, finishHistory]);

    const loadRoomHistory = useCallback(
        (roomName: string, page: number) => {
            clearHistoryTimer();
            pendingHistoryRef.current = { name: roomName, page };
            dispatch(setRoomLoadingHistory(true));

            historyTimerRef.current = setTimeout(() => {
                historyTimerRef.current = null;
                pendingHistoryRef.current = null;
                dispatch(setRoomLoadingHistory(false));
                dispatch(setRoomError('Không nhận được lịch sử phòng từ máy chủ'));
            }, HISTORY_TIMEOUT_MS);

            const sent = sendSocketEvent<RoomHistoryPayload>(socket, ROOM_HISTORY_EVENT, {
                name: roomName,
                page,
            });
            if (!sent) {
                finishHistory();
                dispatch(setRoomError('Chưa kết nối tới máy chủ'));
            }
        },
        [socket, dispatch, clearHistoryTimer, finishHistory]
    );

    const sendRoomMessage = useCallback(
        (roomName: string, text: string) => {
            const sent = sendSocketEvent<SendRoomChatPayload>(socket, 'SEND_CHAT', {
                type: 'room',
                to: roomName,
                mes: text,
            });
            if (!sent) {
                dispatch(setRoomError('Chưa kết nối tới máy chủ, không gửi được tin nhắn'));
                return;
            }

            lastRoomSendAtRef.current = Date.now();
            dispatch(
                addRoomMessage({
                    name: currentUser,
                    to: roomName,
                    mes: text,
                    createAt: new Date().toISOString().slice(0, 19).replace('T', ' '),
                    type: 1,
                })
            );
        },
        [socket, currentUser, dispatch]
    );

    return { loadRoomHistory, sendRoomMessage };
};