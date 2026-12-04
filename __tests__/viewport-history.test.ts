import { configureStore } from '@reduxjs/toolkit';
import { ActionCreators } from 'redux-undo';
import { BaseComponent } from '../src/types/component-base';
import { addComponent, canvasReducer } from '../src/store/canvasSlice';
import { panBy, setZoom, viewportReducer } from '../src/store/viewportSlice';

test('undoing a document edit preserves the current viewport', () => {
  const store = configureStore({
    reducer: { canvas: canvasReducer, viewport: viewportReducer },
    middleware: (getDefaultMiddleware) =>
      getDefaultMiddleware({ serializableCheck: false })
  });
  store.dispatch(
    addComponent(
      new BaseComponent({
        id: 'one',
        type: 'text',
        name: 'One',
        bounds: { x: 0, y: 0, width: 40, height: 20 }
      })
    )
  );
  store.dispatch(setZoom(1.5));
  store.dispatch(panBy({ x: 30, y: 20 }));
  store.dispatch(ActionCreators.undo());
  expect(store.getState().canvas.present.components).toEqual([]);
  expect(store.getState().viewport).toEqual({
    zoom: 1.5,
    pan: { x: 30, y: 20 }
  });
  store.dispatch(ActionCreators.redo());
  expect(store.getState().canvas.present.components).toHaveLength(1);
  expect(store.getState().viewport.pan).toEqual({ x: 30, y: 20 });
});
