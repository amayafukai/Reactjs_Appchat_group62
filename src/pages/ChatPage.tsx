import React, { useState } from 'react';
import { Sidebar } from '../components/chat/Sidebar';
import { ChatWindow } from '../components/chat/ChatWindow';
import { usePeopleChat } from '../hooks/usePeopleChat';
import { usePeopleMessages } from '../hooks/usePeopleMessages';
import type { SidebarTab } from '../types/chat.types';

interface ChatPageProps {
  socket: WebSocket | null;
  currentUser: string;
}

export const ChatPage: React.FC<ChatPageProps> = ({ socket, currentUser }) => {
  const [activeTab, setActiveTab] = useState<SidebarTab>('people');

  // Sử dụng 2 custom hooks vừa tách
  const { checkUserStatus } = usePeopleChat(socket);
  const { loadPeopleHistory, sendPeopleMessage } = usePeopleMessages(socket, currentUser);

  const handleSelectUser = (username: string) => {
    loadPeopleHistory(username, 1);
    checkUserStatus(username);
  };

  return (
    <div style={styles.pageContainer}>
      <Sidebar
        activeTab={activeTab}
        onChangeTab={setActiveTab}
        onSelectUser={handleSelectUser}
        onCheckUser={checkUserStatus}
        onSelectRoom={() => {
          // Thành viên 3 nối hàm chọn phòng ở đây
        }}
        onOpenCreateRoomModal={() => {
          // Thành viên 3 nối modal tạo phòng ở đây
        }}
      />
      <ChatWindow
        currentUser={currentUser}
        onSendMessage={sendPeopleMessage}
        onLoadMoreHistory={loadPeopleHistory}
      />
    </div>
  );
};

const styles: Record<string, React.CSSProperties> = {
  pageContainer: {
    display: 'flex',
    width: '100vw',
    height: '100vh',
    overflow: 'hidden',
    fontFamily: 'system-ui, -apple-system, sans-serif',
  },
};