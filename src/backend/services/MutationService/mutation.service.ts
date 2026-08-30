/**
 * @file src/backend/service/MutationService/mutation.service.ts
 * @author cstxrm
 *
 * @description
 * Internal implementation logic for MutationService.
 * Executes dynamic create/update/delete operations via mutationBuilder and better-sqlite3 driver.
 *
 * !! FAIL LOW PRINCIPLE !!
 * No try/catch wrapping or error mutation at this layer. Let raw SqliteError
 * exceptions (and mutationBuilder's unfiltered-write guards) bubble straight
 * to IPC handlers/callers.
 */

import { getDb } from "../../database/database";
import {
    buildAndExecuteInsert,
    buildAndExecuteUpdate,
    buildAndExecuteDelete,
} from "../../shared/mutationBuilder";
import type { CreateParams, UpdateParams, DeleteParams, MutationResult } from "./types";

/**
 * Inserts one or many rows into a physical database table.
 * Batched inserts (array `data`) run inside a single transaction.
 */
export function createRecords<T = Record<string, unknown>>(
    tableName: string,
    params: CreateParams
): MutationResult<T> {
    const db = getDb();
    return buildAndExecuteInsert<T>(db, tableName, params);
}

/**
 * Updates rows in a physical database table matching the supplied filters.
 * Refuses to run unfiltered unless `allowUnfiltered` is explicitly set.
 */
export function updateRecords<T = Record<string, unknown>>(
    tableName: string,
    params: UpdateParams
): MutationResult<T> {
    const db = getDb();
    return buildAndExecuteUpdate<T>(db, tableName, params);
}

/**
 * Deletes rows from a physical database table matching the supplied filters.
 * Refuses to run unfiltered unless `allowUnfiltered` is explicitly set.
 */
export function deleteRecords<T = Record<string, unknown>>(
    tableName: string,
    params: DeleteParams
): MutationResult<T> {
    const db = getDb();
    return buildAndExecuteDelete<T>(db, tableName, params);
}