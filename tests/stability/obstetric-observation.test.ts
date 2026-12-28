import test from 'node:test'
import assert from 'node:assert/strict'
import {observationFields} from '../../src/lib/obstetric-observation'

const input={movimentacaoFetal:'',sangramentoVaginal:'',edema:''}
test('P01 blank, not assessed and explicit absence remain distinct',()=>{
  for(const [value,detail,grade] of [['',null,null],['nao_avaliado','nao_avaliado',null],['ausente','ausente','NONE']] as const){
    const result=observationFields({movimentacaoFetal:value,sangramentoVaginal:value,edema:value})
    assert.deepEqual([result.movementDetail,result.bleedingDetail,result.edema,result.originalEdema],[detail,detail,grade,value])
  }
})
test('P01 boolean observations never imply intensity or grade',()=>{
  for(const flag of ['true','false']){
    const o=observationFields({...input,movimentacaoFetal:flag,sangramentoVaginal:flag})
    assert.deepEqual([o.fetalMovement,o.bleeding,o.movementDetail,o.bleedingDetail,o.edema],[flag==='true',flag==='true',null,null,null])
  }
})
test('P01 preserve both grade spellings and reject out-of-contract terms',()=>{
  for(const [i,grade] of ['ONE_PLUS','TWO_PLUS','THREE_PLUS','FOUR_PLUS'].entries()){
    for(const edema of [grade,(i+1)+'+/4+']){
      const o=observationFields({...input,edema})
      assert.deepEqual([o.edema,o.originalEdema],[grade,edema])
    }
  }
  for(const field of Object.keys(input))assert.throws(()=>observationFields({...input,[field]:'unknown'}))
})
