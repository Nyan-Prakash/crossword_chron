/**
 * Jest mock for uuid — returns deterministic fake UUIDs in tests
 * while still satisfying the v4 UUID format.
 */
let counter = 0;

module.exports = {
  v4: () => {
    counter++;
    const hex = counter.toString(16).padStart(8, '0');
    return `${hex}-0000-4000-8000-000000000000`;
  },
};
