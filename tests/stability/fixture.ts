import {randomUUID} from "node:crypto";
import assert from "node:assert/strict";
import {db} from "../../src/server/db/client";
import {bootstrapSystemIam} from "../../src/server/iam/bootstrap.service";
import {assignSystemRole} from "../../src/server/iam/role-assignment.service";
import {createVerifiedSession as createSession} from "../helpers/verified-session";

export async function setup() {
  const url = new URL(process.env.DATABASE_URL!);
  assert.equal(url.host, "127.0.0.1:25443");
  assert.equal(url.pathname, "/pap_r02_lab");
  assert.equal(url.search,"?schema=public");
  assert.equal(process.env.PAP_EMAIL_PROVIDER, "disabled");
  const [row] = await db.$queryRaw<{name:string}[]>`SELECT current_database() AS name`;
  assert.equal(row.name,"pap_r02_lab");
  await bootstrapSystemIam();
}
export async function actor(role: "PROFESSIONAL" | "COMMERCIAL" | "PAP_ADMIN" = "PROFESSIONAL", sharedUnit?: string) {
 const user = await db.user.create({ data: { email: `${randomUUID()}@synthetic.invalid`, displayName: "Pessoa sintética" } });
 const pap = await db.organization.create({ data: { name: "PAP sintético", type: "PAP", status: "ACTIVE" } });
 const city = await db.organization.create({ data: { name: "Município sintético", type: "MUNICIPALITY", status: "ACTIVE", parentId: pap.id } });
 const unit = sharedUnit ? await db.organization.findUniqueOrThrow({where:{id:sharedUnit}}) : await db.organization.create({ data: { name: "UBS sintética", type: "HEALTH_UNIT", status: "ACTIVE", parentId: city.id } });
 await db.membership.create({ data: { userId: user.id, organizationId: unit.id, status: "ACTIVE" } });
 await assignSystemRole({ userId: user.id, roleKey: role, ...(role === "PROFESSIONAL" ? { organizationId: unit.id } : {}) });
 const session = await createSession({ userId: user.id });
 return { user, unit, session, identity: { sessionToken: session.token, organizationId: unit.id, operationKey: randomUUID() } };
}
