/**
 * @file src/backend/service/QueryService/entrypoint.ts
 * @author cstxrm
 *
 * @description
 * Public service entrypoint for QueryService.
 * Public contract bridge between the backend service layer and Electron IPC auto-discovery.
 *
 * Only exported methods from the default object are exposed to the frontend.
 */

import type { QueryParams, QueryResult, ViewQueryParams } from "./types";
import * as queryService from "./query.service";

/**
 * Public table query API exposed to IPC.
 */
const queryTable = <T = Record<string, unknown>>(
    tableName: string,
    params?: QueryParams
): QueryResult<T> => {
    return queryService.queryTable<T>(tableName, params);
};

/**
 * Public view query API exposed to IPC.
 */
const queryView = <T = Record<string, unknown>>(
    viewName: string,
    params?: ViewQueryParams
): QueryResult<T> => {
    return queryService.queryView<T>(viewName, params);
};

/**
 * Public QueryService API object read by Electron IPC auto-discovery.
 */
export default {
    queryTable,
    queryView,
};