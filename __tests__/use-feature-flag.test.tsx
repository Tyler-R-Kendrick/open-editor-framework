import { renderHook } from '@testing-library/react';
import { posthog } from '../src/analytics';
import { useFeatureFlag } from '../src/hooks/useFeatureFlag';

it('removes the feature flag listener when the hook unmounts', () => {
  const unsubscribe = jest.fn();
  const subscribe = jest
    .spyOn(posthog, 'onFeatureFlags')
    .mockReturnValue(unsubscribe);
  const { unmount } = renderHook(() => useFeatureFlag('example'));
  expect(subscribe).toHaveBeenCalledTimes(1);
  unmount();
  expect(unsubscribe).toHaveBeenCalledTimes(1);
  subscribe.mockRestore();
});
