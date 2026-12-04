import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { addDays, monthKey, previousMonth, todayLocal } from '../../src/domain/dates';
import { formatCents } from '../../src/domain/money';
import { monthlyReport, type Line } from '../../src/domain/report';
import { categoryIcon, type IconName } from '../../src/ui/categoryIcons';
import { Chip, panelStyle } from '../../src/ui/controls';
import { fontSize, radius, spacing } from '../../src/ui/look/metrics';
import { useTabBarSpace } from '../../src/ui/FloatingTabBar';
import { Screen } from '../../src/ui/Screen';
import { useSession } from '../../src/ui/SessionProvider';
import { Text } from '../../src/ui/Text';
import { column } from '../../src/ui/theme';
import { makeStyles, useTheme } from '../../src/ui/ThemeProvider';

const nextMonth = (month: string) => monthKey(addDays(`${month}-28`, 7));
const monthName = (month: string) =>
  `${['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][Number(month.slice(5)) - 1]} ${month.slice(0, 4)}`;
const change = (now: number, before: number) =>
  now === before ? 'same as last month' : `${formatCents(Math.abs(now - before))} ${now > before ? 'more' : 'less'} than last month`;

export default function Report() {
  const styles = useStyles();
  const space = useTabBarSpace();
  const { colors, progress } = useTheme();
  const { uid, expenses, categories, members } = useSession();
  const current = monthKey(todayLocal(new Date()));
  const [month, setMonth] = useState(current);
  const report = monthlyReport(expenses, month, uid);

  const lines = (title: string, list: Line[], name: (id: string) => string, icon?: (id: string) => IconName) => {
    const top = Math.max(1, ...list.map((l) => l.totalCents));
    return (
      <View style={styles.card}>
        <Text style={styles.label}>{title}</Text>
        {list.length === 0 && <Text style={styles.detail}>Nothing in this month or the one before.</Text>}
        {list.map((l) => (
          <View key={l.id} style={styles.line}>
            <View style={styles.between}>
              <View style={styles.name}>
                {icon && <Ionicons name={icon(l.id)} size={16} color={colors.primary} />}
                <Text style={styles.text}>{name(l.id)}</Text>
              </View>
              <Text style={styles.value}>{formatCents(l.totalCents)}</Text>
            </View>
            <View style={styles.track}>
              <LinearGradient
                colors={progress}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={[styles.bar, { width: `${Math.max(0, (l.totalCents / top) * 100)}%` }]}
              />
            </View>
            <Text style={styles.detail}>{change(l.totalCents, l.previousCents)}</Text>
          </View>
        ))}
      </View>
    );
  };

  return (
    <Screen title="Report">
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: space + spacing.xxl }]}>
        <View style={styles.between}>
          <Chip icon="chevron-back" accessibilityLabel="Previous month" selected={false} onPress={() => setMonth(previousMonth(month))} />
          <Text style={styles.month}>{monthName(month)}</Text>
          <Chip icon="chevron-forward" accessibilityLabel="Next month" selected={false} disabled={month >= current} onPress={() => setMonth(nextMonth(month))} />
        </View>
        <View style={styles.card}>
          <Text style={styles.label}>Shared spending</Text>
          <Text style={styles.total}>{formatCents(report.sharedCents)}</Text>
          <Text style={styles.detail}>{change(report.sharedCents, report.previousSharedCents)}</Text>
        </View>
        {lines('By category', report.byCategory, (id) => categories.find((c) => c.id === id)?.name ?? id, categoryIcon)}
        {lines('Paid by', report.byPayer, (id) => members.find((m) => m.uid === id)?.name ?? 'Former member')}
        <View style={styles.card}>
          <View style={styles.name}>
            <Ionicons name="lock-closed-outline" size={13} color={colors.textTertiary} />
            <Text style={styles.label}>My private spending · only you see this</Text>
          </View>
          <Text style={styles.subtotal}>{formatCents(report.privateCents)}</Text>
          <Text style={styles.detail}>{change(report.privateCents, report.previousPrivateCents)}</Text>
        </View>
      </ScrollView>
    </Screen>
  );
}

const useStyles = makeStyles((c) => StyleSheet.create({
  content: { ...column, padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xxl },
  card: { ...panelStyle(c), padding: spacing.lg, gap: spacing.sm },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  name: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  label: { color: c.textTertiary, fontSize: fontSize.xs, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 1.2 },
  month: { color: c.textPrimary, fontSize: fontSize.xl, fontWeight: '700' },
  total: { color: c.textPrimary, fontSize: 38, fontWeight: '800', letterSpacing: -0.5 },
  subtotal: { color: c.textPrimary, fontSize: fontSize.xxl, fontWeight: '700' },
  text: { color: c.textPrimary, fontSize: fontSize.md, fontWeight: '500' },
  value: { color: c.textPrimary, fontSize: fontSize.md, fontWeight: '600' },
  detail: { color: c.textTertiary, fontSize: fontSize.sm },
  line: { gap: 6, marginTop: spacing.xs },
  track: { height: 6, borderRadius: radius.pill, backgroundColor: c.surface3, overflow: 'hidden' },
  bar: { height: 6, borderRadius: radius.pill },
}));
