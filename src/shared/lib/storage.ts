import type { Table } from "dexie"

const database = import("dexie").then(({ default: Dexie }) => {
    const db = new Dexie("rmLocalData")
    db.version(1).stores({ rmStorage: "" })
    return db
})

// Dexie refuses every call after one failed open until open() is called again.
const openTable = async (): Promise<Table<string | null, string>> => (await (await database).open()).table("rmStorage")

const storage = {
    getItem: async (name: string) => (await (await openTable()).get(name)) ?? null,
    setItem: async (name: string, value: string | null) => {
        await (await openTable()).put(value, name)
    },
    removeItem: async (name: string) => {
        await (await openTable()).delete(name)
    },
}

export default storage
