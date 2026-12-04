import { fireEvent, render, screen } from '@testing-library/react-native';
import { StyleSheet, Text, View } from 'react-native';
import { FloatingTabBar, TabBarSpaceProvider, useTabBarSpace } from '../FloatingTabBar';

function Probe() {
  return <Text>space {useTabBarSpace()}</Text>;
}

test('the bar floats over the screen, so content can run underneath it', async () => {
  await render(<TabBarSpaceProvider><FloatingTabBar><View /></FloatingTabBar></TabBarSpaceProvider>);
  expect(StyleSheet.flatten(screen.getByTestId('floating-tab-bar').props.style)).toMatchObject({ position: 'absolute', left: 0, right: 0, bottom: 0 });
});

test('screens learn how much space to leave below their content', async () => {
  await render(<TabBarSpaceProvider><Probe /><FloatingTabBar><View /></FloatingTabBar></TabBarSpaceProvider>);
  expect(screen.getByText('space 0')).toBeTruthy();
  await fireEvent(screen.getByTestId('floating-tab-bar'), 'layout', { nativeEvent: { layout: { x: 0, y: 700, width: 400, height: 112 } } });
  expect(screen.getByText('space 112')).toBeTruthy();
});

test('outside the tabs there is no bar and no space to leave', async () => {
  await render(<Probe />);
  expect(screen.getByText('space 0')).toBeTruthy();
});
