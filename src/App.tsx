import { useEffect, useState } from 'react';
import { ChatPage } from './pages/ChatPage';

const WS_URL = 'wss://chat.longapp.io.vn/chat/chat';

const devParams = import.meta.env.DEV ? new URLSearchParams(window.location.search) : null;
const TEST_USER = devParams?.get('user') ?? 'sv1';
const TEST_PASS = devParams?.get('pass') ?? '123456';

export default function App() {
  const [socket, setSocket] = useState<WebSocket | null>(null);

  useEffect(() => {
    const ws = new WebSocket(WS_URL);
    ws.onopen = () => {
      ws.send(
          JSON.stringify({
            action: 'onchat',
            data: { event: 'LOGIN', data: { user: TEST_USER, pass: TEST_PASS } },
          })
      );
      setSocket(ws);
    };
    return () => ws.close();
  }, []);

  return <ChatPage socket={socket} currentUser={TEST_USER} />;
}