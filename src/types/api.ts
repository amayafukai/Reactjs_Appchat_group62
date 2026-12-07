
export type MessageKind = 0 | 1;
export type SendKind = 'people' | 'room';

export interface WsResponse<T = unknown> {
    status: 'success' | 'error';
    event: string;
    data?: T;
    mes?: string;
}

export interface AuthData { RE_LOGIN_CODE: string; }

export interface ConversationItem {
    name: string;
    type: MessageKind;
    actionTime: string;
}

export interface RoomMember { id: number; name: string; }


export interface ChatMessage {
    id: number;
    name: string;
    to: string;
    mes: string;
    createAt: string;
    type: MessageKind;
}


export interface PushMessage {
    id: 0;
    name: string;
    to: string;
    mes: string;
    type: MessageKind;
}


export interface RoomDetail {
    id: number;
    name: string;
    own: string;
    createTime: string;
    userList: RoomMember[];
    chatData: ChatMessage[];
}

export interface SendChatPayload { type: SendKind; to: string; mes: string; }
export interface CheckStatus { status: boolean; }


export interface UiMessage {
    key: string;
    name: string;
    to: string;
    mes: string;
    type: MessageKind;
    at: number;
    state: 'sending' | 'sent' | 'failed';
    serverId?: number;
}


export const parseMessageTime = (s: string) =>
    new Date(s.replace(' ', 'T') + 'Z');
export const parseRoomTime = (s: string) =>
    new Date(s.replace(' ', 'T').replace(/\.0$/, ''));