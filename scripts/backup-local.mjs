#!/usr/bin/env node
/**
 * Full local backup:  npm run backup
 *
 *  - backups/db/crystal-backup-YYYY-MM-DD_HH-MM-SS.json  (store_settings, categories, products, orders)
 *    Same format as the admin export, so it can be restored from /admin/backup.
 *  - backups/media/…  every file of the `store-media` storage bucket, downloaded incrementally
 *    (a file already present locally with the same size is skipped).
 *
 * Reads NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY from .env.local (or the environment).
 * backups/ is git-ignored: it contains customer orders. Never commit it.
 */
import { createClient } from "@supabase/supabase-js";
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const BUCKET = "store-media";
const SCHEMA_VERSION = 1;

function loadEnv() {
  const file = join(ROOT, ".env.local");
  if (!existsSync(file)) return;
  for (const line of readFileSync(file, "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (!m || process.env[m[1]]) continue;
    process.env[m[1]] = m[2].replace(/^(['"])(.*)\1$/, "$2");
  }
}

function fail(msg) {
  console.error(`\n✖ ${msg}\n`);
  process.exit(1);
}

loadEnv();
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) fail("NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set in .env.local");

const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

async function readAll(table, orderBy) {
  const rows = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db.from(table).select("*").order(orderBy).range(from, from + 999);
    if (error) fail(`${table}: ${error.message}`);
    rows.push(...data);
    if (data.length < 1000) return rows;
  }
}

/** Lists every object in the bucket, walking folders (Storage list() is one level, 1000 per page). */
async function listAll(prefix = "") {
  const files = [];
  for (let offset = 0; ; offset += 1000) {
    const { data, error } = await db.storage.from(BUCKET).list(prefix, { limit: 1000, offset, sortBy: { column: "name", order: "asc" } });
    if (error) fail(`storage list "${prefix}": ${error.message}`);
    for (const item of data) {
      const path = prefix ? `${prefix}/${item.name}` : item.name;
      if (item.id === null) files.push(...(await listAll(path))); // folder
      else if (item.name !== ".emptyFolderPlaceholder") files.push({ path, size: item.metadata?.size ?? null });
    }
    if (data.length < 1000) return files;
  }
}

async function backupDatabase() {
  const [settings, categories, products, orders] = await Promise.all([
    readAll("store_settings", "id"),
    readAll("categories", "sort_order"),
    readAll("products", "created_at"),
    readAll("orders", "created_at"),
  ]);
  const now = new Date();
  const backup = {
    format: "crystal-backup",
    schema_version: SCHEMA_VERSION,
    exported_at: now.toISOString(),
    source: "local-script",
    counts: { categories: categories.length, products: products.length, orders: orders.length },
    data: { store_settings: settings[0] ?? null, categories, products, orders },
  };
  const dir = join(ROOT, "backups", "db");
  mkdirSync(dir, { recursive: true });
  const stamp = now.toISOString().slice(0, 19).replace("T", "_").replace(/:/g, "-");
  const file = join(dir, `crystal-backup-${stamp}.json`);
  writeFileSync(file, JSON.stringify(backup, null, 2));
  console.log(`✔ Database: ${categories.length} categories, ${products.length} products, ${orders.length} orders`);
  console.log(`  → ${file}`);
}

async function backupMedia() {
  const dir = join(ROOT, "backups", "media");
  const files = await listAll();
  let downloaded = 0, skipped = 0, failed = 0;
  // Small worker pool: fast but gentle on the API.
  const queue = [...files];
  async function worker() {
    for (let f = queue.shift(); f; f = queue.shift()) {
      const target = join(dir, ...f.path.split("/"));
      if (existsSync(target) && (f.size == null || statSync(target).size === f.size)) {
        skipped++;
        continue;
      }
      const { data, error } = await db.storage.from(BUCKET).download(f.path);
      if (error || !data) {
        failed++;
        console.warn(`  ! ${f.path}: ${error?.message ?? "empty response"}`);
        continue;
      }
      mkdirSync(dirname(target), { recursive: true });
      writeFileSync(target, Buffer.from(await data.arrayBuffer()));
      downloaded++;
    }
  }
  await Promise.all(Array.from({ length: 6 }, worker));
  console.log(`✔ Media (${BUCKET}): ${files.length} files — ${downloaded} downloaded, ${skipped} already up to date${failed ? `, ${failed} failed` : ""}`);
  console.log(`  → ${dir}`);
  if (failed) process.exitCode = 1;
}

console.log(`Backing up ${new URL(url).host} …`);
await backupDatabase();
await backupMedia();
