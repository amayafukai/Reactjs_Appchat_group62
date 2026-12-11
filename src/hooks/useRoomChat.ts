import { useCallback, useEffect, useRef } from 'react';
import { useAppDispatch } from '../store/hooks';
import {
    markRoomOwned,
    removeRoom,
    setActiveRoom,
    setRoomDetail,
    setRoomError,
    setRoomList,
    setRoomSubmitting,
} from '../store/slices/roomSlice';
import type { SocketResponse } from '../types/chat.types';
import type {
    CreateRoomPayload,
    JoinRoomPayload,
    OutRoomPayload,
    UserListEntry,
} from '../types/room.types';
import { normalizeRoomDetail } from '../utils/roomParser';
import { sendSocketEvent } from '../utils/socketRequest';

const SUBMIT_TIMEOUT_MS = 15_000;

export type RoomEnterKind = 'create' | 'join';

export const useRoomChat = (
    socket: WebSocket | null,
    currentUser: string,
    onEntered?: (roomName: string, via: RoomEnterKind) => void
) => {
    const dispatch = useAppDispatch();

    const pendingOutRoomRef = useRef<string | null>(null);
    const submitTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const onEnteredRef = useRef(onEntered);
    useEffect(() => {
        onEnteredRef.current = onEntered;
    }, [onEntered]);

    const clearSubmitTimer = useCallback(() => {
        if (submitTimerRef.current !== null) {
            clearTimeout(submitTimerRef.current);
            submitTimerRef.current = null;
        }
    }, []);

    const beginSubmit = useCallback(() => {
        dispatch(setRoomError(null));
        dispatch(setRoomSubmitting(true));
        clearSubmitTimer();
        submitTimerRef.current = setTimeout(() => {
            submitTimerRef.current = null;
            pendingOutRoomRef.current = null;
            dispatch(setRoomSubmitting(false));
            dispatch(setRoomError('Máy chủ không phản hồi, vui lòng thử lại'));
        }, SUBMIT_TIMEOUT_MS);
    }, [dispatch, clearSubmitTimer]);

    const endSubmit = useCallback(() => {
        clearSubmitTimer();
        dispatch(setRoomSubmitting(false));
    }, [dispatch, clearSubmitTimer]);

    // Dọn timer khi component bị huỷ
    useEffect(() => clearSubmitTimer, [clearSubmitTimer]);

    const refreshUserList = useCallback(() => {
        sendSocketEvent(socket, 'GET_USER_LIST');
    }, [socket]);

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
                // Lấy các phần tử type = 1 (phòng chat) từ danh sách chung
                case 'GET_USER_LIST': {
                    if (ok && Array.isArray(response.data)) {
                        dispatch(setRoomList(response.data as UserListEntry[]));
                    }
                    break;
                }

                case 'CREATE_ROOM': {
                    endSubmit();
                    if (!ok) {
                        dispatch(setRoomError(response.mes ?? 'Không thể tạo phòng'));
                        break;
                    }
                    const room = normalizeRoomDetail(response.data);
                    if (!room) {
                        dispatch(setRoomError('Dữ liệu phòng trả về không hợp lệ'));
                        break;
                    }
                    dispatch(setRoomDetail({ room, page: 1 }));
                    // Người tạo phòng tự động là chủ phòng
                    dispatch(markRoomOwned(room.name));
                    dispatch(setActiveRoom(room.name));
                    refreshUserList();
                    onEnteredRef.current?.(room.name, 'create');
                    break;
                }

                case 'JOIN_ROOM': {
                    endSubmit();
                    if (!ok) {
                        dispatch(setRoomError(response.mes ?? 'Không thể tham gia phòng'));
                        break;
                    }
                    const room = normalizeRoomDetail(response.data);
                    if (!room) {
                        dispatch(setRoomError('Dữ liệu phòng trả về không hợp lệ'));
                        break;
                    }
                    dispatch(setRoomDetail({ room, page: 1 }));
                    if (room.own === currentUser) dispatch(markRoomOwned(room.name));
                    dispatch(setActiveRoom(room.name));
                    refreshUserList();
                    onEnteredRef.current?.(room.name, 'join');
                    break;
                }

                case 'OUT_ROOM': {
                    endSubmit();
                    const roomName = pendingOutRoomRef.current;
                    pendingOutRoomRef.current = null;
                    if (!ok) {
                        dispatch(setRoomError(response.mes ?? 'Không thể rời phòng'));
                        break;
                    }
                    if (roomName) dispatch(removeRoom(roomName));
                    refreshUserList();
                    break;
                }

                default:
                    break;
            }
        };

        socket.addEventListener('message', handleMessage);
        return () => socket.removeEventListener('message', handleMessage);
    }, [socket, currentUser, dispatch, endSubmit, refreshUserList]);

    const createRoom = useCallback(
        (name: string) => {
            beginSubmit();
            const sent = sendSocketEvent<CreateRoomPayload>(socket, 'CREATE_ROOM', { name });
            if (!sent) {
                endSubmit();
                dispatch(setRoomError('Chưa kết nối tới máy chủ'));
            }
        },
        [socket, dispatch, beginSubmit, endSubmit]
    );

    const joinRoom = useCallback(
        (name: string) => {
            beginSubmit();
            const sent = sendSocketEvent<JoinRoomPayload>(socket, 'JOIN_ROOM', { name });
            if (!sent) {
                endSubmit();
                dispatch(setRoomError('Chưa kết nối tới máy chủ'));
            }
        },
        [socket, dispatch, beginSubmit, endSubmit]
    );

    const leaveRoom = useCallback(
        (name: string) => {
            beginSubmit();
            pendingOutRoomRef.current = name;
            const sent = sendSocketEvent<OutRoomPayload>(socket, 'OUT_ROOM', { name });
            if (!sent) {
                pendingOutRoomRef.current = null;
                endSubmit();
                dispatch(setRoomError('Chưa kết nối tới máy chủ'));
            }
        },
        [socket, dispatch, beginSubmit, endSubmit]
    );

    const clearError = useCallback(() => {
        dispatch(setRoomError(null));
    }, [dispatch]);

    return { createRoom, joinRoom, leaveRoom, clearError };
};