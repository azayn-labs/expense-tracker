module.exports = {
  preset: 'jest-expo/android',
  testMatch: ['<rootDir>/src/**/*.test.ts?(x)', '<rootDir>/plugins/**/*.test.js', '<rootDir>/scripts/**/*.test.js'],
  moduleNameMapper: {
    '^@expo/vector-icons/Ionicons$': '<rootDir>/src/ui/__tests__/support/Ionicons.tsx',
    '^expo-linear-gradient$': '<rootDir>/src/ui/__tests__/support/LinearGradient.tsx',
  },
};
