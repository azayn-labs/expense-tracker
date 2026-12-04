import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { todayLocal } from '../../src/domain/dates';
import { Button } from '../../src/ui/controls';
import { spacing } from '../../src/ui/look/metrics';
import { RuleForm } from '../../src/ui/RuleForm';
import { Screen } from '../../src/ui/Screen';
import { useSession } from '../../src/ui/SessionProvider';
import { useSpace } from '../../src/ui/SpaceProvider';
import { Text } from '../../src/ui/Text';
import { column } from '../../src/ui/theme';
import { makeStyles } from '../../src/ui/ThemeProvider';
import { useConfirm } from '../../src/ui/useConfirm';

export default function EditRule() {
  const styles = useStyles();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { uid, family, rules, stoppedRules, categories, pockets, otherSpacePockets, createRule, editRule, resumeRule, deleteRule } = useSession();
  const { space } = useSpace();
  const { confirm, sheet } = useConfirm();
  const [initial] = useState(() => rules.find((r) => r.id === id));
  const mine = initial?.createdBy === uid;
  const stopped = initial !== undefined && stoppedRules.some((r) => r.id === initial.id);
  const ownerMayDelete = stopped && family?.ownerUid === uid;
  const common = { space, today: todayLocal(new Date()), categories, pockets, otherPockets: otherSpacePockets };

  const askDelete = async () => {
    if (!initial) return;
    const yes = await confirm({
      title: 'Delete this recurring payment?', message: 'Payments already booked stay.', action: 'Delete', icon: 'trash-outline', destructive: true,
    });
    if (yes) { deleteRule(initial.id); router.back(); }
  };

  return (
    <Screen title={initial ? 'Recurring payment' : 'New recurring payment'} back>
      {initial && !mine && !ownerMayDelete && <Text style={styles.notice}>Only the person who set this up can change it.</Text>}
      {(!initial || mine) && (initial
        ? <RuleForm {...common} initial={initial} onSave={(changes) => { editRule(initial.id, changes); router.back(); }} />
        : <RuleForm {...common} onSave={(rule) => { createRule(rule); router.back(); }} />)}
      {initial && (mine || ownerMayDelete) && (
        <View style={styles.actions}>
          {mine && (
            <Button label={initial.active ? 'Pause' : 'Resume'} icon={initial.active ? 'pause-outline' : 'play-outline'} kind="secondary"
              onPress={() => { if (initial.active) editRule(initial.id, { active: false }); else resumeRule(initial); router.back(); }} />
          )}
          <Button label="Delete" icon="trash-outline" kind="danger" onPress={() => { void askDelete(); }} />
        </View>
      )}
      {sheet}
    </Screen>
  );
}

const useStyles = makeStyles((c) => StyleSheet.create({
  notice: { ...column, margin: spacing.lg, color: c.textSecondary },
  actions: { ...column, paddingHorizontal: spacing.lg, paddingBottom: spacing.lg, gap: spacing.sm },
}));
