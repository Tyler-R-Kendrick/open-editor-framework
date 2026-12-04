import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { I18nProvider } from '@react-aria/i18n';
import { ControlPanel } from '../src/components/control-panel/component';
import { BaseComponent } from '../src/types/component-base';
import { setComponents, store } from '../src/store';
import * as featureFlagHook from '../src/hooks/useFeatureFlag';
import { createAnalyticsClient, setAnalyticsClient } from '../src/analytics';

afterEach(() => {
  jest.restoreAllMocks();
  setAnalyticsClient(
    createAnalyticsClient({ enabled: false, capture: () => {} })
  );
  store.dispatch(setComponents([]));
});

it('tracks a property edit once at commit, while keeping live updates', async () => {
  const capture = jest.fn();
  setAnalyticsClient(createAnalyticsClient({ enabled: true, capture }));
  store.dispatch(
    setComponents([
      new BaseComponent({
        id: 'c',
        type: 'text',
        name: 'Example',
        bounds: { x: 0, y: 0, width: 50, height: 20 },
        properties: { text: 'start' }
      })
    ])
  );
  const { container } = render(
    <Provider store={store}>
      <ControlPanel theme="light" />
    </Provider>
  );
  act(() =>
    window.dispatchEvent(
      new window.CustomEvent('selection-change', {
        detail: { selectedComponents: ['c'] }
      })
    )
  );
  const input =
    container.querySelector<HTMLInputElement>('input[type="text"]')!;
  fireEvent.change(input, { target: { value: 'one' } });
  fireEvent.change(input, { target: { value: 'two' } });
  expect(store.getState().canvas.present.components[0].properties.text).toBe(
    'two'
  );
  expect(capture).not.toHaveBeenCalled();
  fireEvent.blur(input);
  expect(capture).toHaveBeenCalledTimes(1);
  expect(capture).toHaveBeenCalledWith(
    'component_property_changed',
    expect.objectContaining({ property_key: 'text' })
  );
});

it('shows localized validation errors for invalid colors', async () => {
  jest.spyOn(featureFlagHook, 'useFeatureFlag').mockReturnValue('test');
  store.dispatch(
    setComponents([
      new BaseComponent({
        id: 'c',
        type: 'text',
        name: 'Example',
        bounds: { x: 0, y: 0, width: 50, height: 20 },
        properties: { color: '#ffffff' }
      })
    ])
  );
  const { container } = render(
    <Provider store={store}>
      <I18nProvider locale="es-ES">
        <ControlPanel theme="light" />
      </I18nProvider>
    </Provider>
  );
  act(() =>
    window.dispatchEvent(
      new window.CustomEvent('selection-change', {
        detail: { selectedComponents: ['c'] }
      })
    )
  );
  const input = container.querySelector<HTMLInputElement>('input[type="text"]');
  expect(input).not.toBeNull();
  fireEvent.change(input!, { target: { value: 'red' } });
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Introduzca un color hexadecimal válido'
  );
});
