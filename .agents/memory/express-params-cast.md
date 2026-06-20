---
name: Express request parameter TypeScript casts
description: req.params and req.query values need explicit string casts in strict TypeScript mode.
---

## Rule
In this codebase's strict TS config:
- `req.params["id"]` → needs `as string` cast: `parseInt(req.params["id"] as string)`
- `req.query.foo` → type is `string | string[] | ParsedQs | ParsedQs[] | undefined`; cast with `req.query.foo as string | undefined`

**Why:** Express types `ParamsDictionary` as `Record<string, string>` but some TS versions/configs infer it as `string | string[]`. Query values always have union types.

**How to apply:** Any new route handler that reads `req.params` or `req.query` should cast explicitly before passing to `parseInt`, `eq()`, `ilike()`, etc.
