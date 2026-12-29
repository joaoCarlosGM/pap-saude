type Scope = { type: string; status: string; isActive: boolean }
type Unit = Scope & { parent: (Scope & { parent: Scope | null }) | null }

export function activeUnitScope(unit: Unit | null): boolean {
  const active = (org: Scope | null, type: string) =>
    org?.type === type && org.status === 'ACTIVE' && org.isActive
  return !!unit?.parent && active(unit, 'HEALTH_UNIT') &&
    active(unit.parent, 'MUNICIPALITY') && active(unit.parent.parent, 'PAP')
}
