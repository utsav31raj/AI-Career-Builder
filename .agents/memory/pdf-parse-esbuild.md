---
name: pdf-parse esbuild externalization
description: pdf-parse v2 is ESM-only and cannot be bundled by esbuild; must be externalized and loaded via createRequire.
---

## Rule
Add `"pdf-parse"` to the `external` array in `artifacts/api-server/build.mjs`. In the route file, load it with `createRequire`:

```typescript
import { createRequire } from "node:module";
const _require = createRequire(import.meta.url);
const pdf = _require("pdf-parse") as (buffer: Buffer) => Promise<{ text: string; numpages: number }>;
```

**Why:** pdf-parse v2 changed to ESM-only exports. esbuild on `format: "esm"` with `platform: "node"` resolves the package's `exports.import` condition, which points to an ESM file with no `default` export — causing a build error. Externalizing makes Node load it at runtime where CJS interop works fine (the build banner already sets `globalThis.require`).

**How to apply:** Any new npm package that is ESM-only or has dynamic file loading (reads sibling files at runtime) should be added to the `external` list in `build.mjs`.
