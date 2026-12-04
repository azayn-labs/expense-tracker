// Copied from github.com/azayn-labs/healthu (develop @ 26362f7), apps/web/mobile/src/shared/ui/bottom-tab-bar.tsx.
// Differences: the imports (Azayn's Text, theme and metrics), and StyleSheet.absoluteFill for absoluteFillObject,
// which React Native 0.88 removed. Re-copy deliberately.
import { useEffect, useRef, useState } from 'react'
import { AccessibilityInfo, Animated, Easing, Pressable, StyleSheet, View, type LayoutChangeEvent } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { LinearGradient } from 'expo-linear-gradient'
import Svg, { Path } from 'react-native-svg'
import Ionicons from '@expo/vector-icons/Ionicons'
import { Text } from './Text'
import { shadow } from './look/tokens'
import { spacing } from './look/metrics'
import { useStyles, useTheme, useTracking, type Palette } from './ThemeProvider'

export interface BottomTabItem<T extends string> {
  key: T
  label: string
  icon: keyof typeof Ionicons.glyphMap
  badge?: number
}

interface BottomTabBarProps<T extends string> {
  items: readonly BottomTabItem<T>[]
  active: T
  onSelect: (key: T) => void
}

// The "floating notch" tab bar: a rounded bar floating above the bottom edge, with the active tab
// lifted out of it into a gradient ball that sits in a curved notch cut into the bar's top edge.
// Changing tab sends the ball on a hop to the new tab: the notch shallows as the ball leaves it,
// slides along underneath, and deepens again as the ball lands; the icon inside the ball changes at
// the top of the hop, and a ring pulses out from the tapped icon. Only the active tab is labelled.
//
// No glow on the ball, on purpose: the house rule is "a quiet lift, never a glow" (see `shadow` in
// tokens.ts), and the owner chose it explicitly when approving the design on 2026-11-02.
//
// The bar is still a FLEX SIBLING of the screen in app-navigator.tsx, not an absolute overlay: it
// only looks like it floats (side and bottom margins, transparent around it, the aurora showing
// through). That keeps the promise AppUpdateBanner and the active-program strip rely on - nothing
// can ever slide under the bar - and means no screen needs bottom padding for it. The ball's
// resting overhang, plus CLEARANCE so it never touches the strip above, is reserved as transparent
// space above the bar; the extra height of the hop itself draws outside that for a moment and is
// never reserved.
//
// EVERYTHING IS DRAWN FROM ONE NUMBER, `t` (0 at the start of a hop, 1 at the end, eased). The
// notch path, the ball's position, every icon and label opacity and the ring are plain functions of
// `t` and of the measured width, computed in render. The Animated.Value is only a clock: a listener
// copies it into state each frame. An earlier version instead handed react-native-svg an Animated
// interpolation of the path's `d`; on a device (a split-screen window, resized after the bar had
// laid out) that kept the outline of the OLD, wider window, so the notch sat 10-35dp to the right
// of the ball, growing toward the right-hand tabs, and the bar's right end was cut off without its
// rounded corner. A path derived in render cannot go stale that way: a width change re-renders it.
// A tap during a hop starts a new hop from wherever the ball is.

// Geometry, in dp. The ball (radius BALL_R) has its centre BALL_RISE above the bar's top edge; the
// notch clears it by NOTCH_GAP and blends into the edge over SHOULDER on each side.
const BAR_HEIGHT = 64
const CORNER = 20
const BALL_R = 25
const BALL_RISE = 2
const NOTCH_GAP = 6
const SHOULDER = 10
const NOTCH_DEPTH = BALL_R + NOTCH_GAP - BALL_RISE
// How far the ball rises at the top of a hop, and how much of the notch's depth it takes with it.
const HOP = 16
const HOP_FLATTEN = 0.65
// Inset of the first and last tab centre from the bar's ends. Keeps the notch off the rounded
// corners at the outer tabs (a half-width of BALL_R + NOTCH_GAP + SHOULDER = 41 needs at least
// CORNER of room); `notchPath` clamps as well, for a phone narrow enough to beat this.
const SIDE_PAD = 28
const OVERHANG = BALL_R + BALL_RISE
// Space between whatever sits above the bar (the active-program strip, the update banner) and the
// top of the resting ball. Without it the ball touched the strip's bottom edge, and the hop passed
// over the strip. The hop still dips into this gap and 6dp beyond it for a moment, which reads as
// the ball lifting off the bar rather than colliding with anything.
const CLEARANCE = spacing.sm + 2
const ICON_SIZE = 22
const HOP_MS = 560
const REDUCED_MS = 160

