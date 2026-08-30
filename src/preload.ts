/**
 * @file src/preload.ts
 * @author cstxrm
 *
 * @description
 * Electron renderer bridge.
 *
 * Responsibilities:
 *
 * - Expose a safe frontend API through contextBridge.
 * - Automatically generate service methods discovered by main process.
 *
 * Backend service contract:
 *
 * src/backend/services/<ServiceName>/entrypoint.ts
 *
 * exported methods become:
 *
 * window.api.<ServiceName>.<method>(...args)
 *
 * No manual preload edits are required when adding services.
 */

import { contextBridge, ipcRenderer } from "electron";


// =============================================================================
// SERVICE API GENERATION
// =============================================================================

/**
 * Shape received from the main process.
 *
 * Example:
 *
 * {
 *     UserService: ["createUser", "deleteUser"],
 *     ProductService: ["addStock"]
 * }
 */
type ServiceMap = Record<string, string[]>;


/**
 * Generates a dynamic frontend API proxy.
 *
 * Each generated method forwards calls to the main process dispatcher.
 */
const createServiceProxy = (services: ServiceMap): Record<string, unknown> => {
    const api: Record<string, unknown> = {};

    for (const [serviceName, methods] of Object.entries(services)) {
        api[serviceName] = {};

        for (const methodName of methods) {
            (api[serviceName] as Record<string, unknown>)[methodName] =
                (...args: unknown[]) =>
                    ipcRenderer.invoke(
                        "__service__",
                        serviceName,
                        methodName,
                        args
                    );
        }
    }

    return api;
};

// =============================================================================
// WINDOW CONTROLS
// =============================================================================

contextBridge.exposeInMainWorld("windowControls", {
    minimize: () => ipcRenderer.send("window-minimize"),
    maximize: () => ipcRenderer.send("window-maximize"),
    close: () => ipcRenderer.send("window-close"),
});

// =============================================================================
// INITIALIZATION
// =============================================================================

/**
 * Main process exposes the service map.
 *
 * The renderer never knows about filesystem discovery.
 * It only receives the public service surface.
 */
const initializeAPI = async (): Promise<void> => {
    const services = await ipcRenderer.invoke(
        "__services__"
    ) as ServiceMap;

    contextBridge.exposeInMainWorld(
        "api",
        createServiceProxy(services)
    );
};


initializeAPI();