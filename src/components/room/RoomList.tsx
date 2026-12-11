import type { CSSProperties, FC } from 'react';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { setActiveRoom } from '../../store/slices/roomSlice';

interface RoomListProps {
    onSelectRoom: (roomName: string) => void;
    onOpenCreateModal: () => void;
}

const formatActionTime = (value: string): string =>
    value.replace('T', ' ').slice(0, 16);

export const RoomList: FC<RoomListProps> = ({ onSelectRoom, onOpenCreateModal }) => {
    const dispatch = useAppDispatch();
    const rooms = useAppSelector((s) => s.room.rooms);
    const activeRoomName = useAppSelector((s) => s.room.activeRoomName);

    const handleChooseRoom = (roomName: string) => {
        dispatch(setActiveRoom(roomName));
        onSelectRoom(roomName);
    };

    return (
        <div style={styles.container}>
            <div style={styles.header}>
                <h3 style={styles.title}>Phòng chat nhóm</h3>
                <button type="button" onClick={onOpenCreateModal} style={styles.createBtn}>
                    + Tạo / Tham gia
                </button>
            </div>

            <div style={styles.list}>
                {rooms.length === 0 ? (
                    <p style={styles.emptyText}>
                        Bạn chưa tham gia phòng nào. Hãy tạo phòng mới hoặc tham gia một phòng có sẵn!
                    </p>
                ) : (
                    rooms.map((room) => {
                        const isSelected = activeRoomName === room.name;
                        return (
                            <div
                                key={room.name}
                                onClick={() => handleChooseRoom(room.name)}
                                style={{
                                    ...styles.item,
                                    backgroundColor: isSelected ? '#e0f2fe' : 'transparent',
                                }}
                            >
                                <div style={styles.avatar}>{room.name.charAt(0).toUpperCase()}</div>
                                <div style={styles.info}>
                                    <div style={styles.roomName}>{room.name}</div>
                                    <div style={styles.roomSub}>{formatActionTime(room.actionTime)}</div>
                                </div>
                            </div>
                        );
                    })
                )}
            </div>
        </div>
    );
};

const styles: Record<string, CSSProperties> = {
    container: {
        display: 'flex',
        flexDirection: 'column',
        flex: 1,
        minHeight: 0,
        backgroundColor: '#ffffff',
    },
    header: {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '8px',
        padding: '12px 16px',
        borderBottom: '1px solid #e5e7eb',
    },
    title: { margin: 0, fontSize: '15px', color: '#111827' },
    createBtn: {
        padding: '6px 10px',
        borderRadius: '6px',
        border: 'none',
        backgroundColor: '#2563eb',
        color: '#ffffff',
        cursor: 'pointer',
        fontSize: '12px',
        fontWeight: 500,
        whiteSpace: 'nowrap',
    },
    list: {
        flex: 1,
        overflowY: 'auto',
    },
    emptyText: {
        padding: '20px',
        textAlign: 'center',
        color: '#6b7280',
        fontSize: '14px',
    },
    item: {
        display: 'flex',
        alignItems: 'center',
        gap: '12px',
        padding: '12px 16px',
        cursor: 'pointer',
        borderBottom: '1px solid #f9fafb',
    },
    avatar: {
        width: '40px',
        height: '40px',
        borderRadius: '10px',
        backgroundColor: '#8b5cf6',
        color: '#ffffff',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontWeight: 'bold',
        flexShrink: 0,
    },
    info: { flex: 1, minWidth: 0, textAlign: 'left' },
    roomName: {
        fontWeight: 600,
        fontSize: '15px',
        color: '#111827',
        overflow: 'hidden',
        textOverflow: 'ellipsis',
        whiteSpace: 'nowrap',
    },
    roomSub: { fontSize: '12px', color: '#6b7280' },
};