interface Hop {
  from: number
  to: number
  // Null = the centre of `from`. Set when a tap interrupts a hop, so the new one leaves from where
  // the ball actually is instead of jumping back to a tab centre.
  fromX: number | null
  // The clock: 0 to 1, eased. Never read for drawing; `tick` below carries its value into render.
  progress: Animated.Value
}

export function BottomTabBar<T extends string>({ items, active, onSelect }: BottomTabBarProps<T>) {
  const { colors, scheme, action } = useTheme()
  const styles = useStyles(createStyles)
  const insets = useSafeAreaInsets()
  const tracking = useTracking()
  const [width, setWidth] = useState(0)
  const reduceMotion = useReduceMotion()

  const activeIndex = Math.max(0, items.findIndex((item) => item.key === active))
  const [hop, setHop] = useState<Hop>(() => ({
    from: activeIndex,
    to: activeIndex,
    fromX: null,
    progress: new Animated.Value(1),
  }))
  // The clock's latest value, tagged with the hop it belongs to so a finished hop's 1 is never
  // mistaken for the start of the next one.
  const [tick, setTick] = useState<{ hop: Hop; t: number } | null>(null)

  const centre = (index: number) => SIDE_PAD + ((width - 2 * SIDE_PAD) * (index + 0.5)) / items.length

  // A new hop whenever the active tab changes (a tap, a deep link, a resetTo from a screen). Each hop
  // gets a fresh clock, so the outgoing hop's last value never leaks into it.
  const hopRef = useRef(hop)
  hopRef.current = hop
  const centreRef = useRef(centre)
  centreRef.current = centre
  useEffect(() => {
    const current = hopRef.current
    if (current.to === activeIndex) return
    current.progress.stopAnimation((p) => {
      const startX = current.fromX ?? centreRef.current(current.from)
      const fromX = startX + (centreRef.current(current.to) - startX) * p
      setHop({
        from: current.to,
        to: activeIndex,
        fromX: p >= 1 ? null : fromX,
        progress: new Animated.Value(0),
      })
    })
  }, [activeIndex])

  useEffect(() => {
    if (hop.from === hop.to) return
    const id = hop.progress.addListener(({ value }) => setTick({ hop, t: value }))
    const animation = Animated.timing(hop.progress, {
      toValue: 1,
      duration: reduceMotion ? REDUCED_MS : HOP_MS,
      easing: Easing.inOut(Easing.cubic),
      useNativeDriver: false,
    })
    // The listener can miss the final frame; land exactly on 1 so the notch is fully deep at rest.
    animation.start(({ finished }) => {
      if (finished) setTick({ hop, t: 1 })
    })
    return () => {
      hop.progress.removeListener(id)
      animation.stop()
    }
  }, [hop, reduceMotion])

  // Items can shrink under the ball (a trainer has three tabs, a user four); never index past the end.
  const to = Math.min(hop.to, items.length - 1)
  const from = Math.min(hop.from, items.length - 1)
  const moving = from !== to

  // 0 until the hop's first frame has been reported, 1 for a bar that has never hopped.
  const t = !moving ? 1 : tick && tick.hop === hop ? tick.t : 0
  const startX = hop.fromX ?? centre(from)
  const endX = centre(to)
  const x = moving ? startX + (endX - startX) * t : endX
  const up = moving && !reduceMotion ? Math.sin(Math.PI * t) : 0
  const depth = NOTCH_DEPTH * (1 - HOP_FLATTEN * up)

  const onLayout = (e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)

  const barFill = scheme === 'dark' ? colors.surface2 : colors.surface
  const barStroke = scheme === 'dark' ? colors.borderStrong : colors.borderLight
  // The ring runs on its own ease-out over the first 90% of the hop.
  const ringT = moving && !reduceMotion ? Math.min(1, t / 0.9) : 1
  const ringEased = 1 - (1 - ringT) * (1 - ringT)
  const ringScale = 0.6 + 0.7 * ringEased
  const ringOpacity = moving && !reduceMotion ? ramp(ringEased, [0, 0.45, 1], [0.9, 0.7, 0]) : 0
  // The icon in the ball swaps at the top of the arc; the arriving tab's bar icon fades out early (the
  // ball is coming for it) and the departing one fades back in late.
  const ballOldIcon = moving ? ramp(t, [0, 0.35, 0.65, 1], [1, 1, 0, 0]) : 0
  const ballNewIcon = moving ? ramp(t, [0, 0.35, 0.65, 1], [0, 0, 1, 1]) : 1
  const toItem = items[to]
  const fromItem = items[from]

  return (
    <View style={[styles.wrap, { paddingBottom: Math.max(insets.bottom, spacing.sm) }]} pointerEvents="box-none">
      <View style={styles.bar} onLayout={onLayout}>
        {width > 0 ? (
          <Svg width={width} height={BAR_HEIGHT} style={StyleSheet.absoluteFill} pointerEvents="none">
            <Path d={notchPath(width, x, depth)} fill={barFill} stroke={barStroke} strokeWidth={1} />
          </Svg>
        ) : null}

        {width > 0 && ringOpacity > 0 ? (
          <View
            pointerEvents="none"
            style={[
              styles.ring,
              { borderColor: colors.textTertiary, left: centre(to) - RING / 2 },
              { opacity: ringOpacity, transform: [{ scale: ringScale }] },
            ]}
          />
        ) : null}

        {width > 0
          ? items.map((item, index) => {
              const iconOpacity =
                index === to ? (moving ? ramp(t, [0, 0.6, 1], [1, 0, 0]) : 0)
                : index === from && moving ? ramp(t, [0, 0.35, 1], [0, 0, 1])
                : 1
              const labelOpacity =
                index === to ? (moving ? ramp(t, [0, 0.55, 1], [0, 0, 1]) : 1)
                : index === from && moving ? ramp(t, [0, 0.3, 1], [1, 0, 0])
                : 0
              return (
                <View key={item.key} pointerEvents="none" style={[styles.slot, { left: centre(index) - SLOT / 2 }]}>
                  <View style={[styles.slotIcon, { opacity: iconOpacity }]}>
                    <Ionicons name={outlineOf(item.icon)} size={ICON_SIZE} color={colors.textTertiary} />
                    {item.badge ? <Badge count={item.badge} /> : null}
                  </View>
                  <View style={[styles.labelBox, { opacity: labelOpacity }]}>
                    <Text style={[styles.label, { letterSpacing: tracking.button }]} numberOfLines={1}>
                      {item.label}
                    </Text>
                  </View>
                </View>
              )
            })
          : null}
      </View>

      {width > 0 && toItem ? (
        <View
          pointerEvents="none"
          style={[styles.ball, { left: spacing.lg + x - BALL_R, transform: [{ translateY: -HOP * up }] }]}
        >
          <LinearGradient colors={[action[0], action[1]]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.ballFill}>
            {moving && fromItem ? (
              <View style={[styles.ballIcon, { opacity: ballOldIcon }]}>
                <Ionicons name={fromItem.icon} size={ICON_SIZE} color={colors.onAction} />
              </View>
            ) : null}
            <View style={[styles.ballIcon, { opacity: ballNewIcon }]}>
              <Ionicons name={toItem.icon} size={ICON_SIZE} color={colors.onAction} />
            </View>
          </LinearGradient>
          {toItem.badge ? <Badge count={toItem.badge} onBall /> : null}
        </View>
      ) : null}

      {/* The touch targets: one column per tab, covering the ball's overhang as well as the bar, so
          tapping the ball is tapping its tab (which the navigator treats as "back to this tab's root"). */}
      <View style={styles.hits} pointerEvents="box-none">
        {items.map((item, index) => (
          <Pressable
            key={item.key}
            style={styles.hit}
            onPress={() => onSelect(item.key)}
            accessibilityRole="tab"
            accessibilityLabel={item.label}
            accessibilityState={{ selected: index === activeIndex }}
          />
        ))}
      </View>
    </View>
  )
}

