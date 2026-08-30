	import Database from 'better-sqlite3';
	import path from 'path';
	import fs from 'fs';
	import { app } from 'electron';

	// --- State ---
	let db: Database.Database | undefined;
	let databasePath: string | undefined;

	// =============================================================================
	// LIFECYCLE & CORE UTILITIES
	// =============================================================================

	/**
	 * Initializes the database connection and applies performance/safety pragmas.
	 * !! USAGE: Always use app.getPath('userData') to ensure files are in a writable location.
	 * @param userDataPath - The directory where the .db file should live.
	 * @throws Error if schema execution fails.
	 */
	export function initDatabase(userDataPath?: string): Database.Database {
	// ?? MANDATORY: Always use app.getPath('userData') to avoid read-only asar issues
	const storagePath = userDataPath ?? app.getPath('userData');
	databasePath = path.join(storagePath, 'local_storage.db');
	
	db = new Database(databasePath);

	// ?? Performance & Safety Tuning
	db.pragma('journal_mode = WAL');     // Best for concurrency/crash resistance
	db.pragma('synchronous = FULL');     // !! FULL durability: prevents corruption on power loss
	db.pragma('foreign_keys = ON');      // Enforce relational integrity
	db.pragma('busy_timeout = 5000');    // !! Prevents SQLITE_BUSY by waiting for locks
	db.pragma('temp_store = MEMORY');    // Faster operations for temporary tables

	try {
		const schemaPath = app.isPackaged
		? path.join(process.resourcesPath, 'schema.sql')
		: path.join(app.getAppPath(), 'src', 'backend', 'database', 'schema.sql');
		// !! NOTE: For production, replace this with a proper Migration Manager
		// checking a 'user_version' pragma to prevent breaking schema changes.
		db.exec(fs.readFileSync(schemaPath, 'utf8'));
	} catch (error) {
		console.error('Failed to initialize database schema:', error);
		closeDatabase();
		throw error;
	}
	return db;
	}

	export function getDb(): Database.Database {
	if (!db) throw new Error('Database not initialized.');
	return db;
	}

	export function closeDatabase(): void {
	if (db) {
		db.close();
		db = undefined;
		databasePath = undefined;
	}
	}

	export function getDatabasePath(): string {
	if (!databasePath) throw new Error('Database not initialized.');
	return databasePath;
	}

	export function withTransaction<T>(callback: (db: Database.Database) => T): T {
	return getDb().transaction(callback)(getDb());
	}

	// =============================================================================
	// MAINTENANCE, METRICS & BACKUP
	// =============================================================================

	export interface DatabaseStats {
	fileSizeInBytes: number;
	walSizeInBytes: number;
	pageSize: number;
	pageCount: number;
	freelistCount: number;
	journalMode: string;
	synchronous: number;
	}

	export function getDetailedDatabaseStats(): DatabaseStats {
	const mainPath = getDatabasePath();
	const db = getDb();
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	const getPragma = (query: string) => db.prepare(query).get() as any;

	return {
		fileSizeInBytes: fs.existsSync(mainPath) ? fs.statSync(mainPath).size : 0,
		walSizeInBytes: fs.existsSync(`${mainPath}-wal`) ? fs.statSync(`${mainPath}-wal`).size : 0,
		pageSize: getPragma('PRAGMA page_size').page_size,
		pageCount: getPragma('PRAGMA page_count').page_count,
		freelistCount: getPragma('PRAGMA freelist_count').freelist_count,
		journalMode: getPragma('PRAGMA journal_mode').journal_mode,
		synchronous: getPragma('PRAGMA synchronous').synchronous,
	};
	}

	export function checkDatabaseIntegrity(): boolean {
	const res = getDb().prepare('PRAGMA integrity_check').get() as { integrity_check: string };
	return res.integrity_check === 'ok';
	}

	export function checkpointDatabase(): void {
	getDb().prepare('PRAGMA wal_checkpoint(TRUNCATE)').run();
	}

	export function vacuumDatabase(): void {
	getDb().prepare('VACUUM').run();
	}

	export function optimizeDatabase(): void {
	getDb().prepare('PRAGMA optimize').run();
	}

	export async function backupDatabase(destinationPath: string): Promise<void> {
	await getDb().backup(destinationPath);
	}

	/**
	 * Restores a database file from a source path.
	 * !! DANGER: This is a destructive operation.
	 * !! Fail-Loudly: Renames must be atomic; any failure during the process aborts to prevent corruption.
	 */
	export function restoreDatabase(sourcePath: string): void {
	const targetPath = getDatabasePath();
	const dir = path.dirname(targetPath);
	const tempPath = targetPath + '.tmp';
	let success = false;

	// 1. Verify integrity of the source BEFORE destroying current state
	const tempDb = new Database(sourcePath, { readonly: true });
	const integrity = tempDb.prepare('PRAGMA integrity_check').get() as { integrity_check: string };
	tempDb.close();

	if (integrity.integrity_check !== 'ok') {
		throw new Error('Cannot restore: Backup file is corrupt.');
	}

	// 2. Ensure connection is released
	closeDatabase();

	try {
		// 3. Copy source to a temp location
		fs.copyFileSync(sourcePath, tempPath);
		
		// 4. Remove auxiliary SQLite files
		if (fs.existsSync(targetPath + '-wal')) fs.unlinkSync(targetPath + '-wal');
		if (fs.existsSync(targetPath + '-shm')) fs.unlinkSync(targetPath + '-shm');
		
		// 5. Atomic swap (Fail loudly if this fails)
		fs.renameSync(tempPath, targetPath);
		success = true;
	} catch (err) {
		if (fs.existsSync(tempPath)) fs.unlinkSync(tempPath);
		throw err;
	} finally {
		// 6. Only re-initialize if the file operation was 100% successful
		if (success) {
			initDatabase(dir);
		}
	}
	}
	/**
	 * =============================================================================
	 * HOW TO USE THIS DB DRIVER FROM A SERVICE (QUERIES & TRANSACTIONS ONLY)
	 * =============================================================================
	 *
	 * Import (path relative to project root — adjust filename if this module
	 * isn't named `database.ts`):
	 *
	 *   import { getDb, withTransaction } from 'src/backend/database/database';
	 *
	 * This driver does NOT wrap sqlite in try/catch, does NOT normalize errors,
	 * and does NOT return { success, error } shapes. That's intentional.
	 * FAIL LOW: let the raw better-sqlite3 exception (e.g. SqliteError with
	 * .code like 'SQLITE_CONSTRAINT_UNIQUE', 'SQLITE_BUSY', etc.) propagate
	 * unmodified all the way up to whoever calls your service. Do not catch it
	 * here, do not wrap it, do not translate it into a custom error class, and
	 * do not build a success/failure envelope at this layer — that responsibility
	 * belongs to the caller (IPC handler / controller / route), not the service.
	 *
	 * -----------------------------------------------------------------------
	 * 1) SINGLE QUERIES — get the shared connection via getDb(), prepare, run.
	 * -----------------------------------------------------------------------
	 *
	 *   import { getDb } from 'src/backend/database/database';
	 *
	 *   export function getUserById(id: number) {
	 *     // .get() -> single row | undefined
	 *     return getDb()
	 *       .prepare('SELECT * FROM users WHERE id = ?')
	 *       .get(id);
	 *   }
	 *
	 *   export function listUsers() {
	 *     // .all() -> array of rows
	 *     return getDb()
	 *       .prepare('SELECT * FROM users ORDER BY created_at DESC')
	 *       .all();
	 *   }
	 *
	 *   export function createUser(name: string, email: string) {
	 *     // .run() -> { changes, lastInsertRowid }
	 *     return getDb()
	 *       .prepare('INSERT INTO users (name, email) VALUES (?, ?)')
	 *       .run(name, email);
	 *   }
	 *
	 *   Nothing above is wrapped in try/catch. If the INSERT violates a UNIQUE
	 *   constraint, the raw SqliteError just throws out of createUser() as-is.
	 *   Let it. The caller decides what a constraint violation means to them.
	 *
	 * -----------------------------------------------------------------------
	 * 2) TRANSACTIONS — use withTransaction(), not manual BEGIN/COMMIT.
	 * -----------------------------------------------------------------------
	 *
	 * better-sqlite3 transactions are SYNCHRONOUS. Never put `await` or async
	 * work inside the callback — do all the async/IO/network stuff BEFORE you
	 * call withTransaction, then pass it only plain, synchronous DB calls.
	 *
	 *   import { withTransaction } from 'src/backend/database/database';
	 *
	 *   export function transferFunds(fromId: number, toId: number, amount: number) {
	 *     return withTransaction((db) => {
	 *       db.prepare('UPDATE accounts SET balance = balance - ? WHERE id = ?')
	 *         .run(amount, fromId);
	 *
	 *       db.prepare('UPDATE accounts SET balance = balance + ? WHERE id = ?')
	 *         .run(amount, toId);
	 *
	 *       // Whatever you return here is returned by transferFunds().
	 *       return db.prepare('SELECT * FROM accounts WHERE id = ?').get(fromId);
	 *     });
	 *   }
	 *
	 * How rollback works here: withTransaction wraps your callback in
	 * db.transaction(fn), which is better-sqlite3's native transaction helper.
	 * If ANY statement inside the callback throws (constraint violation, typo
	 * in SQL, whatever), better-sqlite3 automatically rolls back the whole
	 * transaction and then re-throws the original error out of withTransaction.
	 * You do not need — and should not add — your own try/catch/rollback logic
	 * around this. Just write the statements as if nothing can go wrong, and
	 * if something does, the exception surfaces to your caller untouched.
	 *
	 * -----------------------------------------------------------------------
	 * 3) WHAT YOU SHOULD *NOT* DO IN A SERVICE FUNCTION
	 * -----------------------------------------------------------------------
	 *
	 *   // ❌ Don't do this:
	 *   export function badExample(id: number) {
	 *     try {
	 *       return getDb().prepare('SELECT * FROM users WHERE id = ?').get(id);
	 *     } catch (err) {
	 *       return { success: false, error: 'Failed to fetch user' }; // NO
	 *     }
	 *   }
	 *
	 *   // ✅ Do this instead — no try/catch, no envelope, just the call:
	 *   export function goodExample(id: number) {
	 *     return getDb().prepare('SELECT * FROM users WHERE id = ?').get(id);
	 *   }
	 *
	 * If a query or transaction fails, the exception bubbling up IS the
	 * contract. Let the layer above (IPC handler, controller, etc.) decide
	 * how to log it, map it to a user-facing message, or retry it.
	 * =============================================================================
	 */