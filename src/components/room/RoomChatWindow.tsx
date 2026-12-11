import { useEffect, useRef, type CSSProperties, type FC } from 'react';
import { useAppSelector } from '../../store/hooks';
import { parseMessageTime } from '../../types/api';
import type { RoomMessage } from '../../types/room.types';
import { MessageInput } from '../chat/MessageInput';

interface RoomChatWindowProps {
    roomName: string | null;
    currentUser: string;
    errorMessage: string | null;
    onDismissError: () => void;
    onSendMessage: (roomName: string, text: string) => void;
    onLoadMoreHistory: (roomName: string, nextPage: number) => void;
}

const NO_MESSAGES: RoomMessage[] = [];

const formatTime = (value?: string): string => {
    if (!value) return '';
    const date = parseMessageTime(value);
    return Number.isNaN(date.getTime()) ? value : date.toLocaleString('vi-VN');
};

export const RoomChatWindow: FC<RoomChatWindowProps> = ({
                                                            roomName,
                                                            currentUser,
                                                            errorMessage,
                                                            onDismissError,
                                                            onSendMessage,
                                                            onLoadMoreHistory,
                                                        }) => {
    const bottomRef = useRef<HTMLDivElement | null>(null);

    const key = roomName ?? '';
    const messages = useAppSelector((s) => s.room.messagesByRoom[key]) ?? NO_MESSAGES;
    const currentPage = useAppSelector((s) => s.room.pageByRoom[key]) ?? 1;
    const hasMore = useAppSelector((s) => s.room.hasMoreByRoom[key]) ?? true;
    const memberCount = useAppSelector((s) => s.room.membersByRoom[key]?.length ?? 0);
    const isLoadingHistory = useAppSelector((s) => s.room.isLoadingHistory);

    const lastMessage = messages[messages.length - 1];
    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [lastMessage, roomName]);

    if (!roomName) {
        return (
            <div style={styles.emptyWindow}>
                <h3>Chat nhóm</h3>
                <p>Chọn một phòng bên trái, hoặc tạo / tham gia phòng mới để bắt đầu nhắn tin.</p>
            </div>
        );
    }

    return (
        <div style={styles.window}>
            <div style={styles.header}>
                <h4 style={styles.title}>{roomName}</h4>
                <span style={styles.subTitle}>{memberCount} thành viên</span>
            </div>

            {errorMessage && (
                <div style={styles.errorBanner}>
                    <span>{errorMessage}</span>
                    <button type="button" onClick={onDismissError} style={styles.errorClose} aria-label="Đóng thông báo">
                        ✕
                    </button>
                </div>
            )}

            <div style={styles.messageList}>
                {hasMore && (
                    <div style={{ textAlign: 'center', marginBottom: 12 }}>
                        <button
                            type="button"
                            disabled={isLoadingHistory}
                            onClick={() => onLoadMoreHistory(roomName, currentPage + 1)}
                            style={styles.loadMoreBtn}
                        >
                            {isLoadingHistory ? 'Đang tải...' : 'Tải tin nhắn cũ hơn'}
                        </button>
                    </div>
                )}

                {messages.length === 0 && !isLoadingHistory && (
                    <p style={styles.emptyText}>Chưa có tin nhắn nào trong phòng này.</p>
                )}

                {messages.map((msg, index) => {
                    const isMine = msg.name === currentUser;
                    return (
                        <div
                            key={msg.id ?? `${index}-${msg.createAt ?? ''}`}
                            style={{ ...styles.messageRow, justifyContent: isMine ? 'flex-end' : 'flex-start' }}
                        >
                            <div
                                style={{
                                    ...styles.bubble,
                                    backgroundColor: isMine ? '#2563eb' : '#f3f4f6',
                                    color: isMine ? '#fff' : '#111827',
                                }}
                            >
                                {!isMine && <div style={styles.senderName}>{msg.name}</div>}
                                <div>{msg.mes}</div>
                                {msg.createAt && (
                                    <div style={{ fontSize: 10, marginTop: 4, opacity: 0.75, textAlign: 'right' }}>
                                        {formatTime(msg.createAt)}
                                    </div>
                                )}
                            </div>
                        </div>
                    );
                })}
                <div ref={bottomRef} />
            </div>

            <MessageInput onSend={(text) => onSendMessage(roomName, text)} />
        </div>
    );
};

const styles: Record<string, CSSProperties> = {
    window: {
        flex: 1,
        minWidth: 0,
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        backgroundColor: '#fff',
        textAlign: 'left',
    },
    emptyWindow: {
        flex: 1,
        minWidth: 0,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        color: '#6b7280',
        backgroundColor: '#f9fafb',
    },
    header: {
        padding: '14px 20px',
        borderBottom: '1px solid #e5e7eb',
        display: 'flex',
        flexDirection: 'column',
        gap: 2,
    },
    title: { margin: 0, fontSize: 16 },
    subTitle: { fontSize: 12, color: '#6b7280' },
    errorBanner: {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 8,
        padding: '8px 20px',
        fontSize: 13,
        color: '#b91c1c',
        backgroundColor: '#fef2f2',
        borderBottom: '1px solid #fecaca',
    },
    errorClose: {
        border: 'none',
        background: 'transparent',
        cursor: 'pointer',
        color: '#b91c1c',
        fontSize: 14,
    },
    messageList: {
        flex: 1,
        padding: 20,
        overflowY: 'auto',
        display: 'flex',
        flexDirection: 'column',
        gap: 10,
        backgroundColor: '#f8fafc',
    },
    loadMoreBtn: {
        padding: '6px 12px',
        fontSize: 12,
        borderRadius: 12,
        border: '1px solid #cbd5e1',
        backgroundColor: '#fff',
        cursor: 'pointer',
        color: '#475569',
    },
    emptyText: { textAlign: 'center', color: '#6b7280', fontSize: 13 },
    messageRow: { display: 'flex', width: '100%' },
    bubble: {
        maxWidth: '65%',
        padding: '10px 14px',
        borderRadius: 16,
        fontSize: 14,
        lineHeight: 1.4,
        wordBreak: 'break-word',
    },
    senderName: { fontSize: 12, fontWeight: 600, marginBottom: 2, color: '#7c3aed' },
};