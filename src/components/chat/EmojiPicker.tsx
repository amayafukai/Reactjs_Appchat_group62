import React, { useState } from 'react';

interface EmojiPickerProps {
  onSelectEmoji: (emoji: string) => void;
  disabled?: boolean;
}

const EMOJI_LIST = [
  '😀', '😂', '🥰', '😎', '😭', '😡', '👍', '❤️',
  '🎉', '🔥', '🙏', '🤝', '👀', '✨', '💯', '🚀',
];

export const EmojiPicker: React.FC<EmojiPickerProps> = ({ onSelectEmoji, disabled }) => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div style={{ position: 'relative' }}>
      <button
        type="button"
        disabled={disabled}
        onClick={() => setIsOpen((prev) => !prev)}
        title="Chèn biểu tượng cảm xúc"
        style={styles.triggerBtn}
      >
        😊
      </button>

      {isOpen && !disabled && (
        <div style={styles.popover}>
          {EMOJI_LIST.map((emoji) => (
            <button
              key={emoji}
              type="button"
              onClick={() => {
                onSelectEmoji(emoji);
                setIsOpen(false);
              }}
              style={styles.emojiBtn}
            >
              {emoji}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

const styles: Record<string, React.CSSProperties> = {
  triggerBtn: {
    width: '38px',
    height: '38px',
    borderRadius: '50%',
    border: '1px solid #d1d5db',
    backgroundColor: '#f9fafb',
    fontSize: '18px',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  popover: {
    position: 'absolute',
    bottom: '46px',
    left: 0,
    width: '220px',
    padding: '8px',
    backgroundColor: '#ffffff',
    borderRadius: '10px',
    border: '1px solid #e5e7eb',
    boxShadow: '0 4px 12px rgba(0,0,0,0.12)',
    display: 'grid',
    gridTemplateColumns: 'repeat(4, 1fr)',
    gap: '4px',
    zIndex: 20,
  },
  emojiBtn: {
    border: 'none',
    background: 'transparent',
    fontSize: '20px',
    padding: '6px',
    borderRadius: '6px',
    cursor: 'pointer',
  },
};