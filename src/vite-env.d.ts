/**
 * @file src/vite-env.d.ts
 * @author cstxrm
 *
 * @description
 * Vite ambient type declarations.
 *
 * Allows TypeScript to understand Vite features such as:
 *
 * - CSS imports
 * - Asset imports
 * - import.meta.env
 *
 * Also declares Electron renderer globals injected by preload.ts.
 */

/// <reference types="vite/client" />


import type {
    FrontendAPI,
} from "./frontend/api/api.loader";


declare global {

    interface Window {
        /**
         * Secure Electron API exposed by preload.ts.
         *
         * Runtime source:
         * contextBridge.exposeInMainWorld("api", ...)
         */
        api: FrontendAPI;
    }

}


export {};