function Badge({ count, onBall }: { count: number; onBall?: boolean }) {
  const styles = useStyles(createStyles)
  return (
    <View style={[styles.badge, onBall ? styles.badgeOnBall : null]}>
      <Text style={styles.badgeText}>{count > 9 ? '9+' : count}</Text>
    </View>
  )
}

// Piecewise-linear lookup: `values[i]` at `points[i]`, held flat outside the range.
function ramp(t: number, points: readonly number[], values: readonly number[]): number {
  if (t <= points[0]) return values[0]
  for (let i = 1; i < points.length; i++) {
    if (t <= points[i]) {
      const k = (t - points[i - 1]) / (points[i] - points[i - 1])
      return values[i - 1] + (values[i] - values[i - 1]) * k
    }
  }
  return values[values.length - 1]
}

// The bar's outline: a rounded rectangle whose top edge dips into a bowl centred on x.
function notchPath(w: number, x: number, depth: number): string {
  const half = BALL_R + NOTCH_GAP + SHOULDER
  const a = Math.max(CORNER, x - half)
  const b = Math.min(w - CORNER, x + half)
  const bowl = (BALL_R + NOTCH_GAP) * 0.95
  const n = (v: number) => v.toFixed(2)
  const h = BAR_HEIGHT
  return [
    `M ${n(CORNER)} 0 L ${n(a)} 0`,
    `C ${n(a + SHOULDER * 0.9)} 0 ${n(x - bowl)} ${n(depth)} ${n(x)} ${n(depth)}`,
    `C ${n(x + bowl)} ${n(depth)} ${n(b - SHOULDER * 0.9)} 0 ${n(b)} 0`,
    `L ${n(w - CORNER)} 0 Q ${n(w)} 0 ${n(w)} ${n(CORNER)} L ${n(w)} ${n(h - CORNER)}`,
    `Q ${n(w)} ${n(h)} ${n(w - CORNER)} ${n(h)} L ${n(CORNER)} ${n(h)} Q 0 ${n(h)} 0 ${n(h - CORNER)}`,
    `L 0 ${n(CORNER)} Q 0 0 ${n(CORNER)} 0 Z`,
  ].join(' ')
}

