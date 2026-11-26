import type { CSSProperties, FC } from 'react';
import { useAppSelector } from '../../store/hooks';
import { selectIsRoomOwner } from '../../store/slices/roomSlice';
import type { RoomMember } from '../../types/room.types';

interface RoomInfoProps {
    roomName: string;
    currentUser: string;
    onLeave: (roomName: string) => void;
}

const NO_MEMBERS: RoomMember[] = [];

export const RoomInfo: FC<RoomInfoProps> = ({ roomName, currentUser, onLeave }) => {
    const members = useAppSelector((s) => s.room.membersByRoom[roomName]) ?? NO_MEMBERS;
    const isOwner = useAppSelector((s) => selectIsRoomOwner(s, roomName));
    const isSubmitting = useAppSelector((s) => s.room.isSubmitting);

    const sortedMembers = [...members].sort((a, b) => {
        if (a.name === currentUser) return -1;
        if (b.name === currentUser) return 1;
        return a.name.localeCompare(b.name);
    });

    const handleLeaveClick = () => {
        if (isOwner || isSubmitting) return;
        if (window.confirm(`Bạn có chắc muốn rời phòng "${roomName}"?`)) {
            onLeave(roomName);
        }
    };

    return (
        <aside style={styles.container}>
            <div style={styles.header}>
                <div style={styles.avatar}>{roomName.charAt(0).toUpperCase()}</div>
                <h4 style={styles.roomName}>{roomName}</h4>
                <span style={styles.memberCount}>{members.length} thành viên</span>
            </div>

            <div style={styles.sectionTitle}>Thành viên</div>
            <div style={styles.memberList}>
                {sortedMembers.length === 0 ? (
                    <p style={styles.emptyText}>Chưa có dữ liệu thành viên.</p>
                ) : (
                    sortedMembers.map((member) => {
                        const isMe = member.name === currentUser;
                        return (
                            <div key={member.id} style={styles.memberItem}>
                                <div style={styles.memberAvatar}>{member.name.charAt(0).toUpperCase()}</div>
                                <div style={styles.memberName}>
                                    {member.name}
                                    {isMe && <span style={styles.meTag}> (Bạn)</span>}
                                </div>
                                {isMe && isOwner && <span style={styles.ownerBadge}>Chủ phòng</span>}
                            </div>
                        );
                    })
                )}
            </div>

            <div style={styles.footer}>
                <button
                    type="button"
                    onClick={handleLeaveClick}
                    disabled={isOwner || isSubmitting}
                    style={{
                        ...styles.leaveBtn,
                        opacity: isOwner || isSubmitting ? 0.5 : 1,
                        cursor: isOwner || isSubmitting ? 'not-allowed' : 'pointer',
                    }}
                >
                    {isSubmitting ? 'Đang xử lý...' : 'Rời phòng'}
                </button>
                {isOwner && (
                    <p style={styles.ownerNote}>Chủ phòng không thể tự rời khỏi phòng.</p>
                )}
            </div>
        </aside>
    );
};

const styles: Record<string, CSSProperties> = {
    container: {
        width: '260px',
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        borderLeft: '1px solid #e5e7eb',
        backgroundColor: '#ffffff',
        textAlign: 'left',
    },
    header: {
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: '6px',
        padding: '20px 16px 14px',
        borderBottom: '1px solid #e5e7eb',
    },
    avatar: {
        width: '56px',
        height: '56px',
        borderRadius: '14px',
        backgroundColor: '#8b5cf6',
        color: '#ffffff',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontWeight: 'bold',
        fontSize: '22px',
    },
    roomName: {
        margin: 0,
        fontSize: '16px',
        color: '#111827',
        wordBreak: 'break-word',
        textAlign: 'center',
    },
    memberCount: { fontSize: '12px', color: '#6b7280' },
    sectionTitle: {
        padding: '12px 16px 6px',
        fontSize: '12px',
        fontWeight: 600,
        color: '#6b7280',
        textTransform: 'uppercase',
        letterSpacing: '0.04em',
    },
    memberList: {
        flex: 1,
        overflowY: 'auto',
        padding: '0 8px',
    },
    emptyText: {
        padding: '12px 8px',
        fontSize: '13px',
        color: '#6b7280',
    },
    memberItem: {
        display: 'flex',
        alignItems: 'center',
        gap: '10px',
        padding: '8px',
        borderRadius: '6px',
    },
    memberAvatar: {
        width: '32px',
        height: '32px',
        borderRadius: '50%',
        backgroundColor: '#3b82f6',
        color: '#ffffff',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontWeight: 'bold',
        fontSize: '13px',
        flexShrink: 0,
    },
    memberName: {
        flex: 1,
        fontSize: '14px',
        color: '#111827',
        overflow: 'hidden',
        textOverflow: 'ellipsis',
        whiteSpace: 'nowrap',
    },
    meTag: { color: '#6b7280', fontSize: '12px' },
    ownerBadge: {
        fontSize: '11px',
        backgroundColor: '#fef3c7',
        color: '#92400e',
        padding: '2px 6px',
        borderRadius: '4px',
        fontWeight: 500,
        whiteSpace: 'nowrap',
    },
    footer: {
        padding: '14px 16px',
        borderTop: '1px solid #e5e7eb',
    },
    leaveBtn: {
        width: '100%',
        padding: '9px',
        borderRadius: '6px',
        border: '1px solid #fecaca',
        backgroundColor: '#fef2f2',
        color: '#dc2626',
        fontSize: '14px',
        fontWeight: 500,
    },
    ownerNote: {
        margin: '8px 0 0',
        fontSize: '12px',
        color: '#6b7280',
        textAlign: 'center',
    },
};