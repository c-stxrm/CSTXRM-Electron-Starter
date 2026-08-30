/**
 * @file src/backend/shared/mutationBuilder.ts
 * @description Dynamic SQLite schema-aware mutation engine (Create, Update, Delete).
 * Companion module to queryBuilder.ts — shares the same schema reflection cache
 * and identifier-escaping rules so read and write paths stay consistent.
 * PRIVATE TO BACKEND SHARED LAYER. Do not export internal reflection types to public API.
 */

import type Database from "better-sqlite3";
import {
    escapeIdentifier,
    getTableMetadata,
    type FilterCondition,
    type FilterOperator,
} from "./queryBuilder";

// =============================================================================
// PUBLIC TYPES
// =============================================================================

export interface InternalCreateParams {
    data: Record<string, unknown> | Record<string, unknown>[];
    /** Fetch the created row(s) back via `RETURNING *`. Default true. */
    returning?: boolean;
}

export interface InternalUpdateParams {
    data: Record<string, unknown>;
    filters: Record<string, unknown> | FilterCondition[];
    /** Fetch the updated row(s) back via `RETURNING *`. Default true. */
    returning?: boolean;
    /** Required to run an UPDATE with zero WHERE conditions. Default false. */
    allowUnfiltered?: boolean;
}

export interface InternalDeleteParams {
    filters: Record<string, unknown> | FilterCondition[];
    /** Fetch the deleted row(s) back via `RETURNING *`. Default false. */
    returning?: boolean;
    /** Required to run a DELETE with zero WHERE conditions. Default false. */
    allowUnfiltered?: boolean;
}

export interface MutationResult<T> {
    items: T[];
    changes: number;
    lastInsertRowid?: number | bigint;
}

// =============================================================================
// 1. SHARED FILTER -> WHERE SQL COMPILER
// (mirrors the operator semantics from queryBuilder's filter section, so
// updates/deletes accept the exact same filter shape as reads)
// =============================================================================

function normalizeFilters(
    filters: Record<string, unknown> | FilterCondition[] | undefined
): FilterCondition[] {
    if (!filters) return [];
    if (Array.isArray(filters)) return filters;
    return Object.entries(filters).map(([col, val]) => {
        if (typeof val === "object" && val !== null && "operator" in val) {
            return { column: col, ...(val as { operator: FilterOperator; value?: unknown }) };
        }
        return { column: col, operator: "eq" as FilterOperator, value: val };
    });
}

function buildWhereFromFilters(
    tableName: string,
    validColumns: Set<string>,
    filters: FilterCondition[]
): { whereSql: string; params: unknown[] } {
    const clauses: string[] = [];
    const params: unknown[] = [];

    for (const f of filters) {
        const rawColName = f.column.includes(".") ? f.column.split(".")[1] : f.column;
        if (!f.column.includes(".") && !validColumns.has(rawColName)) {
            continue; // silently skip unknown columns, same as queryBuilder
        }

        const targetCol = f.column.includes(".")
            ? escapeIdentifier(f.column)
            : escapeIdentifier(`${tableName}.${f.column}`);

        switch (f.operator) {
            case "eq":
                if (f.value === null) {
                    clauses.push(`${targetCol} IS NULL`);
                } else {
                    clauses.push(`${targetCol} = ?`);
                    params.push(f.value);
                }
                break;
            case "neq":
                clauses.push(`${targetCol} != ?`);
                params.push(f.value);
                break;
            case "contains":
                clauses.push(`${targetCol} LIKE ?`);
                params.push(`%${f.value}%`);
                break;
            case "gt":
                clauses.push(`${targetCol} > ?`);
                params.push(f.value);
                break;
            case "gte":
                clauses.push(`${targetCol} >= ?`);
                params.push(f.value);
                break;
            case "lt":
                clauses.push(`${targetCol} < ?`);
                params.push(f.value);
                break;
            case "lte":
                clauses.push(`${targetCol} <= ?`);
                params.push(f.value);
                break;
            case "between":
                if (Array.isArray(f.value) && f.value.length === 2) {
                    clauses.push(`${targetCol} BETWEEN ? AND ?`);
                    params.push(f.value[0], f.value[1]);
                }
                break;
            case "in":
                if (Array.isArray(f.value) && f.value.length > 0) {
                    const placeholders = f.value.map(() => "?").join(",");
                    clauses.push(`${targetCol} IN (${placeholders})`);
                    params.push(...f.value);
                }
                break;
            case "isNull":
                clauses.push(`${targetCol} IS NULL`);
                break;
            case "isNotNull":
                clauses.push(`${targetCol} IS NOT NULL`);
                break;
        }
    }

    return {
        whereSql: clauses.length > 0 ? clauses.join(" AND ") : "1=1",
        params,
    };
}

// =============================================================================
// 2. CREATE
// =============================================================================

