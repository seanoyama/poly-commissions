// i had to get jest to convert the tsx to js for unit testing - millie

module.exports = {
  testEnvironment: "node",
  roots: ["<rootDir>/src/unit-tests"],
  extensionsToTreatAsEsm: [".ts", ".tsx"],
  moduleNameMapper: { "\\.css$": "<rootDir>/src/unit-tests/styleMock.cjs" },
  transform: {
    "^.+\\.tsx?$": [
      "ts-jest",
      {
        useESM: true,
        tsconfig: "<rootDir>/tsconfig.app.json"
      }
    ]
  }
};


