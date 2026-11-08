import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { RootState } from '../store';
import {
    ROOM_PAGE_SIZE,
    ROOM_TYPE,
    type RoomDetailResponse,
    type RoomListItem,
    type RoomMember,
    type RoomMessage,
    type UserListEntry,
} from '../../types/room.types';

interface RoomState {
    rooms: RoomListItem[];
    activeRoomName: string | null;
    membersByRoom: Record<string, RoomMember[]>;
    messagesByRoom: Record<string, RoomMessage[]>;
    pageByRoom: Record<string, number>;
    hasMoreByRoom: Record<string, boolean>;
    ownedRoomNames: string[];
    isLoadingHistory: boolean;
    isSubmitting: boolean;
    error: string | null;
}

const initialState: RoomState = {
    rooms: [],
    activeRoomName: null,
    membersByRoom: {},
    messagesByRoom: {},
    pageByRoom: {},
    hasMoreByRoom: {},
    ownedRoomNames: [],
    isLoadingHistory: false,
    isSubmitting: false,
    error: null,
};

const toChronological = (messages: RoomMessage[]): RoomMessage[] => {
    const allHaveId = messages.every((m) => typeof m.id === 'number');
    if (allHaveId) {
        return [...messages].sort((a, b) => (a.id as number) - (b.id as number));
    }
    return [...messages].reverse();
};

const dedupeById = (messages: RoomMessage[]): RoomMessage[] => {
    const seen = new Set<number>();
    return messages.filter((m) => {
        if (typeof m.id !== 'number') return true;
        if (seen.has(m.id)) return false;
        seen.add(m.id);
        return true;
    });
};

const touchRoom = (state: RoomState, name: string): void => {
    const index = state.rooms.findIndex((r) => r.name === name);
    if (index !== -1) state.rooms.splice(index, 1);
    state.rooms.unshift({
        name,
        type: ROOM_TYPE,
        actionTime: new Date().toISOString(),
    });
};

const roomSlice = createSlice({
    name: 'room',
    initialState,
    reducers: {
        setRoomList: (state, action: PayloadAction<UserListEntry[]>) => {
            const incoming: RoomListItem[] = action.payload
                .filter((item) => item.type === ROOM_TYPE)
                .map((item) => ({
                    name: item.name,
                    type: ROOM_TYPE,
                    actionTime: item.actionTime,
                }));

            const incomingNames = new Set(incoming.map((r) => r.name));
            const localOnly = state.rooms.filter((r) => !incomingNames.has(r.name));

            state.rooms = [...localOnly, ...incoming];
        },

        upsertRoom: (state, action: PayloadAction<string>) => {
            const name = action.payload;
            if (!state.rooms.some((r) => r.name === name)) {
                state.rooms.unshift({
                    name,
                    type: ROOM_TYPE,
                    actionTime: new Date().toISOString(),
                });
            }
        },

        setActiveRoom: (state, action: PayloadAction<string | null>) => {
            const name = action.payload;
            state.activeRoomName = name;
            if (name === null) return;

            if (!state.pageByRoom[name]) state.pageByRoom[name] = 1;
            if (state.hasMoreByRoom[name] === undefined) state.hasMoreByRoom[name] = true;
            if (!state.rooms.some((r) => r.name === name)) {
                state.rooms.unshift({
                    name,
                    type: ROOM_TYPE,
                    actionTime: new Date().toISOString(),
                });
            }
        },

        setRoomDetail: (
            state,
            action: PayloadAction<{ room: RoomDetailResponse; page: number }>
        ) => {
            const { room, page } = action.payload;
            const name = room.name;
            const chronological = toChronological(room.chatMess);

            state.membersByRoom[name] = room.user;

            if (page <= 1) {
                state.messagesByRoom[name] = chronological;
            } else {
                const current = state.messagesByRoom[name] ?? [];
                state.messagesByRoom[name] = dedupeById([...chronological, ...current]);
            }

            state.pageByRoom[name] = Math.max(page, 1);
            state.hasMoreByRoom[name] = room.chatMess.length >= ROOM_PAGE_SIZE;
            state.isLoadingHistory = false;

            if (!state.rooms.some((r) => r.name === name)) {
                state.rooms.unshift({
                    name,
                    type: ROOM_TYPE,
                    actionTime: new Date().toISOString(),
                });
            }
        },

        setRoomMembers: (
            state,
            action: PayloadAction<{ name: string; members: RoomMember[] }>
        ) => {
            state.membersByRoom[action.payload.name] = action.payload.members;
        },

        addRoomMessage: (state, action: PayloadAction<RoomMessage>) => {
            const message = action.payload;
            const name = message.to;

            if (!state.messagesByRoom[name]) state.messagesByRoom[name] = [];
            const list = state.messagesByRoom[name];

            if (typeof message.id === 'number' && list.some((m) => m.id === message.id)) {
                return;
            }

            list.push(message);
            touchRoom(state, name);
        },

        markRoomOwned: (state, action: PayloadAction<string>) => {
            if (!state.ownedRoomNames.includes(action.payload)) {
                state.ownedRoomNames.push(action.payload);
            }
        },

        removeRoom: (state, action: PayloadAction<string>) => {
            const name = action.payload;
            state.rooms = state.rooms.filter((r) => r.name !== name);
            state.ownedRoomNames = state.ownedRoomNames.filter((n) => n !== name);
            delete state.membersByRoom[name];
            delete state.messagesByRoom[name];
            delete state.pageByRoom[name];
            delete state.hasMoreByRoom[name];
            if (state.activeRoomName === name) state.activeRoomName = null;
        },

        setRoomLoadingHistory: (state, action: PayloadAction<boolean>) => {
            state.isLoadingHistory = action.payload;
        },

        setRoomSubmitting: (state, action: PayloadAction<boolean>) => {
            state.isSubmitting = action.payload;
        },

        setRoomError: (state, action: PayloadAction<string | null>) => {
            state.error = action.payload;
        },

        /** Dùng khi đăng xuất */
        resetRoomState: () => initialState,
    },
});

export const {
    setRoomList,
    upsertRoom,
    setActiveRoom,
    setRoomDetail,
    setRoomMembers,
    addRoomMessage,
    markRoomOwned,
    removeRoom,
    setRoomLoadingHistory,
    setRoomSubmitting,
    setRoomError,
    resetRoomState,
} = roomSlice.actions;

export const selectIsRoomOwner = (state: RootState, roomName: string | null): boolean =>
    roomName !== null && state.room.ownedRoomNames.includes(roomName);

export default roomSlice.reducer;