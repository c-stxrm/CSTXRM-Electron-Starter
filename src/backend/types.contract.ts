/**
 * @file src/backend/types.contract.ts
 * @author cstxrm
 *
 * @description
 * Central TypeScript contract registry.
 *
 * Service-specific types stay isolated inside their service folder.
 * This file is the single registration point for public service contracts.
 *
 * - Runtime service names for API generation.
 * - Compile-time service contracts for TypeScript.
 *
 * !! No business logic exists here.
 */
import type {
    FileObjectServiceAPI,
} from "./services/FileObjectService/types";
import type {
    MutationServiceAPI,
} from "./services/MutationService/types";
import type { ExempleServiceAPI, ExempleResponse } from "./services/ExempleService/types";
import type { DatabaseServiceAPI, DatabaseStats } from "./services/DatabaseService/types";
import type {
    QueryServiceAPI,
    QueryParams,
    ViewQueryParams,
    QueryResult,
    FilterOperator,
    FilterCondition,
    JoinDefinition,
} from "./services/QueryService/types";
import type { DialogServiceAPI } from "./services/DialogService/types";
//activation service

import type { BackupRestoreServiceAPI } from "./services/BackupRestoreService/types";

// =============================================================================
// PUBLIC CONTRACT RE-EXPORTS
// =============================================================================

export type {
	FileObjectServiceAPI,
    ExempleServiceAPI,
    ExempleResponse,
    DatabaseServiceAPI,
    DatabaseStats,
    QueryServiceAPI,
    QueryParams,
    ViewQueryParams,
    QueryResult,
    FilterOperator,
    FilterCondition,
    JoinDefinition,
	DialogServiceAPI,
	BackupRestoreServiceAPI,
	MutationServiceAPI
};

// =============================================================================
// RUNTIME SERVICE REGISTRY
// =============================================================================

/**
 * Runtime list used by frontend API generation.
 *
 * Interfaces disappear after compilation, so service names
 * must exist as actual values.
 */
export const serviceNames = [
    "ExempleService",
    "DatabaseService",
    "EntityInteractionService",
    "QueryService",
    "DialogService",
    "MutationService",
	"BackupRestoreService",
    "FileObjectService",
	"ActivationService",
	"ActivationService",
] as const;

export type ServiceName = (typeof serviceNames)[number];

// =============================================================================
// TYPE SERVICE CONTRACTS
// =============================================================================

/**
 * Global service contract map.
 *
 * Consumed by frontend/api/api.loader.ts to generate a typed window.api object.
 */
export interface ServiceContracts {
    ExempleService: ExempleServiceAPI;
    DatabaseService: DatabaseServiceAPI;
    QueryService: QueryServiceAPI;
	BackupRestoreService: BackupRestoreServiceAPI;
    DialogService: DialogServiceAPI;
    MutationService: MutationServiceAPI;
    FileObjectService: FileObjectServiceAPI;
}