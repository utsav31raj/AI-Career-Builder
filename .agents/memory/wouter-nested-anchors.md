---
name: wouter Link nested anchor warning
description: wouter's Link component renders its own <a> tag; wrapping content in another <a> causes nested anchor errors.
---

## Rule
Never do this with wouter:
```tsx
<Link href="/path">
  <a className="...">text</a>  {/* ❌ nested <a> inside <a> */}
</Link>
```

Do this instead:
```tsx
<Link href="/path" className="...">text</Link>  {/* ✅ */}
```

**Why:** wouter's `<Link>` renders an `<a>` element by default. Wrapping content in another `<a>` creates invalid HTML (`<a>` cannot be a descendant of `<a>`), which React flags as a hydration error.

**How to apply:** Applies to all navigation links across the app — login, register, dashboard, layout nav, etc.
