/**
 * @file src/backend/services/FileObjectService/fileObject.service.ts
 */


import {
    putObject as storePutObject,
    getObjectMetadata,
    getObjectBuffer,
    getObjectStatus,
    deleteObject,
    vacuumStore,
    verifyObjectHash,
} from "../../store/store";


import type {
    UploadObjectInput,
} from "./types";



export async function uploadObject(
    input: UploadObjectInput
) {
    return storePutObject({
        originalName: input.originalName,
        mimeType: input.mimeType,
        buffer: Buffer.from(input.data),
        metadata: input.metadata,
    });
}



export function metadata(
    id: string
) {
    return getObjectMetadata(id);
}



export async function status(
    id: string
) {
    return getObjectStatus(id);
}



export async function buffer(
    id: string
) {
    const data = await getObjectBuffer(id);

    return new Uint8Array(data);
}



export async function remove(
    id: string
) {
    return deleteObject(id);
}



export async function runVacuum(
    options?: Parameters<typeof vacuumStore>[0]
) {
    return vacuumStore(options);
}



export async function verifyHash(
    id: string
) {
    return verifyObjectHash(id);
}