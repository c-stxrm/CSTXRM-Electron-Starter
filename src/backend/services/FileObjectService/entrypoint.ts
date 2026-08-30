/**
 * @file src/backend/services/FileObjectService/entrypoint.ts
 */


import {
    uploadObject,
    metadata,
    status,
    buffer,
    remove,
    runVacuum,
    verifyHash,
} from "./fileObject.service";


export default {

    putObject: uploadObject,

    getMetadata:
        metadata,

    getStatus:
        status,

    getBuffer:
        buffer,

    deleteObject:
        remove,

    vacuum:
        runVacuum,

    verifyHash,
};