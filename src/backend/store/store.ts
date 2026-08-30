/**
 * @file src/backend/store/store.ts
 * @author cstxrm
 * @description 
 * A local object store for Electron with a clean 1:1 ownership model.
 * - Single source of truth: All metadata resides strictly in SQLite.
 * - Sharded disk tree: S3-style `/ab/cd/uuid` directory structure.
 * - Hard delete only: One file, one record, one owner.
 */

import { app } from 'electron';
import * as fs from 'fs';
import * as path from 'path';
import * as crypto from 'crypto';
import { getDb } from '../database/database'; // Adjust path if needed

// =============================================================================
// CONFIGURATION & SETUP
// =============================================================================

let storageDirectory: string;

/**
 * Initializes the storage directory. Call after Electron's `app.whenReady()`.
 */
export function initObjectStore(): void {
    const userDataPath = app.getPath('userData');
    storageDirectory = path.join(userDataPath, 'LocalFileObjectStorage');
    
    if (!fs.existsSync(storageDirectory)) {
        fs.mkdirSync(storageDirectory, { recursive: true, mode: 0o700 });
    }
}

/**
 * Generates an S3-style sharded path (`/ab/cd/uuid`) to prevent directory bloat.
 */
function getSafeFilePath(id: string): string {
    if (!storageDirectory) throw new Error('Store not initialized. Call initObjectStore() first.');
    if (!/^[a-zA-Z0-9_-]+$/.test(id)) {
        throw new Error('Security Error: Invalid object ID format.');
    }
    
    const shard1 = id.slice(0, 2);
    const shard2 = id.slice(2, 4);
    
    return path.join(storageDirectory, shard1, shard2, id);
}

// =============================================================================
// TYPES
// =============================================================================

export type ObjectStatus = 'healthy' | 'missing' | 'corrupted' | 'not_found';

export interface PutObjectOptions {
    originalName: string;
    mimeType: string;
    buffer: Buffer;
    metadata?: Record<string, unknown>;
}

export interface FileObjectRecord {
    id: string;
    original_name: string;
    mime_type: string;
    size_bytes: number;
    hash: string;
    metadata: string | null;
    created_at: number;
}

export interface DeleteResult {
    deleted: boolean;
}

export interface VacuumOptions {
    verifyHashes?: boolean; // Set to true for deep disk integrity checks
}

export interface VacuumResult {
    orphanedFilesRemoved: number;
    missingFilesCount: number;
    corruptedFilesCount: number;
}

// =============================================================================
// CORE STORAGE OPERATIONS
// =============================================================================

/**
 * Stores a file object. Every upload creates a new immutable object and DB row.
 */
export async function putObject({ buffer, originalName, mimeType, metadata }: PutObjectOptions): Promise<FileObjectRecord> {
    const hash = crypto.createHash('sha256').update(buffer).digest('hex');
    const id = crypto.randomUUID();
    const finalPath = getSafeFilePath(id);
    const tempPath = `${finalPath}.tmp`;
    const size = buffer.length;

    await fs.promises.mkdir(path.dirname(finalPath), { recursive: true });
    await fs.promises.writeFile(tempPath, buffer, { mode: 0o600 });
    await fs.promises.rename(tempPath, finalPath);

    const metaString = metadata ? JSON.stringify(metadata) : null;

    getDb().prepare(`
        INSERT INTO file_objects (id, original_name, mime_type, size_bytes, hash, metadata)
        VALUES (?, ?, ?, ?, ?, ?)
    `).run(id, originalName, mimeType, size, hash, metaString);

    const created = getObjectMetadata(id);
    if (!created) throw new Error('Failed to retrieve newly created object metadata');
    return created;
}

/**
 * Retrieves metadata for an object.
 */
export function getObjectMetadata(id: string): FileObjectRecord | undefined {
    return getDb()
        .prepare('SELECT * FROM file_objects WHERE id = ?')
        .get(id) as FileObjectRecord | undefined;
}

/**
 * Checks physical existence and fast size integrity of an object.
 */
export async function getObjectStatus(id: string): Promise<ObjectStatus> {
    const record = getObjectMetadata(id);
    if (!record) return 'not_found';

    const filePath = getSafeFilePath(id);
    try {
        const stat = await fs.promises.stat(filePath);
        if (stat.size !== record.size_bytes) {
            return 'corrupted';
        }
        return 'healthy';
    } catch {
        return 'missing';
    }
}

/**
 * Performs a streaming SHA-256 hash verification against the DB record.
 */
export async function verifyObjectHash(id: string): Promise<boolean> {
    const record = getObjectMetadata(id);
    if (!record) return false;

    const filePath = getSafeFilePath(id);

    return new Promise((resolve) => {
        const hashStream = crypto.createHash('sha256');
        const fileStream = fs.createReadStream(filePath);

        fileStream.on('data', (chunk) => hashStream.update(chunk));
        fileStream.on('end', () => {
            const computedHash = hashStream.digest('hex');
            resolve(computedHash === record.hash);
        });
        fileStream.on('error', () => resolve(false));
    });
}

