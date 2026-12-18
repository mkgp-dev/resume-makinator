import localforage from "localforage"

localforage.config({
    name: "rmLocalData",
    storeName: "rmStorage",
})

export default localforage
