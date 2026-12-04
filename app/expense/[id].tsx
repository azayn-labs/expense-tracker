import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { todayLocal } from '../../src/domain/dates';
import { ExpenseForm } from '../../src/ui/ExpenseForm';
import { Screen } from '../../src/ui/Screen';
import { useSession } from '../../src/ui/SessionProvider';
import { lastDeleted } from '../../src/ui/undo';

export default function ExpenseScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { uid, expenses, categories, members, add, edit, remove } = useSession();
  // Held for the life of the screen, so a move or sync underneath does not swap the form out.
  const [initial] = useState(() => expenses.find((e) => e.id === id));

  return (
    <Screen title={initial ? 'Expense' : 'New expense'} back>
    <ExpenseForm
      initial={initial}
      uid={uid}
      today={todayLocal(new Date())}
      lastCategoryId={expenses.find((e) => e.createdBy === uid)?.categoryId}
      categories={categories}
      members={members}
      onSave={(input) => {
        if (initial) edit(initial, input);
        else add(input);
        router.back();
      }}
      onDelete={initial && (() => { remove(initial); lastDeleted.id = initial.id; router.back(); })}
    />
    </Screen>
  );
}
