import { router, useLocalSearchParams } from 'expo-router';
import { balance } from '../../src/domain/pockets';
import { todayLocal } from '../../src/domain/dates';
import { Screen } from '../../src/ui/Screen';
import { useSession } from '../../src/ui/SessionProvider';
import { useSpace } from '../../src/ui/SpaceProvider';
import { Text } from '../../src/ui/Text';
import { TransferForm, type MoneyMode } from '../../src/ui/TransferForm';

export default function MoveMoney() {
  const { pocketId, mode } = useLocalSearchParams<{ pocketId: string; mode?: MoneyMode }>();
  const { pockets, entries, expenses, otherSpacePockets, addIncome, transfer, correctBalance } = useSession();
  const { space } = useSpace();
  const pocket = pockets.find((p) => p.id === pocketId);
  if (!pocket) return <Screen title="Pocket" back><Text>This pocket is not in the space on screen.</Text></Screen>;
  const other = space === 'family' ? 'personal' : 'family';
  const done = <T extends unknown[]>(f: (...a: T) => void) => (...a: T) => { f(...a); router.back(); };

  return (
    <Screen title={pocket.name} back>
      <TransferForm
        pocket={pocket}
        balanceCents={balance(pocket.id, entries, expenses)}
        space={space}
        today={todayLocal(new Date())}
        initialMode={mode}
        targets={[
          ...pockets.filter((p) => !p.archived).map((p) => ({ space, pocket: p })),
          ...otherSpacePockets.map((p) => ({ space: other as typeof space, pocket: p })),
        ]}
        onIncome={done((cents, date, note) => addIncome(pocket.id, cents, date, note))}
        onTransfer={done((to, cents, date, note) => transfer(pocket.id, to, cents, date, note))}
        onCorrect={done((real) => correctBalance(pocket.id, real))}
      />
    </Screen>
  );
}
