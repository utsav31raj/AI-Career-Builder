---
name: AuthContext queryKey requirement after codegen
description: After running codegen, UseQueryOptions requires an explicit queryKey; AuthContext must supply getGetMeQueryKey().
---

## Rule
In `artifacts/app/src/contexts/AuthContext.tsx`, the `useGetMe` call must include `queryKey`:

```typescript
import { useGetMe, getGetMeQueryKey, setAuthTokenGetter } from "@workspace/api-client-react";

const { data: user } = useGetMe({
  query: {
    queryKey: getGetMeQueryKey(),
    enabled: !!token,
    retry: false,
  },
});
```

**Why:** The generated `UseQueryOptions` type (post-codegen) marks `queryKey` as required. Omitting it causes a TS2741 error that breaks HMR and the build.

**How to apply:** Whenever codegen is re-run, verify AuthContext still compiles. If it doesn't, add/restore the `queryKey` field.
