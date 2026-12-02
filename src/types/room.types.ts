export type RoomMessageKind = 0 | 1;

export const ROOM_PAGE_SIZE = 50;

export const ROOM_TYPE = 1 as const;

export interface RoomMember {
    id: number;
    name: string;
}

export interface RoomMessage {
    id?: number;
    name: string;
    to: string;
    mes: string;
    createAt?: string;
    type: RoomMessageKind;
}

export interface RoomListItem {
    name: string;
    type: typeof ROOM_TYPE;
    actionTime: string;
}

export interface UserListEntry {
    name: string;
    type: number;
    actionTime: string;
}

export interface RoomDetailResponse {
    name: string;
    user: RoomMember[];
    chatMess: RoomMessage[];
    own?: string;
}

export interface CreateRoomPayload {
    name: string;
}

export interface JoinRoomPayload {
    name: string;
}

export interface OutRoomPayload {
    name: string;
}

export interface RoomHistoryPayload {
    name: string;
    page: number;
}

export interface SendRoomChatPayload {
    type: 'room';
    to: string;
    mes: string;
}

export const isRoomMessage = (value: unknown): value is RoomMessage => {
    if (typeof value !== 'object' || value === null) return false;
    const v = value as Record<string, unknown>;
    return (
        typeof v.name === 'string' &&
        typeof v.to === 'string' &&
        typeof v.mes === 'string' &&
        v.type === 1
    );
};