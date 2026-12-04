import { signOut } from '../signOut';

const deps = (pending: boolean, answer: boolean) => ({
  hasPendingWrites: jest.fn(async () => pending),
  confirm: jest.fn(async () => answer),
  wipe: jest.fn(async () => {}),
});

test('unsynced changes and a "no" keeps you signed in', async () => {
  const d = deps(true, false);
  expect(await signOut(d)).toBe(false);
  expect(d.wipe).not.toHaveBeenCalled();
});

test('unsynced changes and a "yes" wipes', async () => {
  const d = deps(true, true);
  expect(await signOut(d)).toBe(true);
  expect(d.wipe).toHaveBeenCalled();
});

test('nothing unsynced wipes without asking', async () => {
  const d = deps(false, false);
  expect(await signOut(d)).toBe(true);
  expect(d.confirm).not.toHaveBeenCalled();
  expect(d.wipe).toHaveBeenCalled();
});
