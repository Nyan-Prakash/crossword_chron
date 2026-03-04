// Mock for expo-crypto in Jest tests
let counter = 0;
module.exports = {
  randomUUID: () => `00000000-0000-4000-a000-${String(++counter).padStart(12, '0')}`,
};
