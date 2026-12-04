import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ButtonToggle } from '../src/components/button-toggle';

test('exposes its pressed state and activates once for mouse and keyboard input', async () => {
  const user = userEvent.setup();
  const onToggle = jest.fn();
  const { rerender } = render(
    <ButtonToggle
      theme="light"
      isActive={false}
      onToggle={onToggle}
      aria-label="Grid"
    >
      Grid
    </ButtonToggle>
  );
  const button = screen.getByRole('button', { name: 'Grid', pressed: false });

  await user.click(button);
  expect(onToggle).toHaveBeenCalledTimes(1);
  await user.keyboard('{Enter}');
  await user.keyboard(' ');
  expect(onToggle).toHaveBeenCalledTimes(3);

  rerender(
    <ButtonToggle theme="light" isActive onToggle={onToggle} aria-label="Grid">
      Grid
    </ButtonToggle>
  );
  expect(screen.getByRole('button', { name: 'Grid', pressed: true })).toBe(
    button
  );
});

test('disabled toggles cannot be activated', async () => {
  const user = userEvent.setup();
  const onToggle = jest.fn();
  render(
    <ButtonToggle
      theme="dark"
      isActive={false}
      onToggle={onToggle}
      aria-label="Grid"
      disabled
    >
      Grid
    </ButtonToggle>
  );
  const button = screen.getByRole('button', { name: 'Grid' });
  expect(button).toBeDisabled();
  await user.click(button);
  await user.tab();
  await user.keyboard('{Enter} ');
  expect(onToggle).not.toHaveBeenCalled();
});
