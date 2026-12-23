module.exports = {
  testEnvironment: "node",
  roots: ["<rootDir>/src"],
  // Prisma menghasilkan import .js untuk file TypeScript yang diuji langsung oleh Jest.
  moduleNameMapper: { "^(\\.{1,2}/.*)\\.js$": "$1" },
  transform: {
    // 151002: peringatan ts-jest untuk module Node16, tidak memengaruhi hasil tes.
    "^.+\\.ts$": ["ts-jest", { diagnostics: { ignoreCodes: [151002] } }],
  },
};
