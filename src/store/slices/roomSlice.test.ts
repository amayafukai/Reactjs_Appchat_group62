import { describe, expect, it } from 'vitest';
import type { RootState } from '../store';
import {
    ROOM_PAGE_SIZE,
    type RoomDetailResponse,
    type RoomMessage,
} from '../../types/room.types';
import reducer, {
    addRoomMessage,
    markRoomOwned,
    removeRoom,
    resetRoomState,
    selectIsRoomOwner,
    setActiveRoom,
    setRoomDetail,
    setRoomError,
    setRoomList,
    setRoomSubmitting,
} from './roomSlice';

const initial = reducer(undefined, { type: '@@INIT' });

const msg = (id: number | undefined, text = 'hi', name = 'alice', to = 'ABC'): RoomMessage => ({
    id,
    name,
    to,
    mes: text,
    createAt: '2026-01-01 00:00:00',
    type: 1,
});

const makeMessages = (from: number, count: number): RoomMessage[] =>
    Array.from({ length: count }, (_, i) => msg(from + i));

const detail = (
    name: string,
    messages: RoomMessage[],
    members = [{ id: 1, name: 'alice' }]
): RoomDetailResponse => ({ name, user: members, chatMess: messages });

describe('roomSlice', () => {
    it('khởi tạo với state rỗng', () => {
        expect(initial.rooms).toEqual([]);
        expect(initial.activeRoomName).toBeNull();
        expect(initial.isSubmitting).toBe(false);
        expect(initial.error).toBeNull();
    });

    describe('setRoomList', () => {
        it('chỉ giữ phần tử type = 1 (phòng), bỏ chat cá nhân', () => {
            const state = reducer(
                initial,
                setRoomList([
                    { name: 'ABC', type: 1, actionTime: '2026-01-01 10:00:00' },
                    { name: 'bob', type: 0, actionTime: '2026-01-01 09:00:00' },
                ])
            );
            expect(state.rooms.map((r) => r.name)).toEqual(['ABC']);
        });

        it('giữ lại phòng chỉ có ở client (vừa tạo, server chưa liệt kê)', () => {
            let state = reducer(initial, setActiveRoom('LOCAL'));
            state = reducer(
                state,
                setRoomList([{ name: 'ABC', type: 1, actionTime: '2026-01-01 10:00:00' }])
            );
            expect(state.rooms.map((r) => r.name)).toEqual(['LOCAL', 'ABC']);
        });

        it('không nhân đôi phòng đã có ở cả client lẫn server', () => {
            let state = reducer(initial, setActiveRoom('ABC'));
            state = reducer(
                state,
                setRoomList([{ name: 'ABC', type: 1, actionTime: '2026-01-01 10:00:00' }])
            );
            expect(state.rooms).toHaveLength(1);
            expect(state.rooms[0].actionTime).toBe('2026-01-01 10:00:00');
        });
    });

    describe('setActiveRoom', () => {
        it('chọn phòng, khởi tạo trang 1, còn tin cũ và thêm phòng vào danh sách', () => {
            const state = reducer(initial, setActiveRoom('ABC'));
            expect(state.activeRoomName).toBe('ABC');
            expect(state.pageByRoom.ABC).toBe(1);
            expect(state.hasMoreByRoom.ABC).toBe(true);
            expect(state.rooms.map((r) => r.name)).toEqual(['ABC']);
        });

        it('đặt null thì đóng phòng nhưng giữ danh sách', () => {
            let state = reducer(initial, setActiveRoom('ABC'));
            state = reducer(state, setActiveRoom(null));
            expect(state.activeRoomName).toBeNull();
            expect(state.rooms).toHaveLength(1);
        });
    });

    describe('setRoomDetail', () => {
        it('trang 1: lưu thành viên và sắp tin nhắn theo id tăng dần', () => {
            const state = reducer(
                initial,
                setRoomDetail({
                    room: detail('ABC', [msg(3), msg(1), msg(2)], [
                        { id: 1, name: 'alice' },
                        { id: 2, name: 'bob' },
                    ]),
                    page: 1,
                })
            );
            expect(state.messagesByRoom.ABC.map((m) => m.id)).toEqual([1, 2, 3]);
            expect(state.membersByRoom.ABC.map((m) => m.name)).toEqual(['alice', 'bob']);
            expect(state.rooms.map((r) => r.name)).toEqual(['ABC']);
        });

        it('tin không có id: đảo mảng (server trả mới -> cũ)', () => {
            const state = reducer(
                initial,
                setRoomDetail({
                    room: detail('ABC', [msg(undefined, 'newest'), msg(undefined, 'oldest')]),
                    page: 1,
                })
            );
            expect(state.messagesByRoom.ABC.map((m) => m.mes)).toEqual(['oldest', 'newest']);
        });

        it('hasMore = false khi trang trả về ít hơn một trang đầy đủ', () => {
            const state = reducer(
                initial,
                setRoomDetail({ room: detail('ABC', makeMessages(1, 10)), page: 1 })
            );
            expect(state.hasMoreByRoom.ABC).toBe(false);
        });

        it('hasMore = true khi trang trả về đủ ROOM_PAGE_SIZE tin', () => {
            const state = reducer(
                initial,
                setRoomDetail({ room: detail('ABC', makeMessages(1, ROOM_PAGE_SIZE)), page: 1 })
            );
            expect(state.hasMoreByRoom.ABC).toBe(true);
        });

        it('trang 2: ghép tin cũ vào đầu và loại bỏ tin trùng id', () => {
            let state = reducer(
                initial,
                setRoomDetail({ room: detail('ABC', makeMessages(51, 50)), page: 1 }) // id 51..100
            );
            state = reducer(
                state,
                setRoomDetail({ room: detail('ABC', makeMessages(2, 50)), page: 2 }) // id 2..51 (trùng id 51)
            );
            const ids = state.messagesByRoom.ABC.map((m) => m.id as number);
            expect(ids).toHaveLength(99);
            expect(ids[0]).toBe(2);
            expect(ids[ids.length - 1]).toBe(100);
            expect(new Set(ids).size).toBe(ids.length);
            expect(state.pageByRoom.ABC).toBe(2);
        });

        it('trang 1 gọi lại sẽ thay toàn bộ tin nhắn của phòng', () => {
            let state = reducer(initial, setRoomDetail({ room: detail('ABC', makeMessages(1, 5)), page: 1 }));
            state = reducer(state, setRoomDetail({ room: detail('ABC', makeMessages(10, 2)), page: 1 }));
            expect(state.messagesByRoom.ABC.map((m) => m.id)).toEqual([10, 11]);
        });
    });

    describe('addRoomMessage', () => {
        it('thêm tin vào đúng phòng (theo `to`) và đưa phòng lên đầu danh sách', () => {
            let state = reducer(
                initial,
                setRoomList([
                    { name: 'A', type: 1, actionTime: '2026-01-01 10:00:00' },
                    { name: 'B', type: 1, actionTime: '2026-01-01 09:00:00' },
                ])
            );
            state = reducer(state, addRoomMessage(msg(undefined, 'xin chào', 'bob', 'B')));
            expect(state.messagesByRoom.B).toHaveLength(1);
            expect(state.messagesByRoom.A).toBeUndefined();
            expect(state.rooms.map((r) => r.name)).toEqual(['B', 'A']);
        });

        it('bỏ qua tin có id đã tồn tại', () => {
            let state = reducer(initial, addRoomMessage(msg(7)));
            state = reducer(state, addRoomMessage(msg(7)));
            expect(state.messagesByRoom.ABC).toHaveLength(1);
        });

        it('tin không có id luôn được thêm (không bị coi là trùng)', () => {
            let state = reducer(initial, addRoomMessage(msg(undefined, 'a')));
            state = reducer(state, addRoomMessage(msg(undefined, 'a')));
            expect(state.messagesByRoom.ABC).toHaveLength(2);
        });
    });

    describe('chủ phòng', () => {
        it('markRoomOwned không ghi nhận trùng và selectIsRoomOwner đọc đúng', () => {
            let state = reducer(initial, markRoomOwned('ABC'));
            state = reducer(state, markRoomOwned('ABC'));
            expect(state.ownedRoomNames).toEqual(['ABC']);

            const root = { room: state } as unknown as RootState;
            expect(selectIsRoomOwner(root, 'ABC')).toBe(true);
            expect(selectIsRoomOwner(root, 'XYZ')).toBe(false);
            expect(selectIsRoomOwner(root, null)).toBe(false);
        });
    });

    describe('removeRoom', () => {
        it('xoá phòng cùng toàn bộ dữ liệu liên quan và đóng phòng đang mở', () => {
            let state = reducer(initial, setRoomDetail({ room: detail('ABC', makeMessages(1, 3)), page: 1 }));
            state = reducer(state, markRoomOwned('ABC'));
            state = reducer(state, setActiveRoom('ABC'));
            state = reducer(state, removeRoom('ABC'));

            expect(state.rooms).toEqual([]);
            expect(state.activeRoomName).toBeNull();
            expect(state.ownedRoomNames).toEqual([]);
            expect(state.messagesByRoom.ABC).toBeUndefined();
            expect(state.membersByRoom.ABC).toBeUndefined();
            expect(state.pageByRoom.ABC).toBeUndefined();
            expect(state.hasMoreByRoom.ABC).toBeUndefined();
        });

        it('xoá phòng khác không làm mất phòng đang mở', () => {
            let state = reducer(initial, setActiveRoom('A'));
            state = reducer(state, setActiveRoom('B'));
            state = reducer(state, removeRoom('A'));
            expect(state.activeRoomName).toBe('B');
            expect(state.rooms.map((r) => r.name)).toEqual(['B']);
        });
    });

    describe('trạng thái chung', () => {
        it('setRoomSubmitting và setRoomError cập nhật đúng', () => {
            let state = reducer(initial, setRoomSubmitting(true));
            state = reducer(state, setRoomError('Room Exist or Error'));
            expect(state.isSubmitting).toBe(true);
            expect(state.error).toBe('Room Exist or Error');
        });

        it('resetRoomState đưa mọi thứ về ban đầu', () => {
            let state = reducer(initial, setActiveRoom('ABC'));
            state = reducer(state, markRoomOwned('ABC'));
            state = reducer(state, setRoomError('lỗi'));
            expect(reducer(state, resetRoomState())).toEqual(initial);
        });
    });
});