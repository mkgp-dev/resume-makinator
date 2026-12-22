import { vi } from "vitest"

vi.mock("@/shared/lib/storage", () => ({
    default: {
        getItem: vi.fn(async () => null),
        setItem: vi.fn(async () => undefined),
        removeItem: vi.fn(async () => undefined),
    },
}))
