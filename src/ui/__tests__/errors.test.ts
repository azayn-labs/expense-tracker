import { friendlyError } from '../errors';

test('a refused start means the person needs an invite', () => {
  expect(friendlyError('[firestore/permission-denied] The caller does not have permission to execute the specified operation.'))
    .toBe('Only invited people can use Azayn. Ask a family member for an invite.');
});

test('no connection is said plainly', () => {
  expect(friendlyError('[auth/network-request-failed] A network error (such as timeout) has occurred.'))
    .toBe('No connection. Check the internet and try again.');
});

test('anything else is passed on', () => expect(friendlyError('Something odd')).toBe('Something odd'));

import { errorToShow } from '../errors';

test('after removal, the family refusing access is explained by the Family panel, not a sync banner', () => {
  const refused = '[firestore/permission-denied] The caller does not have permission to execute the specified operation.';
  expect(errorToShow(refused, 'removed')).toBeNull();
  expect(errorToShow(refused, 'ready')).toBe(refused);
  expect(errorToShow('[firestore/unavailable] offline', 'removed')).toBe('[firestore/unavailable] offline');
  expect(errorToShow(null, 'removed')).toBeNull();
});
