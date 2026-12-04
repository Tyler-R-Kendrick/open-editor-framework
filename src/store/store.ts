import { configureStore } from '@reduxjs/toolkit';
import { canvasReducer } from './canvasSlice';
import { viewportReducer } from './viewportSlice';

export const store = configureStore({
  reducer: {
    canvas: canvasReducer,
    viewport: viewportReducer
  }
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
