<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

## Architecture rules
- Screens live in `src/screens/` and are mounted by thin route files under `src/routes/_authenticated/` (client-only, `ssr: false`) because sessions live in browser storage.
- Migrated screens navigate via `@/lib/router-compat` (TanStack-backed `useNavigate`/`NavLink`/`useParams`) so legacy call sites stay unchanged; never add react-router-dom.
- Receipt/stock writes go through the `/api/manage-receipt` server route (`src/server/manage-receipt.server.ts`) using the admin client after verifying the bearer token, because they touch several tables atomically-ish across RLS.
- Files headed `// @ts-nocheck` are migrated legacy code silenced against the strict tsconfig; remove the header when touching them substantially.
- Keep POS quantity parsing and price calculations in `src/lib/pos-pricing.ts`; shared pure functions keep purchase unit costs and sales line amounts consistent and testable.
- Preserve optional purchase `salePrice` through receipt-service create/update payloads so the receipt handler updates the product selling price used by Sales.
