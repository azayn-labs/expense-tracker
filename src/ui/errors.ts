/**
 * Turns the SDK's technical messages into words for the family. Who may start a space lives only in
 * firestore.rules, so a refusal is how the app learns the person has no invite.
 */
export function friendlyError(message: string): string {
  if (message.includes('permission-denied')) return 'Only invited people can use Azayn. Ask a family member for an invite.';
  if (message.includes('network-request-failed') || message.includes('unavailable')) return 'No connection. Check the internet and try again.';
  return message;
}
