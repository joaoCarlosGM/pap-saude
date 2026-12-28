import type { Prisma } from '@prisma/client'
import { activeUnitScope } from './unit-scope'
import { requirePermission } from './authorization.service'
import { AccessDeniedError } from './authorization.errors'
import { PERMISSIONS } from './permissions'

const permissions = [
  PERMISSIONS.PATIENT_READ,
  PERMISSIONS.PATIENT_CREATE,
  PERMISSIONS.PREGNANCY_READ,
  PERMISSIONS.PREGNANCY_CREATE,
  PERMISSIONS.ENCOUNTER_READ,
  PERMISSIONS.ENCOUNTER_CREATE,
  PERMISSIONS.ENCOUNTER_UPDATE,
  PERMISSIONS.VITAL_SIGNS_CREATE,
  PERMISSIONS.OBSTETRIC_DATA_CREATE,
  PERMISSIONS.MEOWS_READ,
  PERMISSIONS.MEOWS_EVALUATE,
] as const;

export async function requireRegistrationAccess(tx: Prisma.TransactionClient, userId: string, organizationId: string) {
  const fields = { type: true, status: true, isActive: true } as const
  const unit = await tx.organization.findUnique({
    where: { id: organizationId },
    select: { ...fields, parent: { select: { ...fields, parent: { select: fields } } } },
  })
  if (!activeUnitScope(unit)) throw new AccessDeniedError()
  for (const permission of permissions) {
    await requirePermission({ userId, organizationId, permission }, tx)
  }
}
