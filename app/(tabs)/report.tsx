import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { addDays, monthKey, previousMonth, todayLocal } from '../../src/domain/dates';
import { formatCents } from '../../src/domain/money';
import { monthlyReport, type Line } from '../../src/domain/report';
import { categoryIcon, type IconName } from '../../src/ui/categoryIcons';
import { Chip } from '../../src/ui/controls';
import { useSession } from '../../src/ui/SessionProvider';
import { column } from '../../src/ui/theme';
import { makeStyles, useTheme } from '../../src/ui/ThemeProvider';

const nextMonth = (month: string) => monthKey(addDays(`${month}-28`, 7));
const monthName = (month: string) =>
  `${['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][Number(month.slice(5)) - 1]} ${month.slice(0, 4)}`;
const change = (now: number, before: number) =>
  now === before ? 'same as last month' : `${formatCents(Math.abs(now - before))} ${now > before ? 'more' : 'less'} than last month`;

export default function Report() {
  const styles = useStyles();
  const { colors } = useTheme();
  const { uid, expenses, categories, members } = useSession();
  const current = monthKey(todayLocal(new Date()));
  const [month, setMonth] = useState(current);
  const report = monthlyReport(expenses, month, uid);

  const lines = (title: string, list: Line[], name: (id: string) => string, icon?: (id: string) => IconName) => {
    const top = Math.max(1, ...list.map((l) => l.totalCents));
    return (
      <View style={styles.card}>
        <Text style={styles.heading}>{title}</Text>
        {list.length === 0 && <Text style={styles.detail}>Nothing in this month or the one before.</Text>}
        {list.map((l) => (
          <View key={l.id} style={styles.line}>
            <View style={styles.between}>
              <View style={styles.label}>
                {icon && <Ionicons name={icon(l.id)} size={16} color={colors.accent} />}
                <Text style={styles.text}>{name(l.id)}</Text>
              </View>
              <Text style={styles.text}>{formatCents(l.totalCents)}</Text>
            </View>
            <View style={[styles.bar, { width: `${Math.max(0, (l.totalCents / top) * 100)}%` }]} />
            <Text style={styles.detail}>{change(l.totalCents, l.previousCents)}</Text>
          </View>
        ))}
      </View>
    );
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <View style={styles.between}>
        <Chip icon="chevron-back" accessibilityLabel="Previous month" selected={false} onPress={() => setMonth(previousMonth(month))} />
        <Text style={styles.heading}>{monthName(month)}</Text>
        <Chip icon="chevron-forward" accessibilityLabel="Next month" selected={false} disabled={month >= current} onPress={() => setMonth(nextMonth(month))} />
      </View>
      <View style={styles.card}>
        <Text style={styles.detail}>Shared spending</Text>
        <Text style={styles.total}>{formatCents(report.sharedCents)}</Text>
        <Text style={styles.detail}>{change(report.sharedCents, report.previousSharedCents)}</Text>
      </View>
      {lines('By category', report.byCategory, (id) => categories.find((c) => c.id === id)?.name ?? id, categoryIcon)}
      {lines('Paid by', report.byPayer, (id) => members.find((m) => m.uid === id)?.name ?? 'Former member')}
      <View style={styles.card}>
        <Text style={styles.detail}>My private spending · only you see this</Text>
        <Text style={styles.heading}>{formatCents(report.privateCents)}</Text>
        <Text style={styles.detail}>{change(report.privateCents, report.previousPrivateCents)}</Text>
      </View>
    </ScrollView>
  );
}

const useStyles = makeStyles((colors) => StyleSheet.create({
  screen: { backgroundColor: colors.background },
  content: { ...column, padding: 12, gap: 12 },
  card: { backgroundColor: colors.card, borderRadius: 14, padding: 16, gap: 8 },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  heading: { color: colors.text, fontSize: 18, fontWeight: '700' },
  total: { color: colors.text, fontSize: 38, fontWeight: '800' },
  text: { color: colors.text, fontSize: 15 },
  detail: { color: colors.muted, fontSize: 13 },
  line: { gap: 4 },
  label: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  bar: { height: 6, borderRadius: 3, backgroundColor: colors.accent },
}));
