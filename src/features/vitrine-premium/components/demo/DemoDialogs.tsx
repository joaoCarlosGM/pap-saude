'use client'
import { useState } from 'react'
import Modal from '@/features/vitrine-premium/components/ui/Modal'
import { Button } from '@/features/vitrine-premium/components/ui/button'
import NoticeInbox from './NoticeInbox'
import { useDemo } from './DemoProvider'
export default function DemoDialogs() {
  const demo = useDemo()
  const [resetting, setResetting] = useState(false)
  const [resetFailed, setResetFailed] = useState(false)
  function closeReset() {
    if (resetting) return
    setResetFailed(false)
    demo.requestReset(false)
  }
  async function reset() {
    setResetting(true)
    setResetFailed(false)
    try {
      await demo.reset()
      demo.requestReset(false)
    } catch { setResetFailed(true) }
    finally { setResetting(false) }
  }
  return <>
    <Modal open={demo.resetRequested} onClose={closeReset} title="Restaurar demonstração"
      footer={<><Button variant="outline" disabled={resetting} onClick={closeReset}>Cancelar</Button><Button disabled={resetting} onClick={() => void reset()}>Restaurar dados sintéticos</Button></>}>
      {resetFailed && <p role="alert">A restauração do cenário não foi confirmada.</p>}
      <p>Restaurar pacientes, atendimentos e perfil institucional demonstrativos? {demo.durable ? 'As alterações deste espaço sintético serão descartadas.' : 'As alterações desta navegação serão descartadas.'} Nenhum banco real será acessado.</p>
    </Modal>
    <NoticeInbox/>
  </>
}
