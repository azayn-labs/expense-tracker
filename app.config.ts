import type { ExpoConfig } from 'expo/config';

const config: ExpoConfig = {
  name: 'Azayn Expense Tracker',
  slug: 'azayn',
  scheme: 'azayn',
  version: '1.0.0',
  orientation: 'default',
  icon: './assets/icon.png',
  userInterfaceStyle: 'light',
  platforms: ['android'],
  android: {
    package: 'com.azayn.expense',
    versionCode: 1,
    adaptiveIcon: {
      backgroundColor: '#07033A',
      foregroundImage: './assets/android-icon-foreground.png',
      monochromeImage: './assets/android-icon-monochrome.png',
    },
  },
  plugins: ['expo-router', './plugins/withLauncherLabel'],
};

export default config;
