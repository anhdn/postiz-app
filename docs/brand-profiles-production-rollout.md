# Brand profiles production rollout

This repository deploys Prisma schema changes with `prisma db push`; it does not
track Prisma migrations. Do not manufacture a migration history for this change.

Before production deployment, take a database backup and run `pnpm prisma-generate`.
Deploy the application version that understands the new tables, then apply the
reviewed schema with the established production `pnpm prisma-db-push` process.
Validate that every `BrandProfile` has a matching `(Product.id,
Product.organizationId)` pair and that no `(organizationId, productId)` has more
than one `APPROVED` profile. The application serializes approval per tenant/product
inside a transaction; reconciliation should archive all but the intentionally chosen
approved version if pre-existing or manually inserted duplicates are found.

After db-push, re-run the same duplicate query and verify the compound product scope
and version uniqueness constraints exist. A future controlled SQL migration process
may add a partial unique index for approved rows, but it must be introduced through
the platform's approved database-change process rather than invented here.
