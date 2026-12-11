export const SCHEMA_VERSION = 4

export const migrateResume = (data: unknown): Record<string, unknown> | null => {
    if (typeof data !== "object" || data === null || Array.isArray(data)) return null
    if (!("schemaVersion" in data) || data.schemaVersion === SCHEMA_VERSION) return { ...data }
    return null
}
