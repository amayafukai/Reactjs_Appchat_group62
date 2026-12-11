import React, { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { setActiveChatUser, setCheckedUser } from '../../store/slices/chatSlice';
import type { ChatUser, SidebarTab } from '../../types/chat.types';
import { RoomList } from '../room/RoomList';

interface SidebarProps {
  activeTab: SidebarTab;
  onChangeTab: (tab: SidebarTab) => void;
  onSelectUser: (username: string) => void;
  onCheckUser: (username: string) => void;
  onSelectRoom: (roomName: string) => void;
  onOpenCreateRoomModal: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
                                                  activeTab,
                                                  onChangeTab,
                                                  onSelectUser,
                                                  onCheckUser,
                                                  onSelectRoom,
                                                  onOpenCreateRoomModal,
                                                }) => {
  const dispatch = useDispatch();
  const [searchTerm, setSearchTerm] = useState('');


  const { userList, activeChatUser, checkedUser } = useSelector(
      (state: { chat: { userList: ChatUser[]; activeChatUser: string | null; checkedUser: { username: string; exists: boolean; isOnline: boolean } | null } }) => state.chat
  );

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchTerm.trim();
    if (!trimmed) {
      dispatch(setCheckedUser(null));
      return;
    }
    onCheckUser(trimmed);
  };

  const handleChooseConversation = (username: string) => {
    dispatch(setActiveChatUser(username));
    onSelectUser(username);
  };

  const tabBar = (
      <div style={styles.tabBar}>
        <button
            type="button"
            onClick={() => onChangeTab('people')}
            style={{ ...styles.tabBtn, ...(activeTab === 'people' ? styles.tabBtnActive : {}) }}
        >
          Cá nhân
        </button>
        <button
            type="button"
            onClick={() => onChangeTab('room')}
            style={{ ...styles.tabBtn, ...(activeTab === 'room' ? styles.tabBtnActive : {}) }}
        >
          Nhóm
        </button>
      </div>
  );

  if (activeTab === 'room') {
    return (
        <div style={styles.sidebar}>
          {tabBar}
          <RoomList onSelectRoom={onSelectRoom} onOpenCreateModal={onOpenCreateRoomModal} />
        </div>
    );
  }

  return (
      <div style={styles.sidebar}>
        {tabBar}

        <div style={styles.header}>
          <h3 style={{ margin: 0 }}>Tin nhắn cá nhân</h3>
        </div>

        <form onSubmit={handleSearchSubmit} style={styles.searchBox}>
          <input
              type="text"
              placeholder="Nhập username để tìm..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={styles.searchInput}
          />
          <button type="submit" style={styles.searchBtn}>
            Tìm
          </button>
        </form>

        {checkedUser && (
            <div style={styles.checkResultBox}>
              {checkedUser.exists ? (
                  <div
                      style={styles.foundUserCard}
                      onClick={() => {
                        handleChooseConversation(checkedUser.username);
                        dispatch(setCheckedUser(null));
                        setSearchTerm('');
                      }}
                  >
                    <div>
                      <strong>{checkedUser.username}</strong>
                      <div style={{ fontSize: '12px', color: checkedUser.isOnline ? '#16a34a' : '#6b7280' }}>
                        {checkedUser.isOnline ? '● Đang hoạt động' : '○ Ngoại tuyến'}
                      </div>
                    </div>
                    <span style={styles.chatBadge}>Nhắn tin</span>
                  </div>
              ) : (
                  <div style={styles.notFoundText}>
                    Không tìm thấy tài khoản "{checkedUser.username}"
                  </div>
              )}
            </div>
        )}

        <div style={styles.userList}>
          {userList.length === 0 ? (
              <p style={styles.emptyText}>Chưa có cuộc trò chuyện nào. Hãy tìm username ở trên để bắt đầu!</p>
          ) : (
              userList.map((user) => {
                const isSelected = activeChatUser === user.name;
                return (
                    <div
                        key={user.name}
                        onClick={() => handleChooseConversation(user.name)}
                        style={{
                          ...styles.userItem,
                          backgroundColor: isSelected ? '#e0f2fe' : 'transparent',
                        }}
                    >
                      <div style={styles.avatar}>
                        {user.name.charAt(0).toUpperCase()}
                        <span
                            style={{
                              ...styles.statusDot,
                              backgroundColor: user.isOnline ? '#22c55e' : '#9ca3af',
                            }}
                        />
                      </div>
                      <div style={styles.userInfo}>
                        <div style={styles.userName}>{user.name}</div>
                        <div style={styles.userSub}>
                          {user.isOnline ? 'Online' : 'Offline'}
                        </div>
                      </div>
                    </div>
                );
              })
          )}
        </div>
      </div>
  );
};

