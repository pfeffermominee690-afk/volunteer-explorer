import { readFile, rm } from "node:fs/promises";
import { join } from "node:path";

const pidPath = join(process.cwd(), ".volunteer-explorer-server.pid");

try {
  const pid = Number((await readFile(pidPath, "utf8")).trim());
  if (pid) {
    process.kill(pid);
    await rm(pidPath, { force: true });
    console.log("Volunteer Explorer local server stopped.");
  }
} catch {
  console.log("No running Volunteer Explorer local server was found.");
}
