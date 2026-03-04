/** @type {import('jest').Config} */
module.exports = {
  preset: 'jest-expo',
  // jest-expo already handles transformIgnorePatterns correctly — do not override.
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
    '^@react-native-async-storage/async-storage$':
      require.resolve('@react-native-async-storage/async-storage/jest/async-storage-mock'),
    '^uuid$': '<rootDir>/__mocks__/uuid.js',
    '^expo-crypto$': '<rootDir>/__mocks__/expo-crypto.js',
  },
  testMatch: [
    '**/__tests__/**/*.test.ts',
    '**/__tests__/**/*.test.tsx',
  ],
  collectCoverageFrom: [
    'src/**/*.{ts,tsx}',
    '!src/**/*.d.ts',
  ],
  coverageThreshold: {
    global: {
      branches: 70,
      functions: 70,
      lines: 70,
      statements: 70,
    },
  },
};
