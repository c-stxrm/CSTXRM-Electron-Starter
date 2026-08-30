/**
 * @file src/backend/services/DatabaseService/entrypoint.ts
 *
 * @description
 * Public IPC surface.
 *
 * Only exported methods here become:
 *
 * window.api.DatabaseService.<method>()
 */

import {
    getStats,
    integrityCheck,
    checkpoint,
    vacuum,
    optimize,
	backup,
    restore
} from "./database.service";


export default {
    getStats,
    integrityCheck,
    checkpoint,
    vacuum,
    optimize,
	backup,
    restore
};