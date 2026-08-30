/**
 * @file src/backend/service/ExempleService/entrypoint.ts
 * @author cstxrm
 *
 * @description
 * Example service entrypoint to set the standard for all services.
 *
 * !! Voluntarily monolithic !!
 *
 * Real implementations are expected to share logic and structure across:
 *
 * ^ /ExempleService/smth.service.ts
 *
 * then expose only the required public methods through:
 *
 * ^ /ExempleService/entrypoint.ts
 *
 * This file is the public contract bridge between the backend service layer
 * and the Electron IPC auto-discovery system.
 *
 * Only exported methods from the default object are exposed to the frontend.
 */

//!! allways like this
import type {
    ExempleResponse,
} from "./types";


/**
 * Simple hello world example.
 *
 * Demonstrates a service method exposed through IPC
 * while keeping its return contract centralized.
 */
const helloWorld = (): ExempleResponse => {
    return {
        message: "Hello from ExempleService 👋",
        value: 2,
    };
};
/**
 * Useless mathematical masterpiece.
 *
 * Exists only to validate service discovery,
 * IPC transport and type contracts.
 */
const addOnePlusOne = (): number => {
    return 1 + 1;
};


/**
 * Public service API.
 *
 * !! The IPC auto-discovery system only reads this object.
 *
 * Types are defined separately in:
 *
 * ^ /ExempleService/types.ts
 */
export default {
    helloWorld,
    addOnePlusOne,
};