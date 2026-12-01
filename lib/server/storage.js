import { createReadStream } from "node:fs";
import { mkdir, stat, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";

// Files live outside the public folder and are reachable only through the
// permission-checked download route. Add an "s3" driver with these three methods
// to switch by environment variable.
const NAME = /^[0-9a-f-]{36}$/;

const local = {
  root: () => path.resolve(/* turbopackIgnore: true */ process.env.UPLOAD_DIR || "storage"),
  file(name) {
    if (!NAME.test(name)) throw new Error("Invalid stored name.");
    return path.join(this.root(), name);
  },
  async put(name, bytes) {
    await mkdir(this.root(), { recursive: true });
    // "wx" refuses to overwrite.
    await writeFile(this.file(name), bytes, { flag: "wx", mode: 0o600 });
  },
  // null when the file is missing.
  async get(name) {
    try {
      await stat(this.file(name));
    } catch (error) {
      if (error.code === "ENOENT") return null;
      throw error;
    }
    return Readable.toWeb(createReadStream(this.file(name)));
  },
  async remove(name) {
    await unlink(this.file(name)).catch(() => {});
  },
};

export function storage() {
  const driver = process.env.STORAGE_DRIVER || "local";
  if (driver !== "local") throw new Error(`STORAGE_DRIVER "${driver}" is not available yet.`);
  return local;
}