/**
 * Retrieves absolute disk path asynchronously with size sanity validation.
 */
export async function getObjectPath(id: string): Promise<string> {
    const record = getObjectMetadata(id);
    if (!record) throw new Error(`Object ${id} not found in database.`);

    const filePath = getSafeFilePath(id);

    try {
        const stat = await fs.promises.stat(filePath);
        if (stat.size !== record.size_bytes) {
            throw new Error(`Object corruption: File size mismatch for ${id}. Expected ${record.size_bytes} bytes, found ${stat.size} bytes.`);
        }
    } catch (err: unknown) {
        const error = err as NodeJS.ErrnoException;
        if (error.code === 'ENOENT') {
            throw new Error(`Object ${id} metadata exists but physical file is missing from disk.`);
        }
        throw err;
    }

    return filePath;
}

/**
 * Retrieves file content as a Buffer.
 */
export async function getObjectBuffer(id: string): Promise<Buffer> {
    const filePath = await getObjectPath(id);
    return fs.promises.readFile(filePath);
}

/**
 * Hard deletes an object: removes physical file and database row.
 */
export async function deleteObject(id: string): Promise<DeleteResult> {
    const record = getObjectMetadata(id);
    if (!record) {
        throw new Error(`Object ${id} not found`);
    }

    const filePath = getSafeFilePath(id);

    try {
        await fs.promises.unlink(filePath);
    } catch (err) {
        const error = err as NodeJS.ErrnoException;
        if (error.code !== 'ENOENT') {
            throw err;
        }
    }

    getDb()
        .prepare('DELETE FROM file_objects WHERE id = ?')
        .run(id);

    return { deleted: true };
}

// =============================================================================
// MAINTENANCE, VACUUM & BACKUP
// =============================================================================

async function getAllFilesOnDisk(dir: string): Promise<string[]> {
    const entries = await fs.promises.readdir(dir, { withFileTypes: true });
    const files: string[] = [];

    for (const entry of entries) {
        const fullPath = path.join(dir, entry.name);
        if (entry.isDirectory()) {
            files.push(...(await getAllFilesOnDisk(fullPath)));
        } else if (entry.isFile()) {
            files.push(fullPath);
        }
    }
    return files;
}

/**
 * Backs up entire storage directory asynchronously.
 */
export async function backupStorage(destinationDirectory: string): Promise<void> {
    if (!storageDirectory) throw new Error('Store not initialized.');
    
    await fs.promises.mkdir(destinationDirectory, { recursive: true });
    const backupTarget = path.join(destinationDirectory, 'LocalFileObjectStorage_Backup');
    
    await fs.promises.cp(storageDirectory, backupTarget, { recursive: true, force: true });
}

/**
 * Store Vacuum and Maintenance:
 * 1. Removes orphan files from disk that have no DB record.
 * 2. Identifies active DB records whose physical files are missing or corrupted.
 */
export async function vacuumStore(options: VacuumOptions = {}): Promise<VacuumResult> {
    const { verifyHashes = false } = options;

    if (!storageDirectory) throw new Error('Store not initialized.');

    let orphanedFilesRemoved = 0;
    let missingFilesCount = 0;
    let corruptedFilesCount = 0;

    // --- Step 1: Disk -> DB Check (Orphans) ---
    const allDiskFiles = await getAllFilesOnDisk(storageDirectory);
    const dbRecords = getDb()
        .prepare('SELECT id FROM file_objects')
        .all() as { id: string }[];

    const validIds = new Set(dbRecords.map(r => r.id));

    for (const fullPath of allDiskFiles) {
        const filename = path.basename(fullPath);
        const baseId = filename.replace('.tmp', '');

        if (!validIds.has(baseId)) {
            // eslint-disable-next-line @typescript-eslint/no-empty-function
            await fs.promises.unlink(fullPath).catch(() => {});
            orphanedFilesRemoved++;
        }
    }

    // --- Step 2: DB -> Disk Check (Missing or corrupted files) ---
    const activeRecords = getDb()
        .prepare('SELECT * FROM file_objects')
        .all() as FileObjectRecord[];

    for (const record of activeRecords) {
        const expectedPath = getSafeFilePath(record.id);
        try {
            const stat = await fs.promises.stat(expectedPath);
            if (stat.size !== record.size_bytes) {
                console.warn(`[Store Vacuum] File size mismatch for record: ${record.id}`);
                corruptedFilesCount++;
                continue;
            }

            // Optional deep verification via streaming hash check
            if (verifyHashes) {
                const isValid = await verifyObjectHash(record.id);
                if (!isValid) {
                    console.warn(`[Store Vacuum] SHA-256 hash mismatch for record: ${record.id}`);
                    corruptedFilesCount++;
                }
            }
        } catch {
            console.warn(`[Store Vacuum] Missing physical file for record: ${record.id}`);
            missingFilesCount++;
        }
    }

    return {
        orphanedFilesRemoved,
        missingFilesCount,
        corruptedFilesCount
    };
}