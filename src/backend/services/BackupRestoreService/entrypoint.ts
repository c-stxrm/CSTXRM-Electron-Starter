/**
 * @file src/backend/services/BackupRestoreService/entrypoint.ts
 * @author c-stxrm
 *
 * @description
 * Minimal backup and restore service for the local object store.
 *
 * The service is intentionally thin.
 *
 * Object-store filesystem operations are owned entirely by:
 *
 *     ../../store/storeBackup
 *
 * This service is responsible only for:
 *
 *     - Electron file-selection dialogs
 *     - forwarding backup requests
 *     - forwarding restore requests
 *     - exposing the public IPC contract
 *
 * It does NOT:
 *
 *     - access SQLite
 *     - create database snapshots
 *     - create ZIP archives
 *     - enumerate objects
 *     - hash objects
 *     - validate objects
 *     - stage filesystem restores
 *     - maintain recovery journals
 *     - implement filesystem copy logic
 */

import {
	dialog,
	app,
} from "electron";

import {
	join,
} from "node:path";

import {
	backupObjectStore,
	restoreObjectStore,
	recoverObjectStoreRestore,
} from "../../store/storeBackup";

import type {
	BackupDestinationResult,
	BackupResult,
	BackupRestoreServiceAPI,
	RestoreArchiveSelectionResult,
	RestoreResult,
} from "./types";

// =============================================================================
// DIALOGUE PRIMITIVES
// =============================================================================

async function selectBackupDestination():
	Promise<BackupDestinationResult> {
	const result =
		await dialog.showSaveDialog({
			title:
				"Create Filesystem Backup",

			defaultPath:
				join(
					app.getPath("documents"),
					"LocalFileObjectStorage_Backup",
				),

			properties: [
				"createDirectory",
				"showOverwriteConfirmation",
			],
		});

	if (result.canceled) {
		return {
			cancelled: true,
		};
	}

	if (!result.filePath) {
		return {
			cancelled: true,
		};
	}

	return {
		cancelled: false,
		filePath:
			result.filePath,
	};
}


async function selectRestoreArchive():
	Promise<RestoreArchiveSelectionResult> {
	const result =
		await dialog.showOpenDialog({
			title:
				"Restore Filesystem Backup",

			defaultPath:
				app.getPath("documents"),

			properties: [
				"openDirectory",
			],
		});

	if (result.canceled) {
		return {
			cancelled: true,
		};
	}

	const filePath =
		result.filePaths[0];

	if (!filePath) {
		return {
			cancelled: true,
		};
	}

	return {
		cancelled: false,
		filePath,
	};
}

// =============================================================================
// BACKUP / RESTORE
// =============================================================================

async function createBackup(
	destinationArchive: string,
): Promise<BackupResult> {
	return backupObjectStore(
		destinationArchive,
	);
}


async function restoreBackup(
	archivePath: string,
): Promise<RestoreResult> {
	return restoreObjectStore(
		archivePath,
	);
}


// =============================================================================
// RECOVERY
// =============================================================================

async function recoverRestore(): Promise<void> {
	await recoverObjectStoreRestore();
}

// =============================================================================
// PUBLIC SERVICE API
// =============================================================================

const service: BackupRestoreServiceAPI = {
	createBackup,

	restoreBackup,

	selectBackupDestination,

	selectRestoreArchive,

	recoverRestore,
};

export default service;