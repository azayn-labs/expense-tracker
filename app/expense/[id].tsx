import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { todayLocal } from '../../src/domain/dates';
import { ExpenseForm } from '../../src/ui/ExpenseForm';
import { Screen } from '../../src/ui/Screen';
import { useSpace } from '../../src/ui/SpaceProvider';
import { useSession } from '../../src/ui/SessionProvider';
import { offerUndo } from '../../src/ui/undo';

export default function ExpenseScreen() {
  const { id, pocketId } = useLocalSearchParams<{ id: string; pocketId?: string }>();
  const { uid, expenses, categories, members, pockets, add, edit, move, remove, familyState, addRepeating, repeatExpense, rules } = useSession();
  const { space } = useSpace();
  // Held for the life of the screen, so a move or sync underneath does not swap the form out.
  const [initial] = useState(() => expenses.find((e) => e.id === id));

  return (
    <Screen title={initial ? 'Expense' : 'New expense'} back>
    <ExpenseForm
      space={space}
      initial={initial}
      uid={uid}
      today={todayLocal(new Date())}
      lastCategoryId={expenses.find((e) => e.createdBy === uid)?.categoryId}
      categories={categories}
      pockets={pockets}
      presetPocketId={pocketId}
      repeating={initial !== undefined && rules.some((r) => r.fromExpense === initial.id)}
      members={members}
      onSave={(input, repeat) => {
        if (initial) {
          edit(initial, input);
          if (repeat) repeatExpense({ ...initial, ...input }, repeat.every, repeat.mode);
        } else if (repeat) addRepeating(input, repeat.every, repeat.mode);
        else add(input);
        router.back();
      }}
      onDelete={initial && (() => { remove(initial); offerUndo(initial.id); router.back(); })}
      onMove={initial && ((to) => { move(initial, to); router.back(); })}
      canMoveToFamily={familyState.state === 'ready'}
    />
    </Screen>
  );
}
