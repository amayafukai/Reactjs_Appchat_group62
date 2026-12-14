import React from 'react';

interface MessageSearchBarProps {
  keyword: string;
  onChangeKeyword: (value: string) => void;
  matchCount: number;
  onClose: () => void;
}

export const MessageSearchBar: React.FC<MessageSearchBarProps> = ({
  keyword,
  onChangeKeyword,
  matchCount,
  onClose,
}) => {
  return (
    <div style={styles.bar}>
      <input
        type="text"
        autoFocus
        placeholder="Tìm nội dung trong cuộc trò chuyện..."
        value={keyword}
        onChange={(e) => onChangeKeyword(e.target.value)}
        style={styles.input}
      />
      {keyword && (
        <span style={styles.counter}>{matchCount} kết quả</span>
      )}
      <button type="button" onClick={onClose} style={styles.closeBtn}>
        Đóng
      </button>
    </div>
  );
};

const styles: Record<string, React.CSSProperties> = {
  bar: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '8px 20px',
    backgroundColor: '#f1f5f9',
    borderBottom: '1px solid #e2e8f0',
  },
  input: {
    flex: 1,
    padding: '6px 12px',
    borderRadius: '6px',
    border: '1px solid #cbd5e1',
    fontSize: '13px',
    outline: 'none',
  },
  counter: {
    fontSize: '12px',
    color: '#475569',
    whiteSpace: 'nowrap',
  },
  closeBtn: {
    padding: '5px 10px',
    borderRadius: '6px',
    border: '1px solid #cbd5e1',
    backgroundColor: '#ffffff',
    fontSize: '12px',
    cursor: 'pointer',
  },
};