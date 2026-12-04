import {
  act,
  fireEvent,
  render,
  screen,
  waitFor
} from '@testing-library/react';
import DeveloperSettings, {
  TerminalEvents
} from '../src/components/developer-settings/component';

test('does not expose process environment or connect without a provider', () => {
  render(<DeveloperSettings />);
  expect(
    screen.getByText('No settings provider configured.')
  ).toBeInTheDocument();
  expect(
    screen.getByText('No terminal provider configured.')
  ).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Connect' })).toBeDisabled();
  expect(screen.getByRole('button', { name: 'Save settings' })).toBeDisabled();
  expect(screen.getByLabelText('Command')).toBeDisabled();
});

test('saves only explicitly supplied values through the host callback', async () => {
  const onSave = jest.fn().mockResolvedValue(undefined);
  render(<DeveloperSettings initialEnv={{ FOO: 'bar' }} onSave={onSave} />);
  fireEvent.change(screen.getByLabelText('FOO'), { target: { value: 'baz' } });
  fireEvent.click(screen.getByRole('button', { name: 'Save settings' }));
  await waitFor(() => expect(onSave).toHaveBeenCalledWith({ FOO: 'baz' }));
  expect(await screen.findByRole('status')).toHaveTextContent(
    'Settings saved.'
  );
});

test('reports save failure without rendering provider error details', async () => {
  const onSave = jest
    .fn()
    .mockRejectedValue(new Error('private provider details'));
  render(<DeveloperSettings initialEnv={{ FOO: 'bar' }} onSave={onSave} />);
  fireEvent.click(screen.getByRole('button', { name: 'Save settings' }));
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Settings could not be saved.'
  );
  expect(
    screen.queryByText('private provider details')
  ).not.toBeInTheDocument();
});

test('connects only on request, sends commands and closes on unmount', () => {
  let events!: TerminalEvents;
  const session = { send: jest.fn(), close: jest.fn() };
  const connectTerminal = jest.fn((value: TerminalEvents) => {
    events = value;
    return session;
  });
  const { unmount } = render(
    <DeveloperSettings connectTerminal={connectTerminal} />
  );
  expect(connectTerminal).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'Connect' }));
  act(() => events.onOutput('<script>plain text</script>'));
  expect(screen.getByLabelText('terminal-output')).toHaveTextContent(
    '<script>plain text</script>'
  );
  fireEvent.change(screen.getByLabelText('Command'), {
    target: { value: 'status' }
  });
  fireEvent.click(screen.getByRole('button', { name: 'Send' }));
  expect(session.send).toHaveBeenCalledWith('status');
  unmount();
  expect(session.close).toHaveBeenCalledTimes(1);
});

test('disconnect ignores late output from the old terminal', () => {
  let events!: TerminalEvents;
  const session = { send: jest.fn(), close: jest.fn() };
  render(
    <DeveloperSettings
      connectTerminal={(value) => {
        events = value;
        return session;
      }}
    />
  );
  fireEvent.click(screen.getByRole('button', { name: 'Connect' }));
  fireEvent.click(screen.getByRole('button', { name: 'Disconnect' }));
  act(() => events.onOutput('late data'));
  expect(screen.getByLabelText('terminal-output')).toBeEmptyDOMElement();
  expect(screen.getByLabelText('Command')).toBeDisabled();
  expect(session.close).toHaveBeenCalledTimes(1);
});

test('a terminal error remains visible when the session closes', () => {
  let events!: TerminalEvents;
  render(
    <DeveloperSettings
      connectTerminal={(value) => {
        events = value;
        return { send: jest.fn(), close: jest.fn() };
      }}
    />
  );
  fireEvent.click(screen.getByRole('button', { name: 'Connect' }));
  act(() => {
    events.onError();
    events.onClose();
  });
  expect(screen.getByRole('alert')).toHaveTextContent(
    'Terminal connection failed.'
  );
  expect(screen.getByLabelText('Command')).toBeDisabled();
});

test('reports connection errors without allowing commands', () => {
  render(
    <DeveloperSettings
      connectTerminal={() => {
        throw new Error('private details');
      }}
    />
  );
  fireEvent.click(screen.getByRole('button', { name: 'Connect' }));
  expect(screen.getByRole('alert')).toHaveTextContent(
    'Terminal connection failed.'
  );
  expect(screen.getByLabelText('Command')).toBeDisabled();
  expect(screen.queryByText('private details')).not.toBeInTheDocument();
});

test('bounds terminal output and closes a synchronously failed session', () => {
  let events!: TerminalEvents;
  const session = { send: jest.fn(), close: jest.fn() };
  const { unmount } = render(
    <DeveloperSettings
      connectTerminal={(value) => {
        events = value;
        return session;
      }}
    />
  );
  fireEvent.click(screen.getByRole('button', { name: 'Connect' }));
  act(() => events.onOutput('x'.repeat(70_000)));
  expect(screen.getByLabelText('terminal-output').textContent).toHaveLength(
    65_536
  );
  unmount();

  const failed = { send: jest.fn(), close: jest.fn() };
  render(
    <DeveloperSettings
      connectTerminal={(value) => {
        value.onError();
        return failed;
      }}
    />
  );
  fireEvent.click(screen.getByRole('button', { name: 'Connect' }));
  expect(screen.getByRole('alert')).toHaveTextContent(
    'Terminal connection failed.'
  );
  expect(screen.getByLabelText('Command')).toBeDisabled();
  expect(failed.close).toHaveBeenCalledTimes(1);
});
