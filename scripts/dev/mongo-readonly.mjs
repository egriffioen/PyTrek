// Read-only access to PyTrek's MongoDB for Claude Code (and for checking by hand).
//
//   node --env-file=.env.local scripts/dev/mongo-readonly.mjs mcp     start the MongoDB MCP server, read-only
//   node --env-file=.env.local scripts/dev/mongo-readonly.mjs check   prove the user can read but not write
//
// Uses MONGODB_READONLY_USER and MONGODB_READONLY_PASSWORD (a database user with
// only the "read" role) on the same cluster as MONGODB_URI. Nothing is printed
// that contains the password.
import { spawn } from "node:child_process";
import { MongoClient } from "mongodb";

const { MONGODB_URI, MONGODB_READONLY_USER: user, MONGODB_READONLY_PASSWORD: password } = process.env;
const db = process.env.MONGODB_DB || "pytrek";
if (!MONGODB_URI || !user || !password) {
  console.error("Set MONGODB_URI, MONGODB_READONLY_USER, and MONGODB_READONLY_PASSWORD in .env.local.");
  process.exit(1);
}
const url = new URL(MONGODB_URI);
url.username = encodeURIComponent(user);
url.password = encodeURIComponent(password);
const readOnlyUri = url.toString();

if (process.argv[2] === "mcp") {
  // --readOnly also hides the server's write tools, on top of the user's read-only role.
  const child = spawn("npx", ["-y", "mongodb-mcp-server@3.4.0", "--readOnly"], {
    stdio: "inherit",
    shell: process.platform === "win32",
    env: { ...process.env, MDB_MCP_CONNECTION_STRING: readOnlyUri, MDB_MCP_TELEMETRY: "disabled" },
  });
  child.on("exit", (code) => process.exit(code ?? 0));
} else if (process.argv[2] === "check") {
  const client = new MongoClient(readOnlyUri, { appName: "pytrek-readonly-check" });
  try {
    const names = (await client.db(db).listCollections().toArray()).map((c) => c.name).sort();
    console.log(`read: ok (${names.length} collections: ${names.join(", ")})`);
    try {
      await client.db(db).collection("readonly_check").insertOne({ at: new Date() });
      await client.db(db).collection("readonly_check").drop();
      console.log("write: ALLOWED. This user can change data; give it only the read role.");
      process.exitCode = 1;
    } catch (err) {
      console.log(`write: refused (${err.codeName ?? err.name}: ${String(err.message).slice(0, 80)}), as it should be`);
    }
  } finally {
    await client.close();
  }
} else {
  console.error("Usage: mongo-readonly.mjs mcp | check");
  process.exit(1);
}
