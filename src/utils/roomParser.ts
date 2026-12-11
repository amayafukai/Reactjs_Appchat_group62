import type { RoomDetailResponse, RoomMember, RoomMessage } from '../types/room.types';

const isRecord = (value: unknown): value is Record<string, unknown> =>
    typeof value === 'object' && value !== null && !Array.isArray(value);

const toMember = (raw: unknown, index: number): RoomMember | null => {
    if (!isRecord(raw) || typeof raw.name !== 'string') return null;
    return {
        id: typeof raw.id === 'number' ? raw.id : index,
        name: raw.name,
    };
};

export const normalizeRoomMessage = (
    raw: unknown,
    fallbackRoom: string
): RoomMessage | null => {
    if (!isRecord(raw) || typeof raw.name !== 'string') return null;

    const text =
        typeof raw.mes === 'string' ? raw.mes : typeof raw.mess === 'string' ? raw.mess : null;
    if (text === null) return null;

    return {
        id: typeof raw.id === 'number' && raw.id > 0 ? raw.id : undefined,
        name: raw.name,
        to: typeof raw.to === 'string' ? raw.to : fallbackRoom,
        mes: text,
        createAt: typeof raw.createAt === 'string' ? raw.createAt : undefined,
        type: 1,
    };
};

export const normalizeRoomDetail = (
    raw: unknown,
    fallbackName?: string
): RoomDetailResponse | null => {
    if (!isRecord(raw)) return null;

    const name = typeof raw.name === 'string' ? raw.name : fallbackName;
    if (!name) return null;

    const rawMembers: unknown[] = Array.isArray(raw.user)
        ? raw.user
        : Array.isArray(raw.userList)
            ? raw.userList
            : [];
    const rawMessages: unknown[] = Array.isArray(raw.chatMess)
        ? raw.chatMess
        : Array.isArray(raw.chatData)
            ? raw.chatData
            : [];

    const user = rawMembers
        .map((item, index) => toMember(item, index))
        .filter((member): member is RoomMember => member !== null);

    const chatMess = rawMessages
        .map((item) => normalizeRoomMessage(item, name))
        .filter((message): message is RoomMessage => message !== null);

    return {
        name,
        user,
        chatMess,
        own: typeof raw.own === 'string' ? raw.own : undefined,
    };
};