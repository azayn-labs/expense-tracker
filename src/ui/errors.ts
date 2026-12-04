/**
 * Turns the SDK's technical messages into words for the family. Who may start a space lives only in
 * firestore.rules, so a refusal is how the app learns the person has no invite.
 */
export function friendlyError(message: string): string {
  if (message.includes('permission-denied')) return 'Only invited people can use Azayn. Ask a family member for an invite.';
  if (message.includes('network-request-failed') || message.includes('unavailable')) return 'No connection. Check the internet and try again.';
  return message;
}

/**
 * The error a screen should show. After removal the family's listeners are refused (permission-denied); the Family
 * space already explains the removal, so that refusal is not shown again as a sync problem on every tab.
 */
export function errorToShow(error: string | null, familyState: 'none' | 'connecting' | 'ready' | 'removed'): string | null {
  if (error && familyState === 'removed' && error.includes('permission-denied')) return null;
  return error;
}
