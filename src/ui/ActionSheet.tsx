// Copied from github.com/azayn-labs/healthu (develop @ 26362f7), apps/web/mobile/src/shared/ui/action-sheet.tsx.
// Differences: the imports (Azayn's Text, theme and metrics), a plain 'Cancel' for Health's translated one, and
// button roles on the actions, Cancel and the backdrop so screen readers announce them.
import { Modal, Pressable, StyleSheet, View } from 'react-native'
import { Text } from './Text'
import Ionicons from '@expo/vector-icons/Ionicons'
import { fontSize, radius, spacing } from './look/metrics'
import { useStyles, useTheme, type Palette } from './ThemeProvider'

export interface ActionSheetAction {
  label: string
  onPress: () => void
  // Renders the label in the destructive/error color (for deletes, disconnects).
  destructive?: boolean
  icon?: keyof typeof Ionicons.glyphMap
}

interface ActionSheetProps {
  visible: boolean
  title?: string
  message?: string
  actions: ActionSheetAction[]
  cancelLabel?: string
  onClose: () => void
}

// An in-app bottom-sheet confirmation, replacing the OS `Alert.alert`. Shares the
// slide-up sheet look of LogMetricModal: dimmed backdrop, rounded top, grab handle.
// Actions sit in a grouped card above a separate Cancel button. Choosing an action
// dismisses the sheet first, then runs its handler — so parent `visible` state
// (which action is pending) is cleared before any follow-up navigation/alert.
export function ActionSheet({
  visible,
  title,
  message,
  actions,
  cancelLabel,
  onClose,
}: ActionSheetProps) {
  const { colors } = useTheme()
  const styles = useStyles(createStyles)
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable accessibilityRole="button" accessibilityLabel="Close" style={styles.backdrop} onPress={onClose} />
      <View style={styles.sheet}>
        <View style={styles.handle} />
        {title ? <Text style={styles.title}>{title}</Text> : null}
        {message ? <Text style={styles.message}>{message}</Text> : null}

        <View style={styles.group}>
          {actions.map((action, index) => (
            <Pressable
              key={action.label}
              accessibilityRole="button"
              accessibilityLabel={action.label}
              onPress={() => {
                onClose()
                action.onPress()
              }}
              style={({ pressed }) => [
                styles.action,
                index > 0 && styles.actionBordered,
                pressed && styles.pressed,
              ]}
            >
              {action.icon ? (
                <Ionicons
                  name={action.icon}
                  size={18}
                  color={action.destructive ? colors.error : colors.textPrimary}
                />
              ) : null}
              <Text style={[styles.actionLabel, action.destructive && styles.actionLabelDestructive]}>
                {action.label}
              </Text>
            </Pressable>
          ))}
        </View>

        <Pressable accessibilityRole="button" onPress={onClose} style={({ pressed }) => [styles.cancel, pressed && styles.pressed]}>
          <Text style={styles.cancelLabel}>{cancelLabel ?? 'Cancel'}</Text>
        </Pressable>
      </View>
    </Modal>
  )
}

const createStyles = (colors: Palette) => StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
  },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    borderTopWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    paddingBottom: spacing.xxl,
    gap: spacing.md,
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.surface4,
    marginBottom: spacing.xs,
  },
  title: {
    color: colors.textPrimary,
    fontSize: fontSize.lg,
    fontWeight: '700',
    textAlign: 'center',
  },
  message: {
    color: colors.textSecondary,
    fontSize: fontSize.md,
    lineHeight: 20,
    textAlign: 'center',
  },
  group: {
    backgroundColor: colors.surface2,
    borderRadius: radius.lg,
    overflow: 'hidden',
  },
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.md + 2,
    paddingHorizontal: spacing.lg,
  },
  actionBordered: {
    borderTopWidth: 1,
    borderTopColor: colors.divider,
  },
  actionLabel: {
    color: colors.textPrimary,
    fontSize: fontSize.lg,
    fontWeight: '600',
  },
  actionLabelDestructive: {
    color: colors.error,
  },
  cancel: {
    backgroundColor: colors.surface2,
    borderRadius: radius.lg,
    paddingVertical: spacing.md + 2,
    alignItems: 'center',
  },
  cancelLabel: {
    color: colors.textSecondary,
    fontSize: fontSize.lg,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.6,
  },
})
