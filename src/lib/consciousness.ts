export const consciousnessLabels = Object.freeze({
  ALERT: 'Alerta',
  VOICE: 'Resposta à voz',
  PAIN: 'Resposta à dor',
  UNRESPONSIVE: 'Não responsiva',
})

export function isConsciousness(value: string): value is keyof typeof consciousnessLabels {
  return Object.hasOwn(consciousnessLabels, value)
}

export function describeConsciousness(value?: string) {
  return value && isConsciousness(value) ? consciousnessLabels[value] : value
}
