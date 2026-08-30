/**
 * @file src/backend/services/index.ts
 * @author cstxrm
 *
 * @description
 * Automatic backend service registry.
 *
 * Discovers every service entrypoint.ts under:
 *
 * backend/services/<ServiceName>/entrypoint.ts
 *
 * Only default exports are exposed.
 */

const modules = import.meta.glob(
    "./*/entrypoint.ts",
    {
        eager: true,
        import: "default",
    }
);


export const services: Record<
    string,
    Record<string, (...args: unknown[]) => unknown>
> = {};


for (const [path, service] of Object.entries(modules)) {

    const serviceName =
        path
            .split("/")
            .at(-2);


    if (!serviceName) continue;


    services[serviceName] =
        service as Record<
            string,
            (...args: unknown[]) => unknown
        >;
}