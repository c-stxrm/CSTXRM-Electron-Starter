/**
 * @file src/backend/services/FileObjectService/types.ts
 */

import type {
    FileObjectRecord,
    ObjectStatus,
    PutObjectOptions,
    DeleteResult,
    VacuumOptions,
    VacuumResult,
} from "../../store/store";


export interface UploadObjectInput {
    originalName: string;
    mimeType: string;

    /**
     * Electron IPC cannot transport Buffer directly safely.
     * Renderer sends Uint8Array.
     */
    data: Uint8Array;

    metadata?: Record<string, unknown>;
}


export interface FileObjectServiceAPI {

    putObject(
        input: UploadObjectInput
    ): Promise<FileObjectRecord>;


    getMetadata(
        id: string
    ): FileObjectRecord | undefined;


    getStatus(
        id: string
    ): Promise<ObjectStatus>;


    getBuffer(
        id: string
    ): Promise<Uint8Array>;


    deleteObject(
        id: string
    ): Promise<DeleteResult>;


    vacuum(
        options?: VacuumOptions
    ): Promise<VacuumResult>;


    verifyHash(
        id: string
    ): Promise<boolean>;
}