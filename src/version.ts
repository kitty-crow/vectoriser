import { join } from "node:path";

type Bump = "check" | "patch" | "minor" | "major";
type Json = Record<string, unknown>;

const root = join(import.meta.dir, "..");
const packagePath = join(root, "package.json");
const versionPath = join(root, "version.json");

const record = (value: unknown, name: string): Json => {
  if (typeof value !== "object" || value === null || Array.isArray(value)) throw new Error(`${name} must contain a JSON object.`);
  return value as Json;
};

const version = (value: unknown, name: string): string => {
  if (typeof value !== "string" || !/^\d+\.\d+\.\d+$/.test(value)) throw new Error(`${name} has an invalid version.`);
  return value;
};

const next = (current: string, bump: Exclude<Bump, "check">): string => {
  const match = /^(\d+)\.(\d+)\.(\d+)$/.exec(current);
  if (!match) throw new Error("Current version is invalid.");
  let major = Number(match[1] ?? 0);
  let minor = Number(match[2] ?? 0);
  let patch = Number(match[3] ?? 0);

  if (bump === "major") {
    major += 1;
    minor = 0;
    patch = 0;
  }
  if (bump === "minor") {
    minor += 1;
    patch = 0;
  }
  if (bump === "patch") patch += 1;
  return `${major}.${minor}.${patch}`;
};

const main = async (): Promise<void> => {
  const rawMode = Bun.argv[2] ?? "check";
  if (!(["check", "patch", "minor", "major"] as const).includes(rawMode as Bump)) throw new Error(`Unknown version mode: ${rawMode}`);
  const mode = rawMode as Bump;
  const packageJson = record(await Bun.file(packagePath).json(), "package.json");
  const versionJson = record(await Bun.file(versionPath).json(), "version.json");
  const packageVersion = version(packageJson["version"], "package.json");
  const fileVersion = version(versionJson["version"], "version.json");
  if (packageVersion !== fileVersion) throw new Error(`Version mismatch: package.json is ${packageVersion}, version.json is ${fileVersion}.`);

  if (mode === "check") {
    console.log(packageVersion);
    return;
  }

  const updated = next(packageVersion, mode);
  await Bun.write(packagePath, `${JSON.stringify({ ...packageJson, version: updated }, null, 2)}\n`);
  await Bun.write(versionPath, `${JSON.stringify({ version: updated }, null, 2)}\n`);
  console.log(updated);
};

await main();
