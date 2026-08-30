/**
 * @file src/backend/shared/queryBuilder.ts
 * @description Dynamic SQLite schema reflection & universal query engine.
 * PRIVATE TO BACKEND SHARED LAYER. Do not export internal reflection types to public API.
 */

import type Database from "better-sqlite3";

// =============================================================================
// INTERNAL TYPES & METADATA CONTRACTS (NON-PUBLIC)
// =============================================================================

interface ColumnInfo {
    cid: number;
    name: string;
    type: string;
    notnull: number;
    dflt_value: unknown;
    pk: number;
}

interface ColumnTypeClassification {
    text: string[];
    number: string[];
    boolean: string[];
    date: string[];
}

interface DiscoveredTableMeta {
    tableName: string;
    primaryKeyColumn: string | null;
    firstColumn: string;
    dateColumn: string | null;
    validColumns: Set<string>;
    columnTypes: ColumnTypeClassification;
    searchableColumns: string[];
}

export type FilterOperator =
    | "eq"
    | "neq"
    | "contains"
    | "gt"
    | "gte"
    | "lt"
    | "lte"
    | "between"
    | "in"
    | "isNull"
    | "isNotNull";

export interface FilterCondition {
    column: string;
    operator: FilterOperator;
    value?: unknown;
}

export interface JoinDefinition {
    type?: "INNER" | "LEFT";
    table: string;
    on: string; // e.g., "products.id = sales_items.product_id"
    alias?: string;
    selectColumns?: string[];
}

export interface InternalQueryParams {
    page?: number;
    pageSize?: number;
    search?: string;
    sortBy?: string;
    sortOrder?: "ASC" | "DESC";
    startDate?: string;
    endDate?: string;
    dateColumnOverride?: string;
    filters?: Record<string, unknown> | FilterCondition[];
    joins?: JoinDefinition[];
}

// =============================================================================
// 1. WEAKMAP DB CACHE & IDENTIFIER ESCAPING
// =============================================================================

const schemaCache = new WeakMap<Database.Database, Map<string, DiscoveredTableMeta>>();

function getCache(db: Database.Database): Map<string, DiscoveredTableMeta> {
    let cache = schemaCache.get(db);
    if (!cache) {
        cache = new Map<string, DiscoveredTableMeta>();
        schemaCache.set(db, cache);
    }
    return cache;
}

export function escapeIdentifier(identifier: string): string {
    if (identifier.includes(".")) {
        return identifier
            .split(".")
            .map((part) => `"${part.replace(/"/g, '""')}"`)
            .join(".");
    }
    return `"${identifier.replace(/"/g, '""')}"`;
}

// Ensure column is always qualified with a table prefix to prevent ambiguous column errors in JOINs
function qualifyColumn(tableName: string, colName: string): string {
    if (colName.includes(".")) {
        return escapeIdentifier(colName);
    }
    return escapeIdentifier(`${tableName}.${colName}`);
}

// =============================================================================
// 2. SCHEMA REFLECTION & AUTO-DISCOVERY
// =============================================================================

export function getTableMetadata(db: Database.Database, tableName: string): DiscoveredTableMeta {
    const cache = getCache(db);
    if (cache.has(tableName)) {
        // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
        return cache.get(tableName)!;
    }

    const tableExists = db
        .prepare("SELECT name FROM sqlite_master WHERE (type = 'table' OR type = 'view') AND name = ?")
        .get(tableName);

    if (!tableExists) {
        throw new Error(`Table or View "${tableName}" does not exist in SQLite database.`);
    }

    const columns = db
        .prepare(`PRAGMA table_info(${escapeIdentifier(tableName)})`)
        .all() as ColumnInfo[];

    if (!columns || columns.length === 0) {
        throw new Error(`Could not inspect schema for "${tableName}".`);
    }

    const validColumns = new Set<string>();
    const searchableColumns: string[] = [];
    let dateColumn: string | null = null;
    let primaryKeyColumn: string | null = null;
    const firstColumn = columns[0].name;

    const columnTypes: ColumnTypeClassification = {
        text: [],
        number: [],
        boolean: [],
        date: [],
    };

    for (const col of columns) {
        const colName = col.name;
        const rawType = col.type.toUpperCase();

        validColumns.add(colName);

        if (col.pk >= 1 && !primaryKeyColumn) {
            primaryKeyColumn = colName;
        }

        if (
            rawType.includes("INT") ||
            rawType.includes("REAL") ||
            rawType.includes("FLOAT") ||
            rawType.includes("DOUBLE") ||
            rawType.includes("DECIMAL") ||
            rawType.includes("NUMERIC")
        ) {
            columnTypes.number.push(colName);
        } else if (rawType.includes("BOOL")) {
            columnTypes.boolean.push(colName);
        } else if (
            rawType.includes("DATE") ||
            rawType.includes("TIME") ||
            colName === "created_at" ||
            colName === "updated_at"
        ) {
            columnTypes.date.push(colName);
            if (!dateColumn) dateColumn = colName;
        } else {
            columnTypes.text.push(colName);
            searchableColumns.push(colName);
        }
    }

    const meta: DiscoveredTableMeta = {
        tableName,
        primaryKeyColumn,
        firstColumn,
        dateColumn,
        validColumns,
        columnTypes,
        searchableColumns,
    };

    cache.set(tableName, meta);
    return meta;
}

