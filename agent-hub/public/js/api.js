/**
 * @param {string} path
 * @param {{ method?: string, body?: unknown }} [opts]
 */
export async function api(path, { method = "GET", body } = {}) {
  const res = await fetch(path, {
    method,
    headers: body === undefined ? {} : { "content-type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

/** @param {File} file @returns {Promise<{ id: string, filename: string, size: number }>} */
export async function uploadFile(file) {
  const res = await fetch("/api/uploads", {
    method: "POST",
    headers: { "x-filename": encodeURIComponent(file.name), "content-type": file.type || "application/octet-stream" },
    body: file,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Upload failed (${res.status})`);
  return data;
}
