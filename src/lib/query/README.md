# Query cache boundaries

TanStack Query manages remote state in interactive client components. Authentication tokens, authorization decisions and unsaved form inputs remain outside the query cache.

- Keep request helpers, schemas and query keys with the feature that owns them.
- Server Components obtain protected initial data through the server API layer. Browser queries use same-origin route handlers; bearer tokens remain on the server.
- Query keys include the inputs that determine a result. Mutations invalidate the affected feature keys.
- The protected provider scopes its cache to the verified user ID so a different signed-in user receives a new cache.
- Backend record, organization and assignment checks remain authoritative after a request reaches a route handler.

The shared provider and key helpers live here; feature-specific fetching and mutation behavior belongs under `src/features`.
