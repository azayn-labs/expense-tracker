import { sessionStatus, shouldEnablePersonal, type Snap } from '../session';

const server = (data?: object): Snap => ({ data, fromCache: false, pending: false });
const cached = (data?: object): Snap => ({ data, fromCache: true, pending: false });
const active = server({ active: true });

test('walks from loading to signed out', () => {
  expect(sessionStatus(undefined, undefined, undefined).status).toBe('loading');
  expect(sessionStatus(null, undefined, undefined).status).toBe('signedOut');
  expect(sessionStatus('u', undefined, undefined).status).toBe('loading');
});

test('a member with a personal space has both', () => {
  expect(sessionStatus('u', server({ familyId: 'f1', personalSpace: true }), active))
    .toEqual({ status: 'ready', family: { state: 'ready', familyId: 'f1' }, personal: true });
});

test('a personal space alone is enough', () => {
  expect(sessionStatus('u', server({ personalSpace: true }), undefined))
    .toEqual({ status: 'ready', family: { state: 'none' }, personal: true });
});

test('a removed member keeps a working personal space', () => {
  expect(sessionStatus('u', server({ familyId: 'f1', personalSpace: true }), server({ active: false })))
    .toEqual({ status: 'ready', family: { state: 'removed' }, personal: true });
});

test('a member without a personal space yet is ready in the family (old builds, before it is turned on)', () => {
  expect(sessionStatus('u', server({ familyId: 'f1' }), active))
    .toEqual({ status: 'ready', family: { state: 'ready', familyId: 'f1' }, personal: false });
});

test('someone the server knows nothing about is welcomed', () => {
  expect(sessionStatus('u', server(undefined), undefined)).toEqual({ status: 'welcome' });
});

test('removed with no personal space: welcomed, and told', () => {
  expect(sessionStatus('u', server({ familyId: 'f1' }), server({ active: false }))).toEqual({ status: 'welcome', removed: true });
});

test('an empty offline cache is not proof of having nothing', () => {
  expect(sessionStatus('u', cached(undefined), undefined).status).toBe('connecting');
});

test('joining waits for the server, but the personal space stays usable meanwhile', () => {
  const pending: Snap = { data: { active: true }, fromCache: true, pending: true };
  expect(sessionStatus('u', server({ familyId: 'f1' }), pending).status).toBe('connecting');
  expect(sessionStatus('u', server({ familyId: 'f1', personalSpace: true }), pending))
    .toEqual({ status: 'ready', family: { state: 'connecting' }, personal: true });
});

test('existing members get their personal space turned on, also offline', () => {
  expect(shouldEnablePersonal(server({ familyId: 'f1' }))).toBe(true);
  expect(shouldEnablePersonal(cached({ familyId: 'f1' }))).toBe(true);
  expect(shouldEnablePersonal(server({ familyId: 'f1', personalSpace: true }))).toBe(false);
  expect(shouldEnablePersonal(cached(undefined))).toBe(false);
  expect(shouldEnablePersonal(undefined)).toBe(false);
});
