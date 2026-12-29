import { consciousnessLabels } from '../../../../lib/consciousness'
import type {MeowsResult,MeowsParameter,MeowsParameterKey} from '../../types/meows'
export type DemoMeowsInput = {
  paSistolica?:string; paDiastolica?:string; frequenciaCardiaca?:string
  frequenciaRespiratoria?:string; temperatura?:string; nivelConsciencia?:string
  oxygenMode?:'air'|'supplemental'|'unknown'; oxygenFlow?:string; saturacaoO2?:string
}
export function validateMeasures(input:DemoMeowsInput):MeowsResult {
  const missing:MeowsParameterKey[]=[],errors:MeowsResult['errors']=[],parameters:MeowsParameter[]=[]
  function absent(raw:unknown){return raw===undefined||raw===null||(typeof raw==='string'&&raw.trim()==='')}
  function invalid(key:MeowsParameterKey,message:string){errors.push({parameter:key,message});return null}
  function integer(key:MeowsParameterKey,raw:unknown,min:number,max:number) {
    if(absent(raw)){missing.push(key);return null}
    if(typeof raw!=='string'||!/^\d{1,3}$/.test(raw.trim()))return invalid(key,'Informe um número inteiro, sem arredondamento.')
    const value=Number(raw.trim())
    return value>=min&&value<=max?value:invalid(key,`Valor fora dos limites de entrada demonstrativa (${min}–${max}).`)
  }
  const pas=integer('PAS',input.paSistolica,1,350),pad=integer('PAD',input.paDiastolica,1,250)
  integer('FC',input.frequenciaCardiaca,1,300); integer('FR',input.frequenciaRespiratoria,1,100)
  let temperature:number|null=null
  if(absent(input.temperatura))missing.push('TEMPERATURA')
  else if(typeof input.temperatura!=='string'||!/^\d{2}(?:[.,]\d)?$/.test(input.temperatura.trim()))invalid('TEMPERATURA','Temperatura aceita no máximo uma casa decimal; duas casas não são arredondadas.')
  else {
    const [whole,fraction='0']=input.temperatura.trim().replace(',','.').split('.')
    const tenths=Number(whole)*10+Number(fraction)
    if(tenths<250||tenths>450)invalid('TEMPERATURA','Temperatura fora dos limites de entrada demonstrativa (25,0–45,0 °C).')
    else temperature=tenths
  }
  let oxygenValue='Não aferido'
  if(!input.oxygenMode||input.oxygenMode==='unknown')missing.push('OXIGENIO')
  else if(input.oxygenMode==='air'){oxygenValue='Ar ambiente'}
  else if(input.oxygenMode==='supplemental'){
    if(absent(input.oxygenFlow))missing.push('OXIGENIO')
    else if(typeof input.oxygenFlow!=='string'||!/^\d{1,6}(?:[.,]\d{1,12})?$/.test(input.oxygenFlow.trim()))invalid('OXIGENIO','Informe fluxo não negativo e finito em L/min.')
    else {
      oxygenValue=`O₂ suplementar ${input.oxygenFlow.trim()} L/min`
    }
  } else invalid('OXIGENIO','Modo de oxigênio inválido.')
  const descriptions:Record<string,string>={...consciousnessLabels,alerta:'Alerta',confusa:'Confusa',sonolenta:'Sonolenta',inconsciente:'Inconsciente'}

  if(absent(input.nivelConsciencia)||input.nivelConsciencia==='desconhecido')missing.push('CONSCIENCIA')
  else if(!Object.hasOwn(descriptions,input.nivelConsciencia!))invalid('CONSCIENCIA','Selecione um estado de consciência reconhecido.')
  if(pas!==null&&pad!==null&&pas<=pad)invalid('PAS','Pressão sistólica deve ser maior que a diastólica.')
  const display=(raw:unknown,unit:string)=>typeof raw==='string'&&raw.trim()?`${raw.trim()} ${unit}`:'Não aferido'
  parameters.push(
    {key:'PAS',parameter:'PAS',value:display(input.paSistolica,'mmHg'),points:null},
    {key:'PAD',parameter:'PAD',value:display(input.paDiastolica,'mmHg'),points:null},
    {key:'FC',parameter:'Frequência cardíaca',value:display(input.frequenciaCardiaca,'bpm'),points:null},
    {key:'FR',parameter:'Frequência respiratória',value:display(input.frequenciaRespiratoria,'irpm'),points:null},
    {key:'TEMPERATURA',parameter:'Temperatura',value:temperature===null?display(input.temperatura,'°C'):`${Math.floor(temperature/10)},${temperature%10} °C`,points:null},
    {key:'OXIGENIO',parameter:'Oxigênio suplementar',value:oxygenValue,points:null},
    {key:'CONSCIENCIA',parameter:'Consciência',value:descriptions[input.nivelConsciencia||'']||'Não aferida',points:null},
  )
  const status=errors.length?'INVALIDO':missing.length?'INCOMPLETO':'AGUARDANDO_SERVIDOR'
  return {protocolVersion:'Pendente',validation:'DRAFT_UNVALIDATED',status,score:null,
    classification:status,critical:false,parameters,missing,errors}
}
