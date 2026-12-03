import { describe, expect, it } from 'vitest';
import { normalizeRoomDetail, normalizeRoomMessage } from './roomParser';

describe('normalizeRoomMessage', () => {
    it('đọc tin nhắn đầy đủ và ép type = 1', () => {
        const message = normalizeRoomMessage(
            { id: 5, name: 'sv1', type: 1, to: 'ABC', mes: 'hello', createAt: '2026-01-01 10:00:00' },
            'FALLBACK'
        );
        expect(message).toEqual({
            id: 5,
            name: 'sv1',
            to: 'ABC',
            mes: 'hello',
            createAt: '2026-01-01 10:00:00',
            type: 1,
        });
    });

    it('chấp nhận trường `mess` và dùng phòng dự phòng khi thiếu `to`', () => {
        const message = normalizeRoomMessage({ name: 'sv1', mess: 'hello' }, 'FALLBACK');
        expect(message?.mes).toBe('hello');
        expect(message?.to).toBe('FALLBACK');
    });

    it('coi id = 0 (tin realtime) là không có id', () => {
        const message = normalizeRoomMessage({ id: 0, name: 'sv1', to: 'ABC', mes: 'hi' }, 'ABC');
        expect(message?.id).toBeUndefined();
    });

    it('trả về null khi thiếu người gửi hoặc nội dung', () => {
        expect(normalizeRoomMessage({ to: 'ABC', mes: 'hi' }, 'ABC')).toBeNull();
        expect(normalizeRoomMessage({ name: 'sv1', to: 'ABC' }, 'ABC')).toBeNull();
        expect(normalizeRoomMessage('chuỗi', 'ABC')).toBeNull();
        expect(normalizeRoomMessage(null, 'ABC')).toBeNull();
    });
});

describe('normalizeRoomDetail', () => {
    it('đọc dạng theo tài liệu API: { name, user[], chatMess[] }', () => {
        const room = normalizeRoomDetail({
            name: 'ABC',
            user: [
                { id: 1, name: 'sv1' },
                { id: 2, name: 'sv2' },
            ],
            chatMess: [{ id: 9, name: 'sv1', type: 1, to: 'ABC', mes: 'hi', createAt: '2026-01-01 10:00:00' }],
        });
        expect(room?.name).toBe('ABC');
        expect(room?.user.map((u) => u.name)).toEqual(['sv1', 'sv2']);
        expect(room?.chatMess).toHaveLength(1);
        expect(room?.own).toBeUndefined();
    });

    it('đọc dạng thay thế: { userList[], chatData[], own }', () => {
        const room = normalizeRoomDetail({
            name: 'ABC',
            own: 'sv1',
            userList: [{ id: 1, name: 'sv1' }],
            chatData: [{ id: 3, name: 'sv1', mes: 'hi' }],
        });
        expect(room?.own).toBe('sv1');
        expect(room?.user).toHaveLength(1);
        expect(room?.chatMess[0].to).toBe('ABC');
    });

    it('dùng tên dự phòng khi response không có name', () => {
        const room = normalizeRoomDetail({ user: [], chatMess: [] }, 'DEFAULT');
        expect(room?.name).toBe('DEFAULT');
    });

    it('trả về null khi dữ liệu không dùng được', () => {
        expect(normalizeRoomDetail(null)).toBeNull();
        expect(normalizeRoomDetail([])).toBeNull();
        expect(normalizeRoomDetail('abc')).toBeNull();
        expect(normalizeRoomDetail({ user: [], chatMess: [] })).toBeNull();
    });

    it('bỏ qua thành viên và tin nhắn sai định dạng, không làm hỏng cả phòng', () => {
        const room = normalizeRoomDetail({
            name: 'ABC',
            user: [{ id: 1, name: 'sv1' }, { id: 2 }, 'bob'],
            chatMess: [{ name: 'sv1', mes: 'ok' }, { name: 'sv1' }, 42],
        });
        expect(room?.user.map((u) => u.name)).toEqual(['sv1']);
        expect(room?.chatMess.map((m) => m.mes)).toEqual(['ok']);
    });

    it('thiếu mảng thì trả về mảng rỗng', () => {
        const room = normalizeRoomDetail({ name: 'ABC' });
        expect(room?.user).toEqual([]);
        expect(room?.chatMess).toEqual([]);
    });
});