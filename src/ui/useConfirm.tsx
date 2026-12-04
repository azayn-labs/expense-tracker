import { useRef, useState } from 'react';
import { ActionSheet } from './ActionSheet';
import type { IconName } from './categoryIcons';

export interface ConfirmRequest {
  title: string;
  message?: string;
  /** The label of the confirming action, e.g. "Remove". */
  action: string;
  icon?: IconName;
  destructive?: boolean;
  /** Defaults to "Cancel". */
  cancel?: string;
}

/**
 * An in-app confirmation (Azayn Health's ActionSheet) in place of Android's dialog: `confirm` shows the sheet and
 * resolves true when the action is chosen, false on Cancel or a tap outside. Render `sheet` once in the screen.
 */
export function useConfirm(): { confirm: (r: ConfirmRequest) => Promise<boolean>; sheet: React.ReactElement } {
  const [request, setRequest] = useState<ConfirmRequest | null>(null);
  const answer = useRef<(yes: boolean) => void>(() => {});
  // The sheet closes before running the action; remember the answer so close does not overwrite it.
  const chosen = useRef(false);
  const confirm = (r: ConfirmRequest) =>
    new Promise<boolean>((resolve) => {
      chosen.current = false;
      answer.current = resolve;
      setRequest(r);
    });
  const sheet = (
    <ActionSheet
      visible={request !== null}
      title={request?.title}
      message={request?.message}
      cancelLabel={request?.cancel}
      actions={request ? [{ label: request.action, icon: request.icon, destructive: request.destructive, onPress: () => {
        chosen.current = true;
        answer.current(true);
      } }] : []}
      onClose={() => {
        setRequest(null);
        // ActionSheet calls onClose before the action: defer the "no" so a chosen action wins.
        setTimeout(() => { if (!chosen.current) answer.current(false); }, 0);
      }}
    />
  );
  return { confirm, sheet };
}