const styles: Record<string, React.CSSProperties> = {
  sidebar: {
    width: '300px',
    flexShrink: 0,
    borderRight: '1px solid #e5e7eb',
    display: 'flex',
    flexDirection: 'column',
    height: '100%',
    backgroundColor: '#ffffff',
  },
  tabBar: {
    display: 'flex',
    borderBottom: '1px solid #e5e7eb',
  },
  tabBtn: {
    flex: 1,
    padding: '12px',
    border: 'none',
    borderBottom: '2px solid transparent',
    backgroundColor: 'transparent',
    cursor: 'pointer',
    fontSize: '14px',
    color: '#6b7280',
  },
  tabBtnActive: {
    color: '#2563eb',
    borderBottom: '2px solid #2563eb',
    fontWeight: 600,
  },
  header: {
    padding: '16px',
    borderBottom: '1px solid #e5e7eb',
  },
  searchBox: {
    display: 'flex',
    padding: '12px',
    gap: '8px',
    borderBottom: '1px solid #f3f4f6',
  },
  searchInput: {
    flex: 1,
    padding: '8px 12px',
    borderRadius: '6px',
    border: '1px solid #d1d5db',
    outline: 'none',
  },
  searchBtn: {
    padding: '8px 14px',
    borderRadius: '6px',
    border: 'none',
    backgroundColor: '#2563eb',
    color: '#fff',
    cursor: 'pointer',
  },
  checkResultBox: {
    padding: '8px 12px',
    backgroundColor: '#f8fafc',
    borderBottom: '1px solid #e2e8f0',
  },
  foundUserCard: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '8px',
    backgroundColor: '#fff',
    borderRadius: '6px',
    border: '1px solid #cbd5e1',
    cursor: 'pointer',
  },
  chatBadge: {
    fontSize: '12px',
    backgroundColor: '#dbeafe',
    color: '#1d4ed8',
    padding: '4px 8px',
    borderRadius: '4px',
    fontWeight: 500,
  },
  notFoundText: {
    fontSize: '13px',
    color: '#dc2626',
  },
  userList: {
    flex: 1,
    overflowY: 'auto',
  },
  emptyText: {
    padding: '20px',
    textAlign: 'center',
    color: '#6b7280',
    fontSize: '14px',
  },
  userItem: {
    display: 'flex',
    alignItems: 'center',
    padding: '12px 16px',
    cursor: 'pointer',
    borderBottom: '1px solid #f9fafb',
    gap: '12px',
  },
  avatar: {
    position: 'relative',
    width: '40px',
    height: '40px',
    borderRadius: '50%',
    backgroundColor: '#3b82f6',
    color: '#fff',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontWeight: 'bold',
  },
  statusDot: {
    position: 'absolute',
    bottom: '0',
    right: '0',
    width: '10px',
    height: '10px',
    borderRadius: '50%',
    border: '2px solid #fff',
  },
  userInfo: {
    flex: 1,
  },
  userName: {
    fontWeight: 600,
    fontSize: '15px',
    color: '#111827',
  },
  userSub: {
    fontSize: '12px',
    color: '#6b7280',
  },
};