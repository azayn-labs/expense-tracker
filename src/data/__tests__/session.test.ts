import { sessionStatus, type Snap } from '../session';

const server = (data?: object): Snap => ({ data, fromCache: false, pending: false });
const cached = (data?: object): Snap => ({ data, fromCache: true, pending: false });
const user = server({ familyId: 'f1' });
const member = server({ active: true });

test('walks from loading to signed out', () => {
  expect(sessionStatus(undefined, undefined, undefined).status).toBe('loading');
  expect(sessionStatus(null, undefined, undefined).status).toBe('signedOut');
});

test('an active member is ready, including from the offline cache', () => {
  expect(sessionStatus('u', user, member)).toEqual({ status: 'ready', familyId: 'f1' });
  expect(sessionStatus('u', cached({ familyId: 'f1' }), cached({ active: true })).status).toBe('ready');
});

test('someone the server knows nothing about, or who was removed, has no family', () => {
  expect(sessionStatus('u', server(undefined), undefined).status).toBe('noFamily');
  expect(sessionStatus('u', user, server({ active: false })).status).toBe('noFamily');
});

test('an empty offline cache is not proof of having no family', () => {
  expect(sessionStatus('u', cached(undefined), undefined).status).toBe('connecting');
  expect(sessionStatus('u', user, cached(undefined)).status).toBe('connecting');
});

test('joining waits for the server before the family is opened', () => {
  const pending: Snap = { data: { active: true }, fromCache: true, pending: true };
  expect(sessionStatus('u', user, pending).status).toBe('connecting');
});

test('a removed member is told so, unlike someone who never joined', () => {
  expect(sessionStatus('u', user, server({ active: false }))).toEqual({ status: 'noFamily', removed: true });
  expect(sessionStatus('u', server(undefined), undefined)).toEqual({ status: 'noFamily' });
  // A membership the server no longer returns at all is not proof of removal.
  expect(sessionStatus('u', user, server(undefined))).toEqual({ status: 'noFamily' });
});
