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
  // Release builds (GitHub Actions, on a v1.2.3 tag) set these from the tag via scripts/version.js.
  version: process.env.AZAYN_VERSION_NAME ?? '1.0.0',
  orientation: 'default',
  icon: './assets/icon.png',
  userInterfaceStyle: 'automatic',
  platforms: ['android'],
  android: {
    package: 'com.azayn.expense',
    versionCode: Number(process.env.AZAYN_VERSION_CODE ?? 3),
    googleServicesFile: SERVICES,
    adaptiveIcon: {
      backgroundColor: '#07033A',
      foregroundImage: './assets/android-icon-foreground.png',
      backgroundImage: './assets/android-icon-background.png',
      monochromeImage: './assets/android-icon-monochrome.png',
    },
  },
  plugins: ['expo-router', '@react-native-firebase/app', '@react-native-firebase/auth', './plugins/withReleaseSigning',
    // Firebase's Android libraries need a newer Kotlin compiler than the default 2.2.
    ['expo-build-properties', { android: { kotlinVersion: '2.3.21' } }]],
  extra: { webClientId },
};

export default config;
