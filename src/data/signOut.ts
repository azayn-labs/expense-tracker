interface Deps {
  hasPendingWrites: () => Promise<boolean>;
  confirm: () => Promise<boolean>;
  wipe: () => Promise<void>;
}

/** Wiping the offline cache loses unsynced changes, so ask first. */
export async function signOut({ hasPendingWrites, confirm, wipe }: Deps): Promise<boolean> {
  if ((await hasPendingWrites()) && !(await confirm())) return false;
  await wipe();
  return true;
}
