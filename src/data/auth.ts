import { getAuth, GoogleAuthProvider, onAuthStateChanged, signInWithCredential, signOut as firebaseSignOut } from '@react-native-firebase/auth';
import { clearIndexedDbPersistence, getFirestore, terminate, waitForPendingWrites } from '@react-native-firebase/firestore';
import { GoogleSignin } from '@react-native-google-signin/google-signin';
import Constants from 'expo-constants';
import type { User } from '../domain/documents';

GoogleSignin.configure({ webClientId: Constants.expoConfig?.extra?.webClientId });

export function watchUser(next: (user: User | null) => void) {
  return onAuthStateChanged(getAuth(), (u: any) =>
    next(u ? { uid: u.uid, name: u.displayName ?? u.email ?? 'Member', email: u.email ?? '' } : null),
  );
}

export async function signInWithGoogle(): Promise<void> {
  await GoogleSignin.hasPlayServices();
  const result = await GoogleSignin.signIn();
  if (result.type !== 'success') return;
  if (!result.data.idToken) throw new Error('Google did not return a sign-in token.');
  await signInWithCredential(getAuth(), GoogleAuthProvider.credential(result.data.idToken));
}

export function hasPendingWrites(): Promise<boolean> {
  return Promise.race([
    waitForPendingWrites(getFirestore()).then(() => false),
    new Promise<boolean>((resolve) => setTimeout(() => resolve(true), 2000)),
  ]);
}

/** Signs out and removes the offline copy, so the next account on this phone sees nothing. */
export async function wipe(): Promise<void> {
  await GoogleSignin.signOut();
  await firebaseSignOut(getAuth());
  const db = getFirestore();
  await terminate(db);
  await clearIndexedDbPersistence(db);
}
