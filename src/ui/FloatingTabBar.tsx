// Azayn departs from Azayn Health here: Health keeps its tab bar as a flex sibling below the screen so its update
// banner and program strip can never slide under it. Azayn has neither, and the user wanted content to flow under
// the floating bar, so the bar is laid over the screen and screens leave `useTabBarSpace()` of room at the bottom.
import { createContext, useContext, useState } from 'react';
import { StyleSheet, View } from 'react-native';

const SpaceContext = createContext<{ space: number; setSpace: (h: number) => void }>({ space: 0, setSpace: () => {} });

export function TabBarSpaceProvider({ children }: { children: React.ReactNode }) {
  const [space, setSpace] = useState(0);
  return <SpaceContext.Provider value={{ space, setSpace }}>{children}</SpaceContext.Provider>;
}

/** The height the floating tab bar covers at the bottom of the screen (0 outside the tabs). */
export function useTabBarSpace(): number {
  return useContext(SpaceContext).space;
}

export function FloatingTabBar({ children }: { children: React.ReactNode }) {
  const { setSpace } = useContext(SpaceContext);
  return (
    <View testID="floating-tab-bar" pointerEvents="box-none" style={styles.wrap}
      onLayout={(e) => setSpace(Math.ceil(e.nativeEvent.layout.height))}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({ wrap: { position: 'absolute', left: 0, right: 0, bottom: 0 } });
