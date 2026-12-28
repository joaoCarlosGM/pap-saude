// Input terms from the two existing forms. No inferred presence, intensity or grade.
const grades = {
  NONE:'NONE', ONE_PLUS:'ONE_PLUS', TWO_PLUS:'TWO_PLUS', THREE_PLUS:'THREE_PLUS', FOUR_PLUS:'FOUR_PLUS',
  ausente:'NONE', '1+/4+':'ONE_PLUS', '2+/4+':'TWO_PLUS', '3+/4+':'THREE_PLUS', '4+/4+':'FOUR_PLUS',
} as const

function observation(value:string, allowed:readonly string[]) {
  if (value==='' || value==='true' || value==='false') {
    return {flag:value==='' ? null : value==='true', detail:null}
  }
  if (!allowed.includes(value)) throw new Error('Observação obstétrica inválida.')
  return {flag:null,detail:value}
}

export function observationFields(input:{movimentacaoFetal:string;sangramentoVaginal:string;edema:string}) {
  const {movimentacaoFetal:originalMovement,sangramentoVaginal:originalBleeding,edema:originalEdema}=input
  const movement=observation(originalMovement,['presente','reduzida','ausente','nao_avaliado'])
  const bleeding=observation(originalBleeding,['ausente','leve','moderado','intenso','nao_avaliado'])
  if (originalEdema!=='' && originalEdema!=='nao_avaliado' && !Object.hasOwn(grades,originalEdema)) {
    throw new Error('Edema inválido.')
  }
  const edema=grades[originalEdema as keyof typeof grades] ?? null
  return {
    fetalMovement:movement.flag, movementDetail:movement.detail,
    bleeding:bleeding.flag, bleedingDetail:bleeding.detail,
    edema, edemaObservation:edema ? 'avaliado' : originalEdema || null,
    originalMovement, originalBleeding, originalEdema,
  }
}
