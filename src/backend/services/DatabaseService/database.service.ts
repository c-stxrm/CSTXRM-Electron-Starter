/**
 * @file src/backend/services/DatabaseService/database.service.ts
 */

import {
    getDetailedDatabaseStats,
    checkDatabaseIntegrity,
    checkpointDatabase,
    vacuumDatabase,
    optimizeDatabase,
    backupDatabase,
    restoreDatabase
} from "../../database/database";

export function getStats() {
    return getDetailedDatabaseStats();
}

export function integrityCheck(): boolean {
    return checkDatabaseIntegrity();
}

export function checkpoint(): void {
    checkpointDatabase();
}

export function vacuum(): void {
    vacuumDatabase();
}

export function optimize(): void {
    optimizeDatabase();
}

export async function backup(destinationPath: string): Promise<void> {
    return backupDatabase(destinationPath);
}

// FIX: Declare as 'async' to satisfy the Promise<void> return type
export async function restore(sourcePath: string): Promise<void> {
    restoreDatabase(sourcePath);
}