// The bar shows outline icons and the ball the filled one, as in the approved design. Every icon the
// navigator passes today has an `-outline` twin; fall back to the filled one if a future one doesn't.
function outlineOf(icon: keyof typeof Ionicons.glyphMap): keyof typeof Ionicons.glyphMap {
  const outline = `${icon}-outline` as keyof typeof Ionicons.glyphMap
  return outline in Ionicons.glyphMap ? outline : icon
}

// The OS reduced-motion preference, kept current: the hop becomes a short slide with no arc and no ring.
function useReduceMotion(): boolean {
  const [reduce, setReduce] = useState(false)
  useEffect(() => {
    let alive = true
    void AccessibilityInfo.isReduceMotionEnabled().then((enabled) => {
      if (alive) setReduce(enabled)
    })
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduce)
    return () => {
      alive = false
      sub.remove()
    }
  }, [])
  return reduce
}

const SLOT = 64
const RING = 46

const createStyles = (colors: Palette) => StyleSheet.create({
  wrap: {
    paddingTop: CLEARANCE + OVERHANG,
    paddingHorizontal: spacing.lg,
    backgroundColor: 'transparent',
  },
  bar: {
    height: BAR_HEIGHT,
    borderRadius: CORNER,
    // The SVG draws the bar, so this view has no background (the notch is a real cut-out) and no
    // shadow: an iOS shadow with no background is traced from the layer's alpha, re-rendered
    // offscreen on every frame of a hop, and Android's elevation needs a background to cast from.
    // The hairline stroke does the separating instead.
  },
  slot: {
    position: 'absolute',
    top: 0,
    width: SLOT,
    height: BAR_HEIGHT,
    alignItems: 'center',
  },
  slotIcon: {
    position: 'absolute',
    top: (BAR_HEIGHT - ICON_SIZE) / 2,
  },
  labelBox: {
    position: 'absolute',
    left: -spacing.sm,
    right: -spacing.sm,
    bottom: spacing.sm + 2,
    alignItems: 'center',
  },
  label: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  ring: {
    position: 'absolute',
    top: BAR_HEIGHT / 2 - RING / 2,
    width: RING,
    height: RING,
    borderRadius: RING / 2,
    borderWidth: 2,
  },
  ball: {
    position: 'absolute',
    top: CLEARANCE,
    width: BALL_R * 2,
    height: BALL_R * 2,
    borderRadius: BALL_R,
    backgroundColor: colors.primary,
    ...shadow.card,
  },
  ballFill: {
    flex: 1,
    borderRadius: BALL_R,
    overflow: 'hidden',
  },
  ballIcon: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hits: {
    position: 'absolute',
    top: 0,
    left: spacing.lg + SIDE_PAD,
    right: spacing.lg + SIDE_PAD,
    height: CLEARANCE + OVERHANG + BAR_HEIGHT,
    flexDirection: 'row',
  },
  hit: {
    flex: 1,
  },
  badge: {
    position: 'absolute',
    top: -5,
    right: -9,
    minWidth: 16,
    height: 16,
    paddingHorizontal: 4,
    borderRadius: 8,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeOnBall: {
    top: -2,
    right: -4,
    borderWidth: 2,
    borderColor: colors.background,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
  },
  badgeText: {
    color: colors.onPrimary,
    fontSize: 10,
    fontWeight: '700',
  },
})
