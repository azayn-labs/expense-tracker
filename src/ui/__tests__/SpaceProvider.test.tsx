import { act, render } from '@testing-library/react-native';

const mockFile = { look: {} as Record<string, unknown>, saved: [] as unknown[] };
jest.mock('../themeStore', () => ({
  loadLook: () => ({ theme: 'system', colorTheme: 'azayn', ...mockFile.look }),
  saveLook: (patch: unknown) => { mockFile.saved.push(patch); },
}));

import { SpaceProvider, useSpace } from '../SpaceProvider';

let latest: ReturnType<typeof useSpace>;
function Probe() { latest = useSpace(); return null; }

beforeEach(() => { mockFile.look = {}; mockFile.saved = []; });

test('the remembered space wins', async () => {
  mockFile.look = { space: 'personal' };
  await render(<SpaceProvider hasFamily><Probe /></SpaceProvider>);
  expect(latest.space).toBe('personal');
});

test('with nothing remembered: family when there is one, otherwise personal', async () => {
  await render(<SpaceProvider hasFamily><Probe /></SpaceProvider>);
  expect(latest.space).toBe('family');
  await render(<SpaceProvider hasFamily={false}><Probe /></SpaceProvider>);
  expect(latest.space).toBe('personal');
});

test('switching is remembered on the phone', async () => {
  await render(<SpaceProvider hasFamily><Probe /></SpaceProvider>);
  await act(async () => latest.setSpace('personal'));
  expect(latest.space).toBe('personal');
  expect(mockFile.saved).toEqual([{ space: 'personal' }]);
});
