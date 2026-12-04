const mockCalls: string[] = [];
let mockFailClear = false;

jest.mock('@react-native-firebase/auth', () => ({
  getAuth: () => ({}),
  signOut: async () => { mockCalls.push('firebaseSignOut'); },
  GoogleAuthProvider: { credential: jest.fn() },
  onAuthStateChanged: jest.fn(),
  signInWithCredential: jest.fn(),
}));
jest.mock('@react-native-firebase/firestore', () => ({
  getFirestore: () => ({}),
  terminate: async () => { mockCalls.push('terminate'); },
  clearIndexedDbPersistence: async () => {
    mockCalls.push('clear');
    if (mockFailClear) throw new Error('clear failed');
  },
  waitForPendingWrites: jest.fn(),
}));
jest.mock('@react-native-google-signin/google-signin', () => ({
  GoogleSignin: { configure: jest.fn(), signOut: async () => { mockCalls.push('googleSignOut'); } },
}));
jest.mock('expo-constants', () => ({ expoConfig: { extra: {} } }));

import { wipe } from '../auth';

beforeEach(() => { mockCalls.length = 0; mockFailClear = false; });

test('the local copy is removed before the account signs out', async () => {
  await wipe();
  expect(mockCalls).toEqual(['terminate', 'clear', 'googleSignOut', 'firebaseSignOut']);
});

test('if removing the local copy fails, the person stays signed in and can retry', async () => {
  mockFailClear = true;
  await expect(wipe()).rejects.toThrow('clear failed');
  expect(mockCalls).not.toContain('firebaseSignOut');
  expect(mockCalls).not.toContain('googleSignOut');
});
