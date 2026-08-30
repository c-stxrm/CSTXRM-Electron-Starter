/**
 * @file src/backend/service/QueryService/types.ts
 * @author cstxrm
 *
 * @description
 * Public contracts and parameter types for QueryService exposed via IPC.
 */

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
    on: string;
    alias?: string;
    selectColumns?: string[];
}

export interface QueryParams {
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

/**
 * Parameters for querying pre-joined database views.
 * Explicitly omits dynamic joins to enforce view encapsulation.
 */
export type ViewQueryParams = Omit<QueryParams, "joins">;

export interface QueryResult<T = Record<string, unknown>> {
    items: T[];
    total: number;
    page: number;
    pageSize: number;
    totalPages: number;
}

/**
 * Public QueryService API contract for Electron IPC auto-discovery.
 */
export interface QueryServiceAPI {
    queryTable<T = Record<string, unknown>>(
        tableName: string,
        params?: QueryParams
    ): QueryResult<T>;

    queryView<T = Record<string, unknown>>(
        viewName: string,
        params?: ViewQueryParams
    ): QueryResult<T>;
}