# End-to-end tests

These tests use a real browser, API, and PostgreSQL database. They create uniquely named test records and remove only those records afterwards. Do not point them at a database containing real data. The configuration only accepts a local `E2E_DATABASE_URL` whose database name ends in `_test`.

The examples below use PowerShell, Docker, and an isolated disposable database. The API and preview need ports 4000 and 5173 to be free.

```powershell
npm install
npx playwright install chromium
docker run --detach --rm --name ppdk-e2e-postgres -e POSTGRES_USER=ppdk -e POSTGRES_PASSWORD=ppdk_e2e_password -e POSTGRES_DB=ppdk_e2e_test -p 127.0.0.1:55432:5432 postgres:16-alpine
$env:E2E_DATABASE_URL='postgresql://ppdk:ppdk_e2e_password@localhost:55432/ppdk_e2e_test'
$env:DATABASE_URL=$env:E2E_DATABASE_URL
npx prisma migrate deploy --schema packages/database/prisma/schema.prisma
npm run db:generate
$env:VITE_API_URL='http://localhost:4000/api'
npm run build
npm run test:e2e
```

Wait for PostgreSQL to start before applying migrations. The test runner starts its own API and production preview and refuses to reuse existing servers. The frontend must be rebuilt after frontend changes. Using `preview`, rather than the Vite development server, is necessary to test the service worker.

When finished, stop the disposable container created above. This removes its test-only database:

```powershell
docker stop ppdk-e2e-postgres
```

If a test is interrupted before cleanup, uniquely named `e2e-...` fixtures may remain in that test database. The tests do not reset or delete existing tables.

## Performance tests

These measure the time from tap to feedback and the response time of `POST /api/attempts`. They need Google Chrome, the `ppdk-postgres` container, and the `.env` file from the main setup. No other steps are needed: the script makes its own temporary database and website, and removes them afterwards. It takes about a minute.

```powershell
npm run test:performance
```

Close other programs first, because they affect the times. The recorded results are in [performance.md](../docs/quality-evidence/performance.md).
