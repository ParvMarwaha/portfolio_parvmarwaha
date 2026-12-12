/**
 * Creates or updates an admin user and prints the new ADMIN_USERS value.
 *   npm run add-user                       (asks for the details)
 *   npm run add-user -- --write            (also saves it to .env.local)
 *   npm run add-user -- --vercel           (sends it to the linked Vercel project, no copy-paste)
 * Existing users are read from ADMIN_USERS in the environment or .env.local.
 */
import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { createInterface } from "node:readline";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { decodeUsers, encodeUsers } from "../src/lib/auth/users";

const envFile = ".env.local";
const env = existsSync(envFile) ? readFileSync(envFile, "utf8") : "";
const toVercel = process.argv.includes("--vercel");
// Test logins on this computer must not end up on the live site.
const existing = process.env.ADMIN_USERS || (toVercel ? undefined : /^ADMIN_USERS=["']?([^"'\n]*)/m.exec(env)?.[1]);

const reader = createInterface({ input: process.stdin, output: process.stdout });
const lines = reader[Symbol.asyncIterator]();
async function ask(question: string) {
  // Set as the readline prompt, otherwise readline draws its own "> " over the question.
  reader.setPrompt(question);
  reader.prompt();
  return String((await lines.next()).value ?? "").trim();
}

// Ask again on a bad answer, rather than quitting.
let email = "";
while (!z.email().safeParse(email).success) {
  if (email) console.log("Use a full email address, like name@example.com");
  email = (await ask("Email: ")).toLowerCase() || " ";
}
let name = "";
while (!name) name = await ask("Name: ");
let password = await ask("Password, 10+ characters (leave empty to generate one): ");
while (password && password.length < 10) {
  console.log(`That is ${password.length} characters. Use at least 10.`);
  password = await ask("Password, 10+ characters (leave empty to generate one): ");
}
reader.close();
if (!password) {
  password = randomBytes(12).toString("base64url");
  console.log(`Generated password: ${password}`);
}

const users = decodeUsers(existing).filter((u) => u.email.toLowerCase() !== email);
users.push({ email, name, hash: await bcrypt.hash(password, 12) });
const value = encodeUsers(users);

console.log(`\n${users.length} user(s): ${users.map((u) => u.email).join(", ")}`);
if (toVercel) {
  const result = spawnSync("npx", ["--yes", "vercel@latest", "env", "add", "ADMIN_USERS", "production", "--force"], {
    input: value,
    stdio: ["pipe", "inherit", "inherit"],
  });
  if (result.status !== 0) throw new Error("Vercel did not accept the value. Check that this folder is linked to your project.");
  console.log("Sent to Vercel. Redeploy the site for it to take effect.");
  console.log("This replaces the whole list of users with the one(s) shown above.");
} else if (process.argv.includes("--write")) {
  const line = `ADMIN_USERS=${value}`;
  writeFileSync(envFile, /^ADMIN_USERS=.*$/m.test(env) ? env.replace(/^ADMIN_USERS=.*$/m, line) : `${env}${line}\n`);
  console.log(`Saved to ${envFile}`);
} else {
  console.log(`\nSet this environment variable (Vercel → Settings → Environment Variables):\nADMIN_USERS=${value}`);
}
