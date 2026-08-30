/**
 * @file src/backend/services/DatabaseService/types.ts
 *
 * @description
 * Public contract for DatabaseService.
 *
 * This file contains only the API surface exposed
 * to the renderer process.
 *
 * No implementation details belong here.
 */


/**
 * Database statistics returned by SQLite diagnostics.
 */
export interface DatabaseStats {

    fileSizeInBytes: number;

    walSizeInBytes: number;

    pageSize: number;

    pageCount: number;

    freelistCount: number;

    journalMode: string;

    synchronous: number;
}


/**
 * DatabaseService frontend API contract.
 *
 * Methods here become:
 *
 * window.api.DatabaseService.<method>()
 */
export interface DatabaseServiceAPI {
    /**
     * Returns SQLite database statistics.
     */
    getStats(): DatabaseStats;
    /**
     * Runs SQLite integrity verification.
     */
    integrityCheck(): boolean;
    /**
     * Flushes WAL contents into the database file.
     */
    checkpoint(): void;
    /**
     * Rebuilds database storage.
     */
    vacuum(): void;
    /**
     * Runs SQLite optimization routines.
     */
    optimize(): void;
	//!!!
	backup(destinationPath: string): Promise<void>;
    restore(sourcePath: string): Promise<void>;

}