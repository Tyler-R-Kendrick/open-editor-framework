import React from 'react';
import { render, screen } from '@testing-library/react';
import { EditorApp } from '../src/components/editor-app/component';
import { MemoryRouter } from 'react-router-dom';
import { encodeComponents } from '../src/utils/share';
import { setComponents, store } from '../src/store';
import { BaseComponent } from '../src/types/component-base';

beforeEach(() => {
  global.fetch = jest.fn(() =>
    Promise.resolve({
      ok: true,
      json: async () => ({ templates: [], categories: [] })
    })
  ) as jest.Mock;
});

afterEach(() => {
  store.dispatch(setComponents([]));
  jest.resetAllMocks();
});

test('renders the main editor application', async () => {
  render(
    <MemoryRouter>
      <EditorApp />
    </MemoryRouter>
  );
  const app = await screen.findByRole('application', {
    name: /react component editor/i
  });
  expect(app).toBeInTheDocument();
});

test('rejects structurally invalid shared content without replacing the canvas', async () => {
  const existing = new BaseComponent({
    id: 'existing',
    type: 'text',
    name: 'Existing',
    bounds: { x: 0, y: 0, width: 100, height: 40 }
  });
  store.dispatch(setComponents([existing]));
  const invalid = encodeComponents([{ id: 'bad', type: 'text', name: 'Bad' }]);
  render(
    <MemoryRouter initialEntries={[`/?state=${invalid}`]}>
      <EditorApp />
    </MemoryRouter>
  );
  await screen.findByRole('application', { name: /react component editor/i });
  expect(store.getState().canvas.present.components).toEqual([existing]);
});