export function buildAndExecuteInsert<T>(
    db: Database.Database,
    tableName: string,
    params: InternalCreateParams
): MutationResult<T> {
    const meta = getTableMetadata(db, tableName);
    const rows = Array.isArray(params.data) ? params.data : [params.data];
    const returning = params.returning ?? true;

    if (rows.length === 0) {
        return { items: [], changes: 0 };
    }

    // Column set is the union of valid keys across all rows, so a batch insert
    // with sparse objects still works — omitted keys fall back to DEFAULT/NULL.
    const columnSet = new Set<string>();
    for (const row of rows) {
        for (const key of Object.keys(row)) {
            if (meta.validColumns.has(key)) {
                columnSet.add(key);
            }
        }
    }
    const columns = Array.from(columnSet);

    if (columns.length === 0) {
        throw new Error(`No valid columns supplied for insert into "${tableName}".`);
    }

    const primaryTableEscaped = escapeIdentifier(meta.tableName);
    const columnsSql = columns.map((c) => escapeIdentifier(c)).join(", ");
    const placeholders = columns.map(() => "?").join(", ");
    const returningSql = returning ? " RETURNING *" : "";

    const insertSql = `INSERT INTO ${primaryTableEscaped} (${columnsSql}) VALUES (${placeholders})${returningSql}`;
    const stmt = db.prepare(insertSql);

    const items: T[] = [];
    let changes = 0;
    let lastInsertRowid: number | bigint | undefined;

    const runOne = (row: Record<string, unknown>) => {
        const values = columns.map((c) => (c in row ? row[c] : null));
        if (returning) {
            const inserted = stmt.get(...values) as T | undefined;
            if (inserted) items.push(inserted);
            changes += 1;
        } else {
            const info = stmt.run(...values);
            changes += info.changes;
            lastInsertRowid = info.lastInsertRowid;
        }
    };

    if (rows.length === 1) {
        runOne(rows[0]);
    } else {
        // Wrap batch inserts in a transaction for atomicity + speed.
        const insertMany = db.transaction((rowsToInsert: Record<string, unknown>[]) => {
            for (const row of rowsToInsert) runOne(row);
        });
        insertMany(rows);
    }

    return { items, changes, lastInsertRowid };
}

// =============================================================================
// 3. UPDATE
// =============================================================================

export function buildAndExecuteUpdate<T>(
    db: Database.Database,
    tableName: string,
    params: InternalUpdateParams
): MutationResult<T> {
    const meta = getTableMetadata(db, tableName);
    const returning = params.returning ?? true;
    const allowUnfiltered = params.allowUnfiltered ?? false;

    const dataEntries = Object.entries(params.data).filter(([col]) => meta.validColumns.has(col));
    if (dataEntries.length === 0) {
        throw new Error(`No valid columns supplied for update on "${tableName}".`);
    }

    const filters = normalizeFilters(params.filters);
    const { whereSql, params: whereParams } = buildWhereFromFilters(
        meta.tableName,
        meta.validColumns,
        filters
    );

    // Safety guard: refuse a blanket UPDATE unless explicitly opted into.
    if (whereSql === "1=1" && !allowUnfiltered) {
        throw new Error(
            `Refusing to UPDATE all rows of "${tableName}" without filters. Pass allowUnfiltered: true to override.`
        );
    }

    const primaryTableEscaped = escapeIdentifier(meta.tableName);
    const setSql = dataEntries.map(([col]) => `${escapeIdentifier(col)} = ?`).join(", ");
    const setParams = dataEntries.map(([, val]) => val);
    const returningSql = returning ? " RETURNING *" : "";

    const updateSql = `UPDATE ${primaryTableEscaped} SET ${setSql} WHERE ${whereSql}${returningSql}`;
    const stmt = db.prepare(updateSql);
    const allParams = [...setParams, ...whereParams];

    if (returning) {
        const items = stmt.all(...allParams) as T[];
        return { items, changes: items.length };
    }

    const info = stmt.run(...allParams);
    return { items: [], changes: info.changes };
}

// =============================================================================
// 4. DELETE
// =============================================================================

export function buildAndExecuteDelete<T>(
    db: Database.Database,
    tableName: string,
    params: InternalDeleteParams
): MutationResult<T> {
    const meta = getTableMetadata(db, tableName);
    const returning = params.returning ?? false;
    const allowUnfiltered = params.allowUnfiltered ?? false;

    const filters = normalizeFilters(params.filters);
    const { whereSql, params: whereParams } = buildWhereFromFilters(
        meta.tableName,
        meta.validColumns,
        filters
    );

    // Safety guard: refuse a blanket DELETE unless explicitly opted into.
    if (whereSql === "1=1" && !allowUnfiltered) {
        throw new Error(
            `Refusing to DELETE all rows of "${tableName}" without filters. Pass allowUnfiltered: true to override.`
        );
    }

    const primaryTableEscaped = escapeIdentifier(meta.tableName);
    const returningSql = returning ? " RETURNING *" : "";
    const deleteSql = `DELETE FROM ${primaryTableEscaped} WHERE ${whereSql}${returningSql}`;
    const stmt = db.prepare(deleteSql);

    if (returning) {
        const items = stmt.all(...whereParams) as T[];
        return { items, changes: items.length };
    }

    const info = stmt.run(...whereParams);
    return { items: [], changes: info.changes };
}