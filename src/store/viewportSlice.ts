import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import type { Point } from '../types/editor-types';

export interface ViewportState {
  zoom: number;
  pan: Point;
}

const initialState: ViewportState = { zoom: 1, pan: { x: 0, y: 0 } };

const viewportSlice = createSlice({
  name: 'viewport',
  initialState,
  reducers: {
    setZoom(state, action: PayloadAction<number>) {
      state.zoom = Math.max(0.1, Math.min(5, action.payload));
    },
    adjustZoom(state, action: PayloadAction<number>) {
      state.zoom = Math.max(0.1, Math.min(5, state.zoom + action.payload));
    },
    panBy(state, action: PayloadAction<Point>) {
      state.pan.x += action.payload.x;
      state.pan.y += action.payload.y;
    },
    resetViewport() {
      return initialState;
    }
  }
});

export const { setZoom, adjustZoom, panBy, resetViewport } =
  viewportSlice.actions;
export const viewportReducer = viewportSlice.reducer;
