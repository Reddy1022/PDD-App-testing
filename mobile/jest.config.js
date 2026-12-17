module.exports = {
  preset: 'react-native',
  moduleNameMapper: {
    '^isomorphic-webcrypto/src/react-native$': '<rootDir>/__mocks__/webcryptoMock.js',
  },
  transform: {
    '^.+\\.(js|jsx|ts|tsx)$': 'babel-jest',
  },
  transformIgnorePatterns: [
    'node_modules/(?!(react-native|@react-native|@react-navigation|react-native-screens|react-native-safe-area-context|yjs|lib0)/)',
  ],
};
