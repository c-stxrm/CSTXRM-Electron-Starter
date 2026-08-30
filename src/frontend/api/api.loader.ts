/**
 * @file src/frontend/api/api.loader.ts
 * @author cstxrm
 *
 * @description
 * Frontend API loader.
 *
 * Responsibilities:
 *
 * - Define the typed frontend API surface.
 * - Resolve service contracts from backend/types.contract.ts.
 * - Provide a strongly typed wrapper over Electron IPC.
 *
 * Runtime communication is still handled by preload.ts.
 *
 * This file exists only to make the renderer aware of:
 *
 * window.api.<ServiceName>.<method>()
 *
 * without manually rewriting API definitions.
 * when adding a new service, follow the !! UPDATE HERE comments
 */
// !! UPDATE HERE
import type {
    ExempleServiceAPI,
    DatabaseServiceAPI,
    QueryServiceAPI,
    DialogServiceAPI,
    MutationServiceAPI,
	FileObjectServiceAPI,
	BackupRestoreServiceAPI,
} from "../../backend/types.contract";

// =============================================================================
// IPC BRIDGE TYPES
// =============================================================================


/**
 * Raw IPC invoker injected by preload.
 *
 * Kept intentionally small.
 * The renderer should never interact with ipcRenderer directly.
 */
type IPCInvoker = (
    service: string,
    method: string,
    args: unknown[]
) => Promise<unknown>;


// =============================================================================
// GENERIC SERVICE MAPPING
// =============================================================================


/**
 * Converts a service contract into an IPC callable proxy.
 *
 * Example:
 *
 * ExempleServiceAPI
 *
 * becomes:
 *
 * {
 *     helloWorld(): Promise<ExempleResponse>
 * }
 */
type IPCService<T> = {
    [K in keyof T]:
        T[K] extends (...args: infer Args) => infer Return
            ? (...args: Args) => Promise<Awaited<Return>>
            : never;
};


// =============================================================================
// APPLICATION API CONTRACT
// =============================================================================


/**
 * Global renderer API contract.
 *
 * Add services here by importing their API contract.
 *
 * The runtime implementation remains automatic.
 * !! uppdate here
 */
export interface FrontendAPI {

    ExempleService:
        IPCService<ExempleServiceAPI>;
    DatabaseService:
        IPCService<DatabaseServiceAPI>;
    QueryService:
        IPCService<QueryServiceAPI>;
    DialogService:
        IPCService<DialogServiceAPI>;
    MutationService:
        IPCService<MutationServiceAPI>;
	BackupRestoreService:
        IPCService<BackupRestoreServiceAPI>;
	FileObjectService:
        IPCService<FileObjectServiceAPI>;
}


// =============================================================================
// API FACTORY
// =============================================================================


/**
 * Creates a typed service proxy.
 *
 * This does not know anything about Electron.
 * It only knows how to forward calls.
 */
const createServiceProxy = <T extends object>(
    serviceName: string,
    invoke: IPCInvoker
): IPCService<T> => {

    return new Proxy(
        {},
        {
            get(_, methodName: string) {

                return (
                    ...args: unknown[]
                ) => invoke(
                    serviceName,
                    methodName,
                    args
                );
            },
        }
    ) as IPCService<T>;
};


/**
 * Creates the complete frontend API.
 *
 * This is called by preload.
 */
export const createAPI = (
    invoke: IPCInvoker
): FrontendAPI => {
    // !! UPDATE HERE
    return {
		BackupRestoreService:
            createServiceProxy<BackupRestoreServiceAPI>(
                "BackupRestoreService",
                invoke
            ),
        ExempleService:
            createServiceProxy<ExempleServiceAPI>(
                "ExempleService",
                invoke
            ),

        DatabaseService:
            createServiceProxy<DatabaseServiceAPI>(
                "DatabaseService",
                invoke
            ),

        QueryService:
            createServiceProxy<QueryServiceAPI>(
                "QueryService",
                invoke
            ),
		MutationService:
            createServiceProxy<MutationServiceAPI>(
                "MutationService",
                invoke
            ),
		FileObjectService:
            createServiceProxy<FileObjectServiceAPI>(
                "FileObjectService",
                invoke
            ),
		DialogService:
            createServiceProxy<DialogServiceAPI>(
                "DialogService",
                invoke
            ),
    };
};