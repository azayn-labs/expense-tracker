import { existsSync, readFileSync } from 'node:fs';
import type { ExpoConfig } from 'expo/config';

// Downloaded from Firebase and not committed.
const SERVICES = './google-services.json';
const webClientId: string | undefined = existsSync(SERVICES)
  ? JSON.parse(readFileSync(SERVICES, 'utf8')).client[0].oauth_client.find((c: { client_type: number }) => c.client_type === 3)?.client_id
  : undefined;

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
    googleServicesFile: SERVICES,
    adaptiveIcon: {
      backgroundColor: '#07033A',
      foregroundImage: './assets/android-icon-foreground.png',
      monochromeImage: './assets/android-icon-monochrome.png',
    },
  },
  plugins: ['expo-router', '@react-native-firebase/app', '@react-native-firebase/auth', './plugins/withLauncherLabel'],
  extra: { webClientId },
};

export default config;
