module.exports = {
  testEnvironment: "node",
  roots: ["<rootDir>/src"],
  transform: {
    // 151002: peringatan ts-jest untuk module Node16, tidak memengaruhi hasil tes.
    "^.+\\.ts$": ["ts-jest", { diagnostics: { ignoreCodes: [151002] } }],
  },
};
