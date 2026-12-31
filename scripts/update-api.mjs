// Fetches the API schema from the running backend, which needs DEBUG=true, and shortens the
// operation names, so that the generated hooks are called useListSpacesQuery and so on.
import { writeFile } from "node:fs/promises"

const backend = process.env.BACKEND_URL ?? "http://localhost:8000"
const response = await fetch(`${backend}/openapi.json`)
if (!response.ok) throw new Error(`${backend} answered ${response.status}`)

const schema = await response.json()
for (const operations of Object.values(schema.paths)) {
  for (const operation of Object.values(operations)) {
    operation.operationId = operation.operationId.replace(
      /_(api_v1|health)_.*$/,
      ""
    )
  }
}
await writeFile("openapi.json", `${JSON.stringify(schema, null, 2)}\n`)
