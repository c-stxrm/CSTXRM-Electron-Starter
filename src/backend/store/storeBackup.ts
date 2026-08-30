/**
 * @file src/backend/store/storeBackup.ts
 * @author cstxrm
 *
 * @description
 * Minimal filesystem backup and restore for the local object store.
 *
 * The object store is a plain directory:
 *
 *     LocalFileObjectStorage/
 *
 * Backup:
 *
 *     LocalFileObjectStorage/
 *         -> filesystem copy
 *         -> <destination>/LocalFileObjectStorage/
 *
 * Restore:
 *
 *     <backup>/LocalFileObjectStorage/
 *         -> filesystem copy
 *         -> LocalFileObjectStorage/
 *
 * Intentionally excluded:
 *
 *     - SQLite access
 *     - database snapshots
 *     - database mutation
 *     - manifests
 *     - hashes
 *     - compression
 *     - ZIP archives
 *     - object enumeration
 *     - object validation
 *     - temporary staging
 *     - recovery journals
 *
 * The public service contract remains unchanged.
 */

import {
	cp,
	rm,
	stat,
} from "node:fs/promises";

import {
	app,
} from "electron";

import {
	join,
} from "node:path";

// =============================================================================
// CONSTANTS
// =============================================================================

const STORE_DIRECTORY_NAME =
	"LocalFileObjectStorage";

// =============================================================================
// TYPES
// =============================================================================

export interface ObjectStoreBackupResult {
	archivePath: string;
	objectCount: number;
	totalBytes: number;
	databaseHash: string;
}

export interface ObjectStoreRestoreResult {
	objectCount: number;
	totalBytes: number;
	databaseHash: string;
}

// =============================================================================
// PATHS
// =============================================================================

function getStorageDirectory(): string {
	return join(
		app.getPath("userData"),
		STORE_DIRECTORY_NAME,
	);
}

function getBackupStorageDirectory(
	backupDirectory: string,
): string {
	return join(
		backupDirectory,
		STORE_DIRECTORY_NAME,
	);
}

// =============================================================================
// HELPERS
// =============================================================================

async function exists(
	target: string,
): Promise<boolean> {
	try {
		await stat(target);

		return true;
	} catch {
		return false;
	}
}

// =============================================================================
// BACKUP
// =============================================================================

export async function backupObjectStore(
	destinationArchive: string,
): Promise<ObjectStoreBackupResult> {
	const source =
		getStorageDirectory();

	if (
		!(await exists(source))
	) {
		throw new Error(
			"Object store is not initialized.",
		);
	}

	if (
		await exists(destinationArchive)
	) {
		throw new Error(
			`Backup destination already exists: ${destinationArchive}`,
		);
	}

	const destination =
		getBackupStorageDirectory(
			destinationArchive,
		);

	/*
	 * That's it.
	 *
	 * Node performs the filesystem copy natively.
	 *
	 * No database.
	 * No hashing.
	 * No enumeration.
	 * No compression.
	 * No temporary directory.
	 * No custom copy implementation.
	 */
	await cp(
		source,
		destination,
		{
			recursive: true,
			errorOnExist: true,
			force: false,
		},
	);

	return {
		archivePath:
			destinationArchive,

		objectCount:
			0,

		totalBytes:
			0,

		databaseHash:
			"",
	};
}

// =============================================================================
// RESTORE
// =============================================================================

export async function restoreObjectStore(
	archivePath: string,
): Promise<ObjectStoreRestoreResult> {
	const source =
		getBackupStorageDirectory(
			archivePath,
		);

	if (
		!(await exists(source))
	) {
		throw new Error(
			"Backup object store does not exist.",
		);
	}

	const destination =
		getStorageDirectory();

	/*
	 * The store is completely replaced by the backup.
	 *
	 * No SQLite interaction.
	 * No metadata reconstruction.
	 * No hashes.
	 * No validation.
	 */
	await rm(
		destination,
		{
			recursive: true,
			force: true,
		},
	);

	await cp(
		source,
		destination,
		{
			recursive: true,
			errorOnExist: false,
			force: true,
		},
	);

	return {
		objectCount:
			0,

		totalBytes:
			0,

		databaseHash:
			"",
	};
}

// =============================================================================
// RECOVERY
// =============================================================================

export async function recoverObjectStoreRestore(): Promise<void> {
	/*
	 * No staged restore exists anymore.
	 *
	 * Therefore there is nothing to recover.
	 */
}