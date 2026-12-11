import { useEffect, useState, type CSSProperties, type FC, type FormEvent } from 'react';

type ModalMode = 'create' | 'join';

interface CreateRoomModalProps {
    isOpen: boolean;
    isSubmitting: boolean;
    serverError: string | null;
    onClose: () => void;
    onCreate: (roomName: string) => void;
    onJoin: (roomName: string) => void;
    onClearError: () => void;
}

type ModalContentProps = Omit<CreateRoomModalProps, 'isOpen'>;

export const CreateRoomModal: FC<CreateRoomModalProps> = ({ isOpen, ...rest }) => {
    if (!isOpen) return null;
    return <ModalContent {...rest} />;
};

const ModalContent: FC<ModalContentProps> = ({
                                                 isSubmitting,
                                                 serverError,
                                                 onClose,
                                                 onCreate,
                                                 onJoin,
                                                 onClearError,
                                             }) => {
    const [mode, setMode] = useState<ModalMode>('create');
    const [roomName, setRoomName] = useState('');
    const [localError, setLocalError] = useState<string | null>(null);

    // Nhấn Escape để đóng modal (trừ khi đang gửi request)
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape' && !isSubmitting) onClose();
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isSubmitting, onClose]);

    const errorText = localError ?? serverError;

    const handleChangeMode = (next: ModalMode) => {
        if (next === mode || isSubmitting) return;
        setMode(next);
        setLocalError(null);
        onClearError();
    };

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();
        if (isSubmitting) return;

        const trimmed = roomName.trim();
        if (!trimmed) {
            setLocalError('Vui lòng nhập tên phòng');
            return;
        }

        setLocalError(null);
        onClearError();
        if (mode === 'create') onCreate(trimmed);
        else onJoin(trimmed);
    };

    const handleOverlayClick = () => {
        if (!isSubmitting) onClose();
    };

    const isCreate = mode === 'create';

    return (
        <div style={styles.overlay} onClick={handleOverlayClick}>
            <div
                style={styles.modal}
                role="dialog"
                aria-modal="true"
                aria-label="Tạo hoặc tham gia phòng chat"
                onClick={(e) => e.stopPropagation()}
            >
                <div style={styles.header}>
                    <h3 style={styles.title}>Phòng chat nhóm</h3>
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={isSubmitting}
                        style={styles.closeBtn}
                        aria-label="Đóng"
                    >
                        ✕
                    </button>
                </div>

                <div style={styles.tabs}>
                    <button
                        type="button"
                        onClick={() => handleChangeMode('create')}
                        style={{ ...styles.tab, ...(isCreate ? styles.tabActive : {}) }}
                    >
                        Tạo phòng mới
                    </button>
                    <button
                        type="button"
                        onClick={() => handleChangeMode('join')}
                        style={{ ...styles.tab, ...(!isCreate ? styles.tabActive : {}) }}
                    >
                        Tham gia phòng
                    </button>
                </div>

                <form onSubmit={handleSubmit} style={styles.form}>
                    <label htmlFor="room-name-input" style={styles.label}>
                        {isCreate ? 'Tên phòng muốn tạo' : 'Tên phòng muốn tham gia'}
                    </label>
                    <input
                        id="room-name-input"
                        type="text"
                        autoFocus
                        value={roomName}
                        onChange={(e) => {
                            setRoomName(e.target.value);
                            if (localError) setLocalError(null);
                        }}
                        placeholder={isCreate ? 'Ví dụ: ABC' : 'Nhập chính xác tên phòng'}
                        disabled={isSubmitting}
                        style={styles.input}
                    />

                    {errorText && <div style={styles.error}>{errorText}</div>}

                    <div style={styles.actions}>
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={isSubmitting}
                            style={styles.cancelBtn}
                        >
                            Huỷ
                        </button>
                        <button
                            type="submit"
                            disabled={isSubmitting}
                            style={{ ...styles.submitBtn, opacity: isSubmitting ? 0.6 : 1 }}
                        >
                            {isSubmitting ? 'Đang xử lý...' : isCreate ? 'Tạo phòng' : 'Tham gia'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

const styles: Record<string, CSSProperties> = {
    overlay: {
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(15, 23, 42, 0.5)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1000,
    },
    modal: {
        width: '380px',
        maxWidth: '90vw',
        backgroundColor: '#ffffff',
        borderRadius: '12px',
        boxShadow: '0 20px 40px rgba(0, 0, 0, 0.2)',
        overflow: 'hidden',
        textAlign: 'left',
    },
    header: {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '14px 18px',
        borderBottom: '1px solid #e5e7eb',
    },
    title: { margin: 0, fontSize: '16px', color: '#111827' },
    closeBtn: {
        border: 'none',
        background: 'transparent',
        fontSize: '16px',
        cursor: 'pointer',
        color: '#6b7280',
    },
    tabs: {
        display: 'flex',
        borderBottom: '1px solid #e5e7eb',
    },
    tab: {
        flex: 1,
        padding: '10px',
        border: 'none',
        borderBottom: '2px solid transparent',
        background: 'transparent',
        cursor: 'pointer',
        fontSize: '14px',
        color: '#6b7280',
    },
    tabActive: {
        color: '#2563eb',
        borderBottom: '2px solid #2563eb',
        fontWeight: 600,
    },
    form: {
        display: 'flex',
        flexDirection: 'column',
        gap: '10px',
        padding: '18px',
    },
    label: { fontSize: '13px', color: '#374151', fontWeight: 500 },
    input: {
        padding: '9px 12px',
        borderRadius: '6px',
        border: '1px solid #d1d5db',
        outline: 'none',
        fontSize: '14px',
    },
    error: {
        fontSize: '13px',
        color: '#dc2626',
        backgroundColor: '#fef2f2',
        border: '1px solid #fecaca',
        borderRadius: '6px',
        padding: '8px 10px',
    },
    actions: {
        display: 'flex',
        justifyContent: 'flex-end',
        gap: '8px',
        marginTop: '6px',
    },
    cancelBtn: {
        padding: '8px 14px',
        borderRadius: '6px',
        border: '1px solid #d1d5db',
        backgroundColor: '#ffffff',
        cursor: 'pointer',
        fontSize: '14px',
        color: '#374151',
    },
    submitBtn: {
        padding: '8px 16px',
        borderRadius: '6px',
        border: 'none',
        backgroundColor: '#2563eb',
        color: '#ffffff',
        cursor: 'pointer',
        fontSize: '14px',
        fontWeight: 500,
    },
};