// =============================================================================
// 3. CORE UNIVERSAL EXECUTION ENGINE
// =============================================================================

export function buildAndExecuteQuery<T>(
    db: Database.Database,
    tableName: string,
    params: InternalQueryParams = {}
): { items: T[]; total: number; page: number; pageSize: number; totalPages: number } {
    const meta = getTableMetadata(db, tableName);

    const page = Math.max(1, params.page ?? 1);
    const pageSize = Math.max(1, Math.min(params.pageSize ?? 20, 100));
    const offset = (page - 1) * pageSize;

    const whereClauses: string[] = ["1=1"];
    const sqlParams: unknown[] = [];

    // --- A. TEXT SEARCH ---
    if (params.search && params.search.trim() !== "" && meta.searchableColumns.length > 0) {
        const searchPattern = `%${params.search.trim()}%`;
        const searchConditions = meta.searchableColumns.map(
            (col) => `${qualifyColumn(meta.tableName, col)} LIKE ?`
        );
        whereClauses.push(`(${searchConditions.join(" OR ")})`);
        meta.searchableColumns.forEach(() => sqlParams.push(searchPattern));
    }

    // --- B. DATE RANGE INTERVALS ---
    const activeDateCol = params.dateColumnOverride || meta.dateColumn;
    if (activeDateCol) {
        const qualifiedDateCol = qualifyColumn(meta.tableName, activeDateCol);
        if (params.startDate) {
            const normalizedStart = params.startDate.includes(" ")
                ? params.startDate
                : `${params.startDate} 00:00:00`;
            whereClauses.push(`${qualifiedDateCol} >= ?`);
            sqlParams.push(normalizedStart);
        }
        if (params.endDate) {
            const normalizedEnd = params.endDate.includes(" ")
                ? params.endDate
                : `${params.endDate} 23:59:59`;
            whereClauses.push(`${qualifiedDateCol} <= ?`);
            sqlParams.push(normalizedEnd);
        }
    }

    // --- C. ADVANCED OPERATOR FILTERS ---
    if (params.filters) {
        const filterList: FilterCondition[] = Array.isArray(params.filters)
            ? params.filters
            : Object.entries(params.filters).map(([col, val]) => {
                  if (typeof val === "object" && val !== null && "operator" in val) {
                      return { column: col, ...(val as { operator: FilterOperator; value?: unknown }) };
                  }
                  return { column: col, operator: "eq", value: val };
              });

        for (const f of filterList) {
            const rawColName = f.column.includes(".") ? f.column.split(".")[1] : f.column;

            // Validate against metadata if targeting the main table/view
            if (!f.column.includes(".") && !meta.validColumns.has(rawColName)) {
                continue;
            }

            const targetCol = qualifyColumn(meta.tableName, f.column);

            switch (f.operator) {
                case "eq":
                    if (f.value === null) {
                        whereClauses.push(`${targetCol} IS NULL`);
                    } else {
                        whereClauses.push(`${targetCol} = ?`);
                        sqlParams.push(f.value);
                    }
                    break;
                case "neq":
                    whereClauses.push(`${targetCol} != ?`);
                    sqlParams.push(f.value);
                    break;
                case "contains":
                    whereClauses.push(`${targetCol} LIKE ?`);
                    sqlParams.push(`%${f.value}%`);
                    break;
                case "gt":
                    whereClauses.push(`${targetCol} > ?`);
                    sqlParams.push(f.value);
                    break;
                case "gte":
                    whereClauses.push(`${targetCol} >= ?`);
                    sqlParams.push(f.value);
                    break;
                case "lt":
                    whereClauses.push(`${targetCol} < ?`);
                    sqlParams.push(f.value);
                    break;
                case "lte":
                    whereClauses.push(`${targetCol} <= ?`);
                    sqlParams.push(f.value);
                    break;
                case "between":
                    if (Array.isArray(f.value) && f.value.length === 2) {
                        whereClauses.push(`${targetCol} BETWEEN ? AND ?`);
                        sqlParams.push(f.value[0], f.value[1]);
                    }
                    break;
                case "in":
                    if (Array.isArray(f.value) && f.value.length > 0) {
                        const placeholders = f.value.map(() => "?").join(",");
                        whereClauses.push(`${targetCol} IN (${placeholders})`);
                        sqlParams.push(...f.value);
                    }
                    break;
                case "isNull":
                    whereClauses.push(`${targetCol} IS NULL`);
                    break;
                case "isNotNull":
                    whereClauses.push(`${targetCol} IS NOT NULL`);
                    break;
            }
        }
    }

    // --- D. DYNAMIC RUNTIME JOINS (ONLY IF EXPLICITLY PASSED BY CALLER) ---
    const activeJoins = params.joins ?? [];
    const joinClauses: string[] = [];
    const extraSelectColumns: string[] = [];

    for (const j of activeJoins) {
        const joinType = j.type ?? "LEFT";
        const targetTable = escapeIdentifier(j.table);
        const aliasPart = j.alias ? ` AS ${escapeIdentifier(j.alias)}` : "";

        joinClauses.push(`${joinType} JOIN ${targetTable}${aliasPart} ON ${j.on}`);

        if (j.selectColumns) {
            extraSelectColumns.push(...j.selectColumns);
        }
    }

    const whereSql = whereClauses.join(" AND ");
    const joinSql = joinClauses.length > 0 ? ` ${joinClauses.join(" ")}` : "";
    const primaryTableEscaped = escapeIdentifier(meta.tableName);

    // --- E. IDENTIFIER FALLBACK RESOLUTION ---
    const primaryOrFallbackKey =
        meta.primaryKeyColumn ?? (meta.validColumns.has("id") ? "id" : meta.firstColumn);

    // --- F. COUNT QUERY ---
    const countExpression =
        activeJoins.length > 0
            ? `COUNT(DISTINCT ${primaryTableEscaped}.${escapeIdentifier(primaryOrFallbackKey)})`
            : `COUNT(*)`;

    const countSql = `SELECT ${countExpression} as count FROM ${primaryTableEscaped}${joinSql} WHERE ${whereSql}`;
    const totalRow = db.prepare(countSql).get(...sqlParams) as { count: number };
    const total = totalRow ? totalRow.count : 0;

    // --- G. SORTING ---
    let sortBy = params.sortBy;
    if (!sortBy) {
        if (activeDateCol) {
            sortBy = activeDateCol;
        } else {
            sortBy = primaryOrFallbackKey;
        }
    }

    const qualifiedSort = qualifyColumn(meta.tableName, sortBy);
    const sortOrder = params.sortOrder === "ASC" ? "ASC" : "DESC";

    // --- H. DATA SELECT QUERY ---
    const selectFields = [`${primaryTableEscaped}.*`, ...extraSelectColumns].join(", ");

    const itemsSql = `
        SELECT ${selectFields}
        FROM ${primaryTableEscaped}${joinSql}
        WHERE ${whereSql}
        ORDER BY ${qualifiedSort} ${sortOrder}
        LIMIT ? OFFSET ?
    `;

    const items = db.prepare(itemsSql).all(...sqlParams, pageSize, offset) as T[];

    return {
        items,
        total,
        page,
        pageSize,
        totalPages: Math.ceil(total / pageSize),
    };
}