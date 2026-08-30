/**
 * @file src/backend/service/QueryService/query.service.ts
 * @author cstxrm
 *
 * @description
 * Internal implementation logic for QueryService.
 * Executes dynamic reflection queries via queryBuilder and better-sqlite3 driver.
 *
 * !! FAIL LOW PRINCIPLE !!
 * No try/catch wrapping or error mutation at this layer. Let raw SqliteError
 * exceptions bubble straight to IPC handlers/callers.
 */

import { getDb } from "../../database/database";
import { buildAndExecuteQuery } from "../../shared/queryBuilder";
import type { QueryParams, QueryResult, ViewQueryParams } from "./types";

/**
 * Executes dynamic query, filtering, sorting, and pagination against a physical database table.
 * Supports ad-hoc dynamic joins when explicitly provided.
 */
export function queryTable<T = Record<string, unknown>>(
    tableName: string,
    params: QueryParams = {}
): QueryResult<T> {
    const db = getDb();
    return buildAndExecuteQuery<T>(db, tableName, params);
}

/**
 * Executes dynamic query, filtering, sorting, and pagination against a database VIEW.
 * Disallows runtime join parameters to preserve clean database-level view separation.
 */
export function queryView<T = Record<string, unknown>>(
    viewName: string,
    params: ViewQueryParams = {}
): QueryResult<T> {
    const db = getDb();
    return buildAndExecuteQuery<T>(db, viewName, {
        ...params,
        joins: undefined,
    });
}