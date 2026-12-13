import { useEffect, useCallback } from 'react';
import { useDispatch } from 'react-redux';
import { setUserList, setCheckedUser } from '../store/slices/chatSlice';
import type {
  ChatUser,
  SocketEventName,
  SocketRequest,
  SocketResponse,
} from '../types/chat.types';

export const usePeopleChat = (socket: WebSocket | null) => {
  const dispatch = useDispatch();

  const sendEvent = useCallback(
    <T,>(event: SocketEventName, data?: T) => {
      if (!socket || socket.readyState !== WebSocket.OPEN) return;
      const payload: SocketRequest<T> = {
        action: 'onchat',
        data: data !== undefined ? { event, data } : { event },
      };
      socket.send(JSON.stringify(payload));
    },
    [socket]
  );

  // Gọi lấy danh sách user đã từng chat
  const fetchUserList = useCallback(() => {
    sendEvent('GET_USER_LIST');
  }, [sendEvent]);

  // Kiểm tra tài khoản tồn tại và trạng thái online
  const checkUserStatus = useCallback(
    (username: string) => {
      const trimmed = username.trim();
      if (!trimmed) return;
      sendEvent('CHECK_USER', { user: trimmed });
    },
    [sendEvent]
  );

  // Tự động tải danh sách khi socket mở kết nối
  useEffect(() => {
    if (socket && socket.readyState === WebSocket.OPEN) {
      fetchUserList();
    }
  }, [socket, fetchUserList]);

  // Lắng nghe phản hồi của GET_USER_LIST và CHECK_USER
  useEffect(() => {
    if (!socket) return;

    const handleMessage = (event: MessageEvent) => {
      try {
        const response: SocketResponse<unknown> = JSON.parse(event.data);

        if (response.event === 'GET_USER_LIST') {
          if (response.status === 'success' && Array.isArray(response.data)) {
            dispatch(setUserList(response.data as ChatUser[]));
          }
        } else if (response.event === 'CHECK_USER') {
          const checkData = response.data as
            | { status?: boolean; user?: string; online?: boolean }
            | boolean;

          if (typeof checkData === 'object' && checkData !== null) {
            dispatch(
              setCheckedUser({
                username: checkData.user || '',
                exists: response.status === 'success' && Boolean(checkData.status ?? true),
                isOnline: Boolean(checkData.online ?? checkData.status),
              })
            );
          }
        }
      } catch (error) {
        console.error('Lỗi xử lý socket trong usePeopleChat:', error);
      }
    };

    socket.addEventListener('message', handleMessage);
    return () => {
      socket.removeEventListener('message', handleMessage);
    };
  }, [socket, dispatch]);

  return {
    fetchUserList,
    checkUserStatus,
  };
};