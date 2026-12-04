import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { ActionCreators } from 'redux-undo';
import { ControlPanel } from '../src/components/control-panel/component';
import { BaseComponent } from '../src/types/component-base';
import {
  clearSelection,
  setComponents,
  setSelectedComponents,
  store
} from '../src/store';

const component = new BaseComponent({
  id: 'selected',
  type: 'text',
  name: 'Selected',
  bounds: { x: 0, y: 0, width: 40, height: 20 },
  properties: { text: 'hello' }
});

beforeEach(() => {
  store.dispatch(setComponents([component]));
  store.dispatch(clearSelection());
  store.dispatch(ActionCreators.clearHistory());
});

it('selects in Redux without creating an undo entry, and deletes the selected component', async () => {
  render(
    <Provider store={store}>
      <ControlPanel theme="light" />
    </Provider>
  );
  store.dispatch(setSelectedComponents(['selected']));
  expect(await screen.findByDisplayValue('hello')).toBeInTheDocument();
  expect(store.getState().canvas.past).toHaveLength(0);
  fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
  expect(store.getState().canvas.present.components).toHaveLength(0);
  expect(store.getState().canvas.present.selectedComponents).toEqual([]);
  store.dispatch(ActionCreators.undo());
  expect(
    store.getState().canvas.present.components.map((item) => item.id)
  ).toEqual(['selected']);
});

it('clears stale selections when replacing the canvas contents', () => {
  store.dispatch(setSelectedComponents(['selected']));
  store.dispatch(setComponents([]));
  expect(store.getState().canvas.present.selectedComponents).toEqual([]);
});

it('deduplicates selection and ignores IDs absent from the canvas', () => {
  store.dispatch(setSelectedComponents(['selected', 'selected', 'missing']));
  expect(store.getState().canvas.present.selectedComponents).toEqual([
    'selected'
  ]);
});
