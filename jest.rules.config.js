module.exports = {
  testEnvironment: 'node',
  testMatch: ['<rootDir>/tests/rules/**/*.test.ts'],
  // Each rules test makes several round trips to the emulator; the 5 s default is too tight for the longer ones.
  testTimeout: 30000,
  transform: { '^.+\\.tsx?$': ['babel-jest', { presets: ['babel-preset-expo'] }] },
};
