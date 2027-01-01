// Written by hand in src/api: one is a stream, the others send a file.
const byHand = ["sendMessage", "uploadDocument", "transcribe", "health"]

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
