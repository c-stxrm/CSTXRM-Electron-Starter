/**
 * @file src/backend/service/MutationService/entrypoint.ts
 * @author cstxrm
 *
 * @description
 * Public entrypoint for MutationService.
 *
 * !! Voluntarily monolithic !!
 *
 * Internal mutation logic lives in:
 *
 * ^ /MutationService/mutation.service.ts
 *
 * This file is the public contract bridge between the backend service layer
 * and the Electron IPC auto-discovery system.
 *
 * Only exported methods from the default object are exposed to the frontend.
 */

import {
    createRecords,
    updateRecords,
    deleteRecords,
} from "./mutation.service";

import type {
    MutationResult,
    CreateParams,
    UpdateParams,
    DeleteParams,
} from "./types";


/**
 * Creates one or many records inside a physical database table.
 */
const create = <T = Record<string, unknown>>(
    tableName: string,
    params: CreateParams
): MutationResult<T> => {
    return createRecords<T>(tableName, params);
};


/**
 * Updates records matching supplied filters.
 */
const update = <T = Record<string, unknown>>(
    tableName: string,
    params: UpdateParams
): MutationResult<T> => {
    return updateRecords<T>(tableName, params);
};


/**
 * Deletes records matching supplied filters.
 */
const remove = <T = Record<string, unknown>>(
    tableName: string,
    params: DeleteParams
): MutationResult<T> => {
    return deleteRecords<T>(tableName, params);
};


/**
 * Public service API.
 *
 * !! The IPC auto-discovery system only reads this object.
 *
 * Types are defined separately in:
 *
 * ^ /MutationService/types.ts
 */
export default {
    create,
    update,
    remove,
};