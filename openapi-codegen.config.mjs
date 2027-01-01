// Written by hand in src/api: these send or return a file, or are a stream.
const byHand = [
  ...["sendMessage", "uploadDocument", "getFile"],
  ...["transcribe", "speak", "health"],
]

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
