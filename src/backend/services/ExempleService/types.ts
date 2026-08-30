/**
 * @file src/backend/service/ExempleService/types.ts
 * @author cstxrm
 *
 * @description
 * Public contracts used by ExempleService.
 *
 * Every service must expose its public API contract here.
 */


/**
 * Example response returned by helloWorld.
 */
export interface ExempleResponse {
    message: string;
    value: number;
}


/**
 * Public ExempleService API contract.
 *
 * This interface represents what the frontend is allowed
 * to call through Electron IPC.
 */
export interface ExempleServiceAPI {
    helloWorld(): ExempleResponse;
    addOnePlusOne(): number;
}