const fs = require("fs/promises");
const path = require("path");

// JSON files with one writer at a time. Each write goes to a temporary file first,
// so a crash cannot leave a half-written file behind.
function createStore(dir) {
  const queues = new Map();

  async function read(file, fallback) {
    let raw;
    try {
      raw = await fs.readFile(path.join(dir, file), "utf8");
    } catch (error) {
      if (error.code === "ENOENT") return structuredClone(fallback);
      throw error;
    }
    return JSON.parse(raw.replace(/^\uFEFF/, ""));
  }

  function update(file, fallback, change) {
    const run = (queues.get(file) || Promise.resolve()).then(async () => {
      const data = await read(file, fallback);
      const result = await change(data);
      await fs.mkdir(dir, { recursive: true });
      const target = path.join(dir, file);
      await fs.writeFile(`${target}.tmp`, JSON.stringify(data, null, 2), "utf8");
      await fs.rename(`${target}.tmp`, target);
      return result;
    });
    queues.set(file, run.catch(() => {}));
    return run;
  }

  return { read, update };
}

module.exports = { createStore };
