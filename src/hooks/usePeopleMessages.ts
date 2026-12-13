import { useEffect, useCallback, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  setPeopleMessages,
  addRealtimePeopleMessage,
  setLoadingHistory,
} from '../store/slices/chatSlice';
import type {
  ChatMessage,
  SocketEventName,
  SocketRequest,
  SocketResponse,
} from '../types/chat.types';

export const usePeopleMessages = (socket: WebSocket | null, currentUser: string) => {
  const dispatch = useDispatch();
  const activeChatUser = useSelector(
    (state: { chat: { activeChatUser: string | null } }) => state.chat.activeChatUser
  );

  // Lưu lại trang đang yêu cầu để map đúng page khi server trả về GET_PEOPLE_CHAT_MES
  const requestedPageRef = useRef<number>(1);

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

  // Tải lịch sử tin nhắn với một người theo số trang
  const loadPeopleHistory = useCallback(
    (partner: string, page = 1) => {
      requestedPageRef.current = page;
      dispatch(setLoadingHistory(true));
      sendEvent('GET_PEOPLE_CHAT_MES', { name: partner, page });
    },
    [sendEvent, dispatch]
  );

  // Gửi tin nhắn cá nhân
  const sendPeopleMessage = useCallback(
    (to: string, mess: string) => {
      const trimmed = mess.trim();
      if (!trimmed) return;
      sendEvent('SEND_CHAT', {
        type: 'people',
        to,
        mess: trimmed,
      });
    },
    [sendEvent]
  );

  // Lắng nghe phản hồi của GET_PEOPLE_CHAT_MES và SEND_CHAT
  useEffect(() => {
    if (!socket) return;

    const handleMessage = (event: MessageEvent) => {
      try {
        const response: SocketResponse<unknown> = JSON.parse(event.data);

        if (response.event === 'GET_PEOPLE_CHAT_MES') {
          if (response.status === 'success' && Array.isArray(response.data) && activeChatUser) {
            dispatch(
              setPeopleMessages({
                partner: activeChatUser,
                messages: response.data as ChatMessage[],
                page: requestedPageRef.current,
              })
            );
          } else {
            dispatch(setLoadingHistory(false));
          }
        } else if (response.event === 'SEND_CHAT') {
          if (response.status === 'success' && response.data) {
            const msgData = response.data as ChatMessage;
            if (msgData.type === 'people' || !msgData.type) {
              dispatch(
                addRealtimePeopleMessage({
                  message: msgData,
                  currentUser,
                })
              );
            }
          }
        }
      } catch (error) {
        console.error('Lỗi xử lý socket trong usePeopleMessages:', error);
      }
    };

    socket.addEventListener('message', handleMessage);
    return () => {
      socket.removeEventListener('message', handleMessage);
    };
  }, [socket, activeChatUser, currentUser, dispatch]);

  return {
    loadPeopleHistory,
    sendPeopleMessage,
  };
};