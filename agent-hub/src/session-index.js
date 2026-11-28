// @ts-check
import fs from "node:fs";
import path from "node:path";

/**
 * The app's list of chats (sidebar). Sessions themselves live in your Anthropic
 * account; this only remembers which ones Agent Hub started, with a title.
 * Pass `null` as the file to keep the list in memory (demo mode, tests).
 *
 * @typedef {{ id: string, agentKey: string, title: string, createdAt: string, updatedAt: string }} SessionEntry
 */
export class SessionIndex {
  /** @param {string | null} file */
  constructor(file) {
    this.file = file;
    /** @type {SessionEntry[]} */
    this.entries = [];
    if (file && fs.existsSync(file)) {
      try {
        this.entries = JSON.parse(fs.readFileSync(file, "utf8"));
      } catch {
        console.warn(`Ignoring unreadable ${file}`);
      }
    }
  }

  list() {
    return [...this.entries].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }

  /** @param {string} id */
  get(id) {
    return this.entries.find((e) => e.id === id);
  }

  /** @param {{ id: string, agentKey: string, title: string }} entry */
  add(entry) {
    const now = new Date().toISOString();
    const full = { ...entry, createdAt: now, updatedAt: now };
    this.entries.push(full);
    this.#save();
    return full;
  }

  /** @param {string} id @param {Partial<SessionEntry>} patch */
  update(id, patch) {
    const e = this.get(id);
    if (e) Object.assign(e, patch);
    this.#save();
  }

  /** @param {string} id */
  touch(id) {
    this.update(id, { updatedAt: new Date().toISOString() });
  }

  /** @param {string} id */
  remove(id) {
    this.entries = this.entries.filter((e) => e.id !== id);
    this.#save();
  }

  #save() {
    if (!this.file) return;
    fs.mkdirSync(path.dirname(this.file), { recursive: true });
    const tmp = `${this.file}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(this.entries, null, 2));
    fs.renameSync(tmp, this.file);
  }
}
