// Import before the application's DB singleton. Each serial F03/F04 case gets the
// real migrated schema, including append-only triggers, on a fresh connection.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { Client } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";

const url = new URL(process.env.DATABASE_URL!);
assert.match(url.pathname, /^\/pap_saude_(?:f03_(?:meows|clinical_api_ui)|f04_(?:audit_idor|admin_core|role_adversarial|role_governance))_test$/);
assert.ok(["127.0.0.1", "localhost", "[::1]"].includes(url.hostname));
assert.ok(!url.search || url.search === "?schema=public");
assert.notEqual(process.env.NODE_ENV, "production");
url.search = "";
const connectionString = url.href;
function createClient(schema: string) {
  return new PrismaClient({ adapter: new PrismaPg(
    { connectionString, options: "-c search_path=" + schema }, { schema }
  ) });
}
const scope = globalThis as typeof globalThis & { prisma?: PrismaClient };
assert.equal(scope.prisma, undefined, "Load case isolation before the application");
// Prisma caches schema-qualified statements for the lifetime of a client.
// Forward all operations to a new real client per case, including transactions.
let client = createClient("public");
scope.prisma = new Proxy({} as PrismaClient, {
  get(_, key) {
    const value = Reflect.get(client, key);
    return typeof value === "function" ? value.bind(client) : value;
  },
});

export async function startClinicalCase() {
  await client.$disconnect();
  const schema = "f03_" + randomUUID().replaceAll("-", "");
  const owner = new Client({connectionString});
  await owner.connect();
  try {
    assert.equal((await owner.query("SELECT current_database() AS db")).rows[0].db, url.pathname.slice(1));
    await owner.query("CREATE SCHEMA " + schema);
    await owner.query("SET search_path TO " + schema);
    for (const dir of readdirSync("prisma/migrations").filter(n=>/^\d/.test(n)).sort()) {
      await owner.query(readFileSync("prisma/migrations/"+dir+"/migration.sql","utf8"));
    }
  } finally {
    await owner.end();
  }
  client = createClient(schema);
  const [row] = await client.$queryRaw<{name:string}[]>`SELECT current_schema() AS name`;
  assert.equal(row.name, schema);
  assert.equal(await client.patient.count(), 0);
  assert.equal(await client.auditEvent.count(), 0);
  assert.equal(await client.clinicalProvenanceEvent.count(), 0);
}

// Verify the actual DB guard on populated fixtures. Roll back even if the
// mutation unexpectedly succeeds. No operation targets the public schema.
export async function assertClinicalLedgersImmutable() {
  const [row] = await client.$queryRaw<{name:string}[]>`SELECT current_schema() AS name`;
  assert.match(row.name, /^f03_[0-9a-f]{32}$/);
  const sql = new Client({connectionString, options: "-c search_path=" + row.name});
  await sql.connect();
  try {
    for (const table of ["audit_events", "clinical_provenance_events"]) {
      const snapshot = async () => (await sql.query("SELECT * FROM " + table + " ORDER BY id")).rows;
      const before = await snapshot();
      assert.ok(before.length > 0, table);
      for (const statement of ["UPDATE "+table+" SET id=id", "DELETE FROM "+table, "TRUNCATE "+table]) {
        await sql.query("BEGIN");
        try {
          await assert.rejects(sql.query(statement), {
            code: "23514",
            message: table+" is append-only: "+statement.split(" ")[0]+" forbidden",
          });
        } finally {
          await sql.query("ROLLBACK");
        }
        assert.deepEqual(await snapshot(), before);
      }
    }
  } finally {
    await sql.end();
  }
}
