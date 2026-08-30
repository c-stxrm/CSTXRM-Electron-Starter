/**
 * @file src/backend/services/BackupRestoreService/types.ts
 * @author c-stxrm
 *
 * @description
 * Public contracts used by BackupRestoreService.
 *
 * The service exposes filesystem backup and restore for the local
 * object store while preserving the existing Electron IPC contract.
 */

/**
 * Result returned after successfully creating an object-store backup.
 */
export interface BackupResult {
	archivePath: string;
	objectCount: number;
	totalBytes: number;
	databaseHash: string;
}

/**
 * Result returned after successfully restoring an object-store backup.
 */
export interface RestoreResult {
	objectCount: number;
	totalBytes: number;
	databaseHash: string;
}

/**
 * Result returned by the backup destination dialogue.
 */
export interface BackupDestinationResult {
	cancelled: boolean;
	filePath?: string;
}

/**
 * Result returned by the restore archive dialogue.
 */
export interface RestoreArchiveSelectionResult {
	cancelled: boolean;
	filePath?: string;
}

/**
 * Public BackupRestoreService API contract.
 *
 * This interface represents what the frontend is allowed
 * to call through Electron IPC.
 */
export interface BackupRestoreServiceAPI {
	createBackup(
		destinationArchive: string,
	): Promise<BackupResult>;

	restoreBackup(
		archivePath: string,
	): Promise<RestoreResult>;

	selectBackupDestination(): Promise<BackupDestinationResult>;

	selectRestoreArchive(): Promise<RestoreArchiveSelectionResult>;

	recoverRestore(): Promise<void>;
}