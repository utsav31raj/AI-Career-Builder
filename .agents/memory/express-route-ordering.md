---
name: Express route ordering for parameterized routes
description: Named routes must come before param routes (/jobs/bookmarks before /jobs/:id) or Express matches the param first.
---

## Rule
Always register specific string routes before parameterized routes in the same router:
```typescript
router.get("/jobs/bookmarks", ...);  // ✅ before
router.post("/jobs/fetch", ...);     // ✅ before
router.get("/jobs/:id", ...);        // ✅ after
```

**Why:** Express matches routes in registration order. If `/jobs/:id` is registered first, "bookmarks" and "fetch" are captured as the `:id` param value.

**How to apply:** Any time a static sub-path conflicts with a param route (e.g., `/resource/special` vs `/resource/:id`), register the static one first.
