// Written by hand in src/api: one is a stream, the other sends a file.
const byHand = ["sendMessage", "uploadDocument", "health"]

/** @type {import("@rtk-query/codegen-openapi").ConfigFile} */
const config = {
  schemaFile: "./openapi.json",
  apiFile: "./src/api/base.ts",
  apiImport: "baseApi",
  outputFile: "./src/api/generated.ts",
  exportName: "generatedApi",
  filterEndpoints: (name) => !byHand.includes(name),
  hooks: true,
}

export default config
