import { configureStore } from '@reduxjs/toolkit';
import { ActionCreators } from 'redux-undo';
import { BaseComponent } from '../src/types/component-base';
import {
  addComponent,
  canvasReducer,
  setSelectedComponents,
  updateComponent
} from '../src/store/canvasSlice';

test('undo and redo edits while selections stay out of the history', () => {
  const store = configureStore({
    reducer: { canvas: canvasReducer },
    middleware: (getDefaultMiddleware) =>
      getDefaultMiddleware({ serializableCheck: false })
  });
  const component = new BaseComponent({
    id: 'text',
    type: 'text',
    name: 'Text',
    bounds: { x: 0, y: 0, width: 80, height: 40 },
    properties: { text: 'first' }
  });
  store.dispatch(addComponent(component));
  store.dispatch(setSelectedComponents(['text']));
  store.dispatch(
    updateComponent(
      new BaseComponent({ ...component, properties: { text: 'second' } })
    )
  );
  expect(store.getState().canvas.present.components[0].properties.text).toBe(
    'second'
  );
  store.dispatch(ActionCreators.undo());
  expect(store.getState().canvas.present.components[0].properties.text).toBe(
    'first'
  );
  store.dispatch(ActionCreators.redo());
  expect(store.getState().canvas.present.components[0].properties.text).toBe(
    'second'
  );
  store.dispatch(ActionCreators.undo());
  store.dispatch(ActionCreators.undo());
  expect(store.getState().canvas.present.components).toEqual([]);
});
