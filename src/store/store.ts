import { configureStore } from '@reduxjs/toolkit';
import { useDispatch, useSelector } from 'react-redux';

import authReducer from '../features/auth/authSlice';
import chatReducer from './slices/chatSlice';
import roomReducer from './slices/roomSlice';


export const store = configureStore({
    reducer: {
        auth: authReducer,
        chat: chatReducer,
        room: roomReducer,
    },
});


export type AppStore = typeof store;
export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;


export const useAppDispatch = useDispatch.withTypes<AppDispatch>();
export const useAppSelector = useSelector.withTypes<RootState>();
