/**
 * @file src/backend/service/MutationService/types.ts
 * @author cstxrm
 *
 * @description
 * Public contracts used by MutationService.
 *
 * Every service must expose its public API contract here.
 */

import type {
    FilterCondition,
} from "../QueryService/types";


/**
 * Parameters used when creating records.
 */
export interface CreateParams {
    data: Record<string, unknown> | Record<string, unknown>[];
    returning?: boolean;
}


/**
 * Parameters used when updating records.
 */
export interface UpdateParams {
    data: Record<string, unknown>;
    filters: Record<string, unknown> | FilterCondition[];
    returning?: boolean;
    allowUnfiltered?: boolean;
}


/**
 * Parameters used when deleting records.
 */
export interface DeleteParams {
    filters: Record<string, unknown> | FilterCondition[];
    returning?: boolean;
    allowUnfiltered?: boolean;
}


/**
 * Generic mutation response.
 */
export interface MutationResult<T = Record<string, unknown>> {
    items: T[];
    changes: number;
    lastInsertRowid?: number | bigint;
}


/**
 * Public MutationService API contract.
 *
 * This interface represents what the frontend is allowed
 * to call through Electron IPC.
 */
export interface MutationServiceAPI {

    create<T = Record<string, unknown>>(
        tableName: string,
        params: CreateParams
    ): MutationResult<T>;


    update<T = Record<string, unknown>>(
        tableName: string,
        params: UpdateParams
    ): MutationResult<T>;


    remove<T = Record<string, unknown>>(
        tableName: string,
        params: DeleteParams
    ): MutationResult<T>;

}