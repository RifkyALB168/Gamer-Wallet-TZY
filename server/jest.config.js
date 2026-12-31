module.exports = {
  testEnvironment: "node",
  roots: ["<rootDir>/src"],
  // Prisma menghasilkan import .js untuk file TypeScript yang diuji langsung oleh Jest.
  moduleNameMapper: { "^(\\.{1,2}/.*)\\.js$": "$1" },
  transform: {
    "^.+\\.ts$": ["ts-jest", { diagnostics: { ignoreCodes: [151002] } }],
  },
};
