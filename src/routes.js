// Keep the hash format in Studio and in the single-file offline export.
export function workHref(id, version = 0) {
  const hash = "#work/" + id + "/" + version;
  if (import.meta.env.DEV || import.meta.env.MODE === "portable") return hash;
  return "/work/" + id + ".html" + (version ? hash : "");
}
export function currentWork() {
  const match = location.pathname.match(/^\/work\/([\w-]+)\.html$/);
  return location.hash || (match ? "#work/" + match[1] + "/0" : "");
}
