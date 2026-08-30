# CSTXRM Electron Starter

> A production-derived Electron application framework, distilled from patterns I repeatedly encountered while building real software for small businesses and freelance clients. It generalizes the practical needs that kept showing up — database-backed CRUD, querying, document storage into a reusable architecture

[![Electron](https://img.shields.io/badge/Electron-43.1.0-47848F?logo=electron&logoColor=white)](https://www.electronjs.org/)
[![React](https://img.shields.io/badge/React-19.2.7-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9.3-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-5.4.21-646CFF?logo=vite&logoColor=white)](https://vitejs.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4.3.2-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![better-sqlite3](https://img.shields.io/badge/better--sqlite3-12.11.1-003B57?logo=sqlite&logoColor=white)](https://github.com/WiseLibs/better-sqlite3)
[![Electron Forge](https://img.shields.io/badge/Electron_Forge-7.11.2-47848F)](https://www.electronforge.io/)
[![i18next](https://img.shields.io/badge/i18next-26.3.6-26A69A)](https://www.i18next.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-green)](#license)

---

## Table of Contents

1. [Overview & Philosophy](#1-overview--philosophy)
2. [Architectural Classification](#2-architectural-classification)
3. [IPC & Service Auto-Discovery](#3-ipc--service-auto-discovery)
4. [Universal Query & Mutation Engine](#4-universal-query--mutation-engine)
5. [Database Layer & Diagnostics](#5-database-layer--diagnostics)
6. [Local Sharded Object Store](#6-local-sharded-object-store)
7. [Application Shell & Frontend Infrastructure](#7-application-shell--frontend-infrastructure)
8. [The Demonstrator (`Index.tsx`) Walkthrough](#8-the-demonstrator-indextsx-walkthrough)
9. [Build, Packaging & Security Hardening](#9-build-packaging--security-hardening)
10. [Developer Guide & Extension Playbook](#10-developer-guide--extension-playbook)
11. [Project Structure](#11-project-structure)
12. [Installation & Scripts](#12-installation--scripts)
13. [Technology Stack](#13-technology-stack)
14. [Design Philosophy](#14-design-philosophy)
15. [What This Is Not / When To Use It](#15-what-this-is-not--when-to-use-it)
16. [Roadmap](#16-roadmap)
17. [Contributing](#17-contributing)
18. [License](#18-license)

---

## 1. Overview & Philosophy

### Origin & The Problem

Rather than being designed in a vacuum as an abstract framework, this architecture was **inferred and extracted directly from real software built for freelance clients and small business owners**.

Across various client projects — from repair shop management to local invoicing tools — the actual day-to-day requirements kept boiling down to the exact same practical demands:

- **Database-backed CRUD & queries** — almost every business screen is essentially: *"list these rows, filter by date, search text, sort, paginate, and let me edit or delete."* Hand-writing separate SQL statements and IPC glue for every single table quickly became tedious and error-prone.
- **"Store this PDF / attachment" workflows** — small shop owners constantly needed to attach invoices, receipts, and photos to records. Storing binaries in arbitrary filesystem paths produced unstructured folders


### The Approach

This starter generalizes those repeated real-world needs into a reusable application architecture where the database schema doubles as runtime metadata for much of the data layer:

- **Zero-boilerplate IPC.** A service dropped into `src/backend/services/<Name>/entrypoint.ts` (and accompained by `types.ts`) is discovered at build time via Vite's `import.meta.glob()`, routed through two generic IPC channels, and proxied onto `window.api.<Name>.<method>()` with full TypeScript typing — no channel names, no preload edits.
- **Schema-reflected query and mutation engine.** The database schema *is* runtime metadata: `queryBuilder.ts` and `mutationBuilder.ts` inspect a table's actual columns via `PRAGMA table_info` and derive search, filtering, date ranges, sorting, pagination, and safe writes — for any table that follows two naming conventions.
- **A local, SQLite-indexed object store.** File attachments live in a UUID-sharded disk tree with SHA-256 integrity, inspired by S3 but kept simple without pretending to be what it's not. Atomic writes, hard deletes, and orphan/corruption reconciliation via vacuum.
- **A hardened application shell (As a demonstrator of capacity).** Electron Fuses, ASAR-safe native module packaging, a global destructive-action guard with a timed disarm, a dedicated crash-isolation boundary, and a pre-wired i18n system.

```
┌───────────────────────────────────────────────────────────────────────┐
│                       RENDERER PROCESS (React 19)                     │
│                                                                       │
│  Index.tsx (demonstrator) ─► FileViewer ─► DeletionGuardProvider      │
│           │                                                           │
│           ▼                                                           │
│  window.api.<Service>.<method>()   (typed via api.loader.ts)          │
└──────────────────────────────────┬────────────────────────────────────┘
                                   │ contextBridge proxy
┌──────────────────────────────────▼────────────────────────────────────┐
│                             PRELOAD SCRIPT                            │
│  createServiceProxy() ─► ipcRenderer.invoke("__service__", ...)       │
└──────────────────────────────────┬────────────────────────────────────┘
                                   │ Electron IPC boundary
┌──────────────────────────────────▼────────────────────────────────────┐
│                        MAIN PROCESS (Node.js)                         │
│  ipcMain.handle("__service__") ─► dynamic service registry            │
│                                   (import.meta.glob discovery)        │
│        ┌───────────────────┬──────────────┴───────────────┬──────────┤
│        ▼                   ▼                              ▼          ▼
│  QueryService        MutationService                FileObjectService …
│        │                   │                              │           │
│        ▼                   ▼                              ▼           │
│  queryBuilder.ts     mutationBuilder.ts                store.ts       │
│  (schema cache)      (validation + guards)         (/ab/cd/uuid tree) │
│        └───────────────────┴──────────────────────────────┘           │
│                            ▼                                          │
│                 better-sqlite3 (WAL, userData path)                   │
└─────────────────────────────────────────────────────────────────────────┘
```

---

## 2. Architectural Classification

| Layer | Responsibility | Key files |
| :--- | :--- | :--- |
| **Core framework infrastructure** | Generic IPC bridge, service auto-discovery, SQLite driver lifecycle, schema reflection cache, query/mutation engines, sharded storage engine. | `src/main.ts`, `src/preload.ts`, `backend/services/index.ts`, `backend/database/database.ts`, `backend/shared/queryBuilder.ts`, `backend/shared/mutationBuilder.ts`, `backend/store/store.ts` |
| **Reusable application infrastructure** | Domain-agnostic services, deletion guard, layout shell, i18n, shared UI modals. | `backend/services/{Query,Mutation,FileObject,Database,BackupRestore,Dialog}Service/`, `frontend/providers/DeletionGuardProvider.tsx`, `frontend/components/layout/`, `frontend/components/ui/shared/FileViewer.tsx` |
| **Demonstrator & sample code** | Working reference showing how an application developer consumes the framework. | `frontend/pages/Index.tsx`, `backend/services/ExempleService/`, the `hello_world` table in `schema.sql` |
| **Configuration & build pipeline** | Packaging rules, native module staging, Electron Fuses, Vite configs. | `forge.config.ts`, `vite.main.config.ts`, `vite.preload.config.ts`, `vite.renderer.config.mts` |

Keeping these four layers distinct matters when reading the codebase: the `hello_world` table and `ExempleService` are **teaching examples**, not framework primitives — don't confuse "how the demonstrator uses the engine" with "what the engine requires."

---

## 3. IPC & Service Auto-Discovery

Manual IPC handler registration doesn't happen anywhere in this codebase. Instead:

### Build-time discovery — `backend/services/index.ts`

Every `*/entrypoint.ts` under `services/` is picked up automatically:

```typescript
const modules = import.meta.glob("./*/entrypoint.ts", { eager: true, import: "default" });

export const services: Record<string, Record<string, (...args: unknown[]) => unknown>> = {};

for (const [path, service] of Object.entries(modules)) {
    const serviceName = path.split("/").at(-2);
    if (!serviceName) continue;
    services[serviceName] = service as Record<string, (...args: unknown[]) => unknown>;
}
```

### Main-process dispatch — `src/main.ts`

Two universal channels carry the entire application's IPC traffic:

- `"__services__"` — returns the map of registered service names to their exported method names, used by preload to build the proxy at boot.
- `"__service__"` — dispatches `services[serviceName][methodName](...args)` and returns the result straight back to the renderer.

```typescript
ipcMain.handle("__service__", async (_e, serviceName: string, methodName: string, args: unknown[]) => {
    const service = services[serviceName];
    if (!service) throw new Error(`Unknown service: ${serviceName}`);
    const method = service[methodName];
    if (typeof method !== "function") throw new Error(`Unknown method: ${serviceName}.${methodName}`);
    return await method(...args);
});
```

### Dynamic preload proxy — `src/preload.ts`

On boot, preload queries `"__services__"` and builds a matching object exposed via `contextBridge.exposeInMainWorld("api", ...)`:

```typescript
const createServiceProxy = (services: ServiceMap): Record<string, unknown> => {
    const api: Record<string, unknown> = {};
    for (const [serviceName, methods] of Object.entries(services)) {
        api[serviceName] = {};
        for (const methodName of methods) {
            (api[serviceName] as Record<string, unknown>)[methodName] =
                (...args: unknown[]) => ipcRenderer.invoke("__service__", serviceName, methodName, args);
        }
    }
    return api;
};
```

### Typed frontend contract — `frontend/api/api.loader.ts`

`backend/types.contract.ts` supplies the compile-time types that make the dynamically-built proxy fully autocompleted on the renderer side:

```typescript
window.api.QueryService.queryTable("hello_world", { search: "test" });
```

The renderer never sees `ipcRenderer` and never hand-writes a channel name — the entire surface is generated from the service folder structure plus its `types.ts`.

---

## 4. Universal Query & Mutation Engine

### Schema conventions

```sql
CREATE TABLE IF NOT EXISTS hello_world (
    id          TEXT PRIMARY KEY,
    message     TEXT NOT NULL,
    created_at  TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
```

1. **`id TEXT PRIMARY KEY`** — entities use a client-generated UUID (`crypto.randomUUID()`), created *before* insertion. This keeps identifiers stable and predictable across operations, and — critically — is what makes single-row mutations safe (see [§8](#8-the-demonstrator-indextsx-walkthrough)).
2. **`created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP`** — discovered automatically by `queryBuilder.ts` and used for default sorting and date-range filtering.

The one documented exception lives directly in `schema.sql`:

```sql
-- !! DO NOT TOUCH — owned by the object-storage subsystem.
CREATE TABLE IF NOT EXISTS file_objects (
    id          TEXT PRIMARY KEY,
    ...
    created_at  INTEGER DEFAULT (cast(strftime('%s','now') as int))  -- Unix timestamp, by design
);
```

`file_objects` (see [§6](#6-local-sharded-object-store)) is exempt from the `created_at TEXT` convention and application tables must never repurpose it — they may only *reference* it via a relation.

### Query engine — `backend/shared/queryBuilder.ts`

`queryBuilder` reflects a table's schema at runtime via `PRAGMA table_info`, caching the result in a `WeakMap<Database, Map<string, DiscoveredTableMeta>>` so reflection happens once per table, not once per call.

| Capability | Mechanism |
| :--- | :--- |
| Full-text search | OR-chained `LIKE ?` across every column classified as `text` |
| Date-range filtering | Detected `created_at`/`updated_at` (or a `DATE`/`TIME`-typed column); `startDate` padded to `00:00:00`, `endDate` padded to `23:59:59` |
| Operator filters | `eq`, `neq`, `contains`, `gt`, `gte`, `lt`, `lte`, `between`, `in`, `isNull`, `isNotNull` |
| Runtime joins | Ad-hoc `INNER`/`LEFT` joins with alias + extra selected columns; count switches to `COUNT(DISTINCT primaryKey)` once a join is active |
| Pagination & sorting | `page`/`pageSize` (clamped 1–100), default sort by the detected date column or primary key, `LIMIT ? OFFSET ?` |

```typescript
const result = await window.api.QueryService.queryTable('hello_world', {
    page: 1,
    pageSize: 20,
    search: 'urgent',
    startDate: '2026-01-01',
    endDate: '2026-12-31',
    sortBy: 'created_at',
    sortOrder: 'DESC',
    filters: [
        { column: 'status', operator: 'eq', value: 'active' },
        { column: 'priority', operator: 'gte', value: 3 },
    ],
});
```

### Mutation engine — `backend/shared/mutationBuilder.ts`

Shares `queryBuilder`'s schema cache and identifier-escaping, and accepts the identical filter shape, so reads and writes never disagree about a table's structure.

- **Batch insert with transactions** — a single object or an array; arrays are wrapped in `db.transaction()`. Column set is the *union* of valid keys across all rows, so sparse/heterogeneous rows in one batch are fine.
- **Column whitelisting** — keys absent from the reflected schema are silently dropped before the SQL is built.
- **`RETURNING *`** — mutations return the affected rows directly, no follow-up `SELECT`.
- **Blanket-mutation guard** — an `UPDATE` or `DELETE` that compiles to an empty `WHERE` clause is refused unless the caller explicitly passes `allowUnfiltered: true`. There is no code path to a whole-table write by omission.

```typescript
// Create — client-generated UUID
await window.api.MutationService.create('hello_world', {
    data: { id: crypto.randomUUID(), message: 'Hello from CSTXRM' },
});

// Update — same filter shape as QueryService
await window.api.MutationService.update('hello_world', {
    filters: { id: targetId },
    data: { message: 'Updated message' },
});

// Delete — guarded, both by the engine and by the UI (see §7)
await window.api.MutationService.remove('hello_world', { filters: { id: targetId } });
```

### End-to-end: a single mutation, traced

```
User clicks "Create" in Index.tsx
        │
        ▼
window.api.MutationService.create('hello_world', { data: { id, message } })
        │  (IPC channel: "__service__")
        ▼
ipcMain handler in main.ts → services["MutationService"]["create"]
        │
        ▼
MutationService/entrypoint.ts → mutation.service.ts → mutationBuilder.buildAndExecuteInsert
        │  • loads cached schema metadata via getTableMetadata()
        │  • whitelists columns against the reflected valid-column set
        │  • INSERT INTO "hello_world" ("id","message") VALUES (?,?) RETURNING *
        ▼
Result returned to Index.tsx → reloadRows() → QueryService.queryTable('hello_world', ...)
        │
        ▼
UI re-renders with the fresh row set
```

---

## 5. Database Layer & Diagnostics

`backend/database/database.ts` wraps `better-sqlite3` with pragmas chosen for crash resistance and concurrency, not just defaults:

```typescript
db = new Database(path.join(app.getPath('userData'), 'local_storage.db'));

db.pragma('journal_mode = WAL');     // concurrent readers, crash-resistant writes
db.pragma('synchronous = FULL');     // full durability against power loss
db.pragma('foreign_keys = ON');      // strict relational integrity
db.pragma('busy_timeout = 5000');    // wait instead of failing immediately on SQLITE_BUSY
db.pragma('temp_store = MEMORY');    // in-memory temp tables/indices
```

> The database file lives under Electron's writable `app.getPath('userData')`, never inside the packaged, read-only ASAR — a packaged build that tried to open its database from inside the archive would fail outright.

### The "fail low" error philosophy

Queries are **not** wrapped in generic `try/catch` and services do **not** return `{ success, error }` envelopes. A raw `SqliteError` (e.g. `SQLITE_CONSTRAINT_UNIQUE`, `SQLITE_BUSY`) propagates through IPC untouched, and the caller — the UI action, a notification, a retry — decides what to do with it. This is the same "explicit over magical" instinct behind the mutation-safety guard: failure state isn't laundered into a generic shape that hides what actually went wrong.

### Diagnostics & maintenance — `DatabaseService`

| Method | Behavior |
| :--- | :--- |
| `getStats()` | File size, WAL file size, page size, page count, freelist count |
| `integrityCheck()` | `PRAGMA integrity_check` |
| `checkpoint()` | `PRAGMA wal_checkpoint(TRUNCATE)` |
| `vacuum()` / `optimize()` | `VACUUM` / `PRAGMA optimize` |
| `restoreDatabase(sourcePath)` | Atomic restore: verify source integrity → close the active connection → copy source to a `.tmp` path → drop stale `-wal`/`-shm` files → `fs.renameSync` into place → reopen |

The restore path is deliberately conservative — it validates the *incoming* file before touching anything live, and the final swap is a single atomic rename rather than an in-place overwrite.

---

## 6. Local Sharded Object Store

File attachments are a first-class concern, not an afterthought bolted onto a `documents` table — `backend/store/store.ts` and `FileObjectService` own them end to end.

```
userData/LocalFileObjectStorage/
├── 3a/8f/3a8f9c2d-8e4b-4a11-b0e2-123456789abc
└── e7/1b/e71b02fa-41c9-482a-99ef-987654321fed
```

**1:1 ownership model:**

- **`file_objects` row** — id (UUID), original filename, MIME type, byte size, SHA-256 hash, JSON metadata, creation timestamp.
- **UUID-sharded disk path** — `/<id[0:2]>/<id[2:4]>/<id>`, S3-style, so no single directory accumulates thousands of entries.
- **Atomic writes** — content lands at `<path>.tmp` and is `rename()`'d into place; a crash mid-write can never leave a half-written file at its real path.
- **Hard deletes only** — `deleteObject` removes the file and its row together. There is no soft-delete state and no code path that can produce orphaned metadata.

### IPC binary safety

`Buffer` doesn't cross the IPC boundary cleanly, so the framework normalizes at the edges: the renderer sends a `Uint8Array` to `FileObjectService.putObject`, the backend wraps it with `Buffer.from(...)` for the actual disk write, and `getBuffer` hands a `Uint8Array` back — which the renderer turns into a `Blob` + `URL.createObjectURL()` for preview.

### Integrity & vacuum

- `getObjectStatus(id)` — a cheap size comparison against the stored record: `healthy` / `missing` / `corrupted` / `not_found`.
- `verifyObjectHash(id)` — a full streaming SHA-256 re-hash, for when a size match isn't enough assurance.
- `vacuumStore()` — reconciles both directions: disk files with no matching row are deleted as orphans; DB rows whose file is missing or size-mismatched are reported (with an opt-in deep hash pass via `verifyHashes`).

---

## 7. Application Shell & Frontend Infrastructure

```
RootApp (frontend/App.tsx)
  └── StrictMode
       └── DeletionGuardProvider
            └── RouterProvider (HashRouter)
                 └── RootLayout
                      ├── WindowBar   (draggable chrome, clock, language switch, native controls)
                      ├── TopBar      (headers, UserMenu)
                      └── <main>      (routed Outlet — Index.tsx, etc.)
```

**Splash screen (`renderer.ts`)** — a plain HTML/CSS overlay (`#splash-screen`) covers `#app-mount` until React flushes its first render; the overlay then fades and is removed from the DOM, so there's never a blank-white-window flash on launch.

**Window chrome (`WindowBar.tsx`)** — a fully custom, draggable title bar (`-webkit-app-region: drag`, with interactive controls explicitly opted out via `no-drag`), a live clock, an EN/FR language switcher, and native minimize/maximize/close controls, plus `Alt+Enter` as a maximize/restore shortcut.

**Deletion guard (`DeletionGuardProvider.tsx`)** — destructive actions are locked by default across the entire app. Arming happens via the `Delete` key or the user menu; once armed, a 120-second countdown begins (visually reinforced — pulsing indicator, remaining-time badge) before the guard automatically re-locks. Consumers call `useDeletionGuard()` and gate both the button's `disabled` state *and* the handler itself — a disabled button never fires its handler, and the handler re-checks the flag regardless.

**Crash isolation (`ErrorBoundaryPage.tsx`)** — uncaught render errors are caught before they can take down the window: error message and a collapsible stack trace, one-click "copy diagnostic," `Escape` to navigate back to `/`, and a "hot reload window" action that resets the renderer without restarting the main process.

**i18n (`components/i18n/`)** — `i18next` + `react-i18next`, JSON namespaces per locale (`locales/en/common.json`, `locales/fr/common.json`), extracted via `i18next-cli`, with a `useAppLanguage()` hook exposing the current language and a toggle.

---

## 8. The Demonstrator (`Index.tsx`) Walkthrough

The single routed demonstrator page exercises the entire stack across two tabs — it is the reference for how an application developer is expected to consume everything above.

### Records — schema-driven CRUD against `hello_world`

```tsx
const reloadRows = async () => {
    const result = await window.api.QueryService.queryTable('hello_world', {
        pageSize: 100, sortBy: 'created_at', sortOrder: 'DESC',
        search: rowSearch || undefined, startDate: rowStartDate || undefined, endDate: rowEndDate || undefined,
    });
    setRows(result.items);
    setRowsTotal(result.total);
};

const createRow = async () => {
    await window.api.MutationService.create('hello_world', { data: { id: crypto.randomUUID(), message } });
    await reloadRows();
};

const editMessage = async (id: string, next: string) => {
    await window.api.MutationService.update('hello_world', { filters: { id }, data: { message: next } });
    await reloadRows();
};

const deleteRow = async (id: string) => {
    if (!isDeletionEnabled) return;   // gated by DeletionGuardProvider
    await window.api.MutationService.remove('hello_world', { filters: { id } });
    await reloadRows();
};
```

The page's own comments document exactly why the client-generated-UUID convention isn't cosmetic: every row created here generates its `id` via `crypto.randomUUID()` *before* insert. Skipping that step means every inserted row would share a `NULL` id — and a single-row delete's `{ filters: { id: null } }` would then match, and remove, **every** row with a null id at once. The convention is a delete-safety property, not a style preference.

### Objects — ingestion, preview, and maintenance

```tsx
const uploadFile = async () => {
    const path = await window.api.DialogService.selectFile();
    if (!path) return;
    const buffer = await window.api.DialogService.readFile(path);
    const filename = path.split(/[\\/]/).pop() ?? 'unknown';
    await window.api.FileObjectService.putObject({
        originalName: filename,
        mimeType: inferMimeType(filename),
        data: new Uint8Array(buffer),
        metadata: { importedFrom: path },
    });
    await reloadFiles();
};

const verifyViewedFile = async () => {
    if (!viewedFile) return;
    const status = await window.api.FileObjectService.getStatus(viewedFile.id); // healthy | missing | corrupted
    setFileStatus(status);
};

const manualVacuum = async () => {
    await window.api.FileObjectService.vacuum({ verifyHashes: false });
    await reloadFiles();
};
```

Uploads go through the native OS file dialog, previews render through the shared `FileViewer` modal via `Blob`/`URL.createObjectURL`, and the page ships its own "Test Error Boundary" trigger — exercising `ErrorBoundaryPage.tsx` from inside the demo itself, rather than leaving crash handling untested until it happens for real.

---

## 9. Build, Packaging & Security Hardening

### Native modules vs. ASAR

Node's native addon loader (`process.dlopen`) can't load a `.node` binary from inside an ASAR archive, so `better-sqlite3`, `bindings`, and `file-uri-to-path` are explicitly excluded from ASAR compression and re-copied into the staging directory by a Forge lifecycle hook:

```typescript
packagerConfig: {
    asar: { unpack: '**/node_modules/{better-sqlite3,bindings,file-uri-to-path}/**/*' },
    extraResource: ['./src/backend/database/schema.sql'],
},
hooks: {
    packageAfterCopy: async (_forgeConfig, buildPath) => {
        // re-copies better-sqlite3 / bindings / file-uri-to-path into buildPath/node_modules
    },
},
```

The packaging config additionally provisions a public key and a native `checker.exe` as extra resources for an application-level activation/licensing flow — that verification logic itself is treated as application-specific and sits outside this documented core; the resources are simply reserved at the packaging boundary for a fork that needs them.

### Electron Fuses

Compile-time security flags burned directly into the packaged binary:

| Fuse | Setting | Effect |
| :--- | :---: | :--- |
| `RunAsNode` | `false` | Blocks the `ELECTRON_RUN_AS_NODE` escape hatch |
| `EnableCookieEncryption` | `true` | Encrypts on-disk cookies |
| `EnableNodeOptionsEnvironmentVariable` | `false` | Blocks arbitrary flags via `NODE_OPTIONS` |
| `EnableNodeCliInspectArguments` | `false` | Blocks `--inspect`/`--inspect-brk` on the packaged app |
| `EnableEmbeddedAsarIntegrityValidation` | `true` | Refuses to run a modified ASAR |
| `OnlyLoadAppFromAsar` | `true` | Disables the unpacked-directory fallback entirely |

### Process boundary

No renderer code ever holds a `better-sqlite3` handle — every read and write crosses IPC through a named service method. `preload.ts` is the only file that touches `ipcRenderer`; everything else, on both sides, talks in terms of `window.api.<Service>.<method>()`.

---

## 10. Developer Guide & Extension Playbook

### Add a new backend service (3 steps, no IPC wiring)

**1 — implementation:**
```typescript
// src/backend/services/InvoiceService/invoice.service.ts
export function calculateTax(amount: number): number {
    return amount * 0.20;
}
```

**2 — entrypoint (the public contract boundary):**
```typescript
// src/backend/services/InvoiceService/entrypoint.ts
import { calculateTax } from "./invoice.service";
export default { calculateTax };
```

**3 — register the types:**
```typescript
// backend/types.contract.ts
export interface InvoiceServiceAPI {
    calculateTax(amount: number): number;
}
```
```typescript
// frontend/api/api.loader.ts
export interface FrontendAPI {
    // ...existing services
    InvoiceService: IPCService<InvoiceServiceAPI>;
}
```

Call it immediately:
```typescript
const tax = await window.api.InvoiceService.calculateTax(100);
```

### Add a new table (zero backend code)

```sql
CREATE TABLE IF NOT EXISTS customers (
    id          TEXT PRIMARY KEY,
    name        TEXT NOT NULL,
    email       TEXT NOT NULL,
    created_at  TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
```

```typescript
await window.api.MutationService.create('customers', {
    data: { id: crypto.randomUUID(), name: 'John Doe', email: 'john@example.com' },
});

const result = await window.api.QueryService.queryTable('customers', { search: 'John', pageSize: 10 });
```

---

## 11. Project Structure

```text
CSTXRM_ELECTRON_STARTER/
├── forge.config.ts               # Packaging, ASAR unpacking, Fuses
├── vite.main.config.ts           # Vite config — main process
├── vite.preload.config.ts        # Vite config — preload
├── vite.renderer.config.mts      # Vite + React + Tailwind v4 — renderer
├── index.html                    # Entry HTML with isolated splash screen
└── src/
    ├── main.ts                   # Window lifecycle + generic IPC dispatcher
    ├── preload.ts                # Dynamic service proxy generator
    ├── renderer.ts                # React root mount + splash teardown
    ├── backend/
    │   ├── types.contract.ts     # Central IPC contract registry
    │   ├── database/
    │   │   ├── database.ts       # better-sqlite3 driver, pragmas, diagnostics
    │   │   └── schema.sql        # Schema + convention contracts
    │   ├── shared/
    │   │   ├── queryBuilder.ts   # Schema reflection + universal SELECT engine
    │   │   └── mutationBuilder.ts# Universal INSERT/UPDATE/DELETE + guards
    │   ├── store/
    │   │   ├── store.ts          # Sharded object store (/ab/cd/uuid, SHA-256)
    │   │   └── storeBackup.ts    # Object store backup/restore
    │   └── services/
    │       ├── index.ts          # import.meta.glob() service auto-discovery
    │       ├── QueryService/
    │       ├── MutationService/
    │       ├── DatabaseService/
    │       ├── FileObjectService/
    │       ├── BackupRestoreService/
    │       ├── DialogService/
    │       └── ExempleService/   # Reference service template
    └── frontend/
        ├── App.tsx               # Composition root + provider hierarchy
        ├── router.tsx            # HashRouter + layout routing
        ├── api/api.loader.ts     # Typed window.api contract wrapper
        ├── pages/Index.tsx       # Dual-tab capability demonstrator
        ├── providers/DeletionGuardProvider.tsx
        └── components/
            ├── i18n/              # i18next config + locales/{en,fr}
            ├── layout/
            │   ├── RootLayout.tsx
            │   ├── WindowBar.tsx
            │   ├── TopBar.tsx
            │   ├── UserMenu.tsx
            │   └── ErrorBoundaryPage.tsx
            └── ui/shared/FileViewer.tsx
```

---

## 12. Installation & Scripts

```bash
git clone <this-repository>
cd <this-repository>
npm install
npm start          # Electron + Vite dev server with HMR
```

```bash
npm run lint        # Lint the TypeScript codebase
npm run package      # Stage a packaged app locally
npm run make         # Produce platform installers
```

Distributable output is intentionally per-platform, in this case, it was infered from a project targeting windows:

| Platform | Maker(s) | Output |
| :--- | :--- | :--- |
| Windows | `MakerSquirrel` | Squirrel installer |
| macOS | `MakerZIP` (darwin-only) | `.zip` |
| Linux | `MakerRpm`, `MakerDeb` | `.rpm`, `.deb` |

---

## 13. Technology Stack

| Category | Package | Version |
| :--- | :--- | :--- |
| Runtime | Electron | 43.1.0 |
| Runtime | React / React DOM | 19.2.7 |
| Runtime | TypeScript | 5.9.3 |
| Runtime | Vite | 5.4.21 |
| UI | Tailwind CSS | 4.3.2 |
| UI | Lucide React | 1.24.0 |
| Routing / i18n | React Router DOM | 7.18.1 |
| Routing / i18n | i18next / react-i18next | 26.3.6 / 17.0.9 |
| Routing / i18n | i18next-cli | 1.69.0 |
| Persistence | better-sqlite3 | 12.11.1 |
| Packaging | Electron Forge (+ Vite plugin) | 7.11.2 |
| Files / archives | archiver / unzipper / @zip.js/zip.js | 8.0.0 / 0.12.5 / 2.8.49 |
| Security / crypto | tweetnacl / tweetnacl-util | 1.0.3 / 0.15.1 |
| Documents | @react-pdf/renderer | 4.6.0 |

---

## 14. Design Philosophy

- **Explicit over magical.** Automation removes plumbing (IPC wiring, query construction), never business logic. There's no hidden validation layer and no implicit relationship mapping — read `schema.sql` or a service's `types.ts` and you have the whole contract.
- **Guardrails by default, not by discipline.** An unfiltered mutation requires `allowUnfiltered: true`, named explicitly. Deletion in the UI requires arming the guard, with a timed auto-relock. Neither depends on every caller remembering to add a `WHERE` clause.
- **Fail low, don't launder errors.** Raw `SqliteError`s propagate through IPC instead of being flattened into a generic `{ success: false }` shape — the caller decides what an error means in context.
- **Boundaries are documented in place.** `file_objects` carries a `!! DO NOT TOUCH` comment directly in `schema.sql`; `App.tsx` carries its own directory-responsibility playbook in-file. The architecture explains itself to the next person who opens it.

---

## 15. What This Is Not / When To Use It

**Not:** A generic "hello world" Electron boilerplate, an ORM, a UI component library, or an over-abstracted enterprise framework.

**Good fit:** Internal business tools, repair shop / retail management systems, local invoicing apps, inventory/asset trackers, and any desktop software where client requirements consistently boil down to *"list it, filter it by date, search it, attach a PDF, paginate it, and edit it."* It is built to let you skip weeks of repetitive Electron/SQLite plumbing and start writing business screens immediately.

**Reconsider if:** Your data model isn't naturally tabular, you require a networked multi-tenant database rather than a robust local SQLite file, or your domain requires heavyweight multi-branch schema migrations beyond direct `schema.sql` definitions and runtime reflection. you should not be doing any of that with this architecture.

**what i would do if i were you:** I myself fork it or litterally copypast parts of it and customize them deeply to fit my needs

---

## 16. Roadmap

There is no speculative roadmap. This project is a pragmatic derivative directly inferred from patterns proven across real freelance applications shipped to small business clients. Future enhancements will continue to be driven by practical, real-world desktop software needs.

---

## 17. Contributing

1. Fork and branch off `main`.
2. `npm install`, then `npm start` for development.
3. New services follow the `entrypoint.ts` (contract) + `*.service.ts` (implementation) split shown by `ExempleService`; register new contracts in `types.contract.ts` and `api.loader.ts` (see [§10](#10-developer-guide--extension-playbook)).
4. Run `npm run lint` before opening a PR. There's no CI yet, so review is manual — keep PRs focused, and call out explicitly if a change touches the mutation-safety guard or identifier escaping in `queryBuilder`/`mutationBuilder`.

(documentation partially generated by AI)

---

## 18. License
MIT © cstxrm // AHMED CHTIOUI 

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files, to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, subject to the inclusion of the above copyright notice and this permission notice in all copies or substantial portions of the Software. The Software is provided "as is", without warranty of any kind.


<div align="center">

### `C S T X R M`
**SEA STORM**

*Built by CSTXRM from real work. Generalized for the SAKE OF SAVING THE WORLD from messy architectures, without pretentions, that is.*

</div>