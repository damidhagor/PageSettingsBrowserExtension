function isString(obj) {
    return typeof obj === "string";
}

function isHostnameValid(hostname) {
    return hostname !== undefined && hostname !== null && hostname !== "";
}
