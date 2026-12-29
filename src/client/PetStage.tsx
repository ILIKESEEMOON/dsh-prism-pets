import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { mountDualMascotStage, type DualMascotMountOptions } from '../vendor/dual-mascot-rig.js'
import type { PrismPetsConfig } from '../config.js'
import { bindInput, mapSessionToCamp, mapSessionToError, mapSessionToStreaming, mapSessionToStreamTier } from './input-bridge.js'
import { useComposerOffset } from './use-composer-offset.js'

export interface SessionSnapshot {
  id?: string
  running?: boolean
  phase?: string
}

export type SessionHook = <T>(selector: (state: SessionSnapshot | null) => T) => T

export interface PetStageProps {
  config: PrismPetsConfig
  useSession: SessionHook
  mountStage?: (host: Element, options?: DualMascotMountOptions) => ReturnType<typeof mountDualMascotStage>
}

export function PetStage({ config, useSession, mountStage = mountDualMascotStage }: PetStageProps) {
  const session = useSession(state => state)
  const streaming = mapSessionToStreaming(session)
  const hasError = mapSessionToError(session)
  const streamTier = mapSessionToStreamTier(session)
  const camp = mapSessionToCamp(session)
  const [stage, setStage] = useState<HTMLDivElement | null>(null)
  const rigRef = useRef<ReturnType<typeof mountDualMascotStage> | null>(null)
  const offset = useComposerOffset(stage)
  const winter = config.winter === true

  useEffect(() => {
    if (!config.enabled || !stage) return
    const rig = mountStage(stage, {
      mascot: config.mascot,
      habitat: config.habitat,
      reducedMotion: config.reducedMotion,
      streaming,
      streamTier,
      hasError,
      winter,
    })
    rigRef.current = rig
    return () => {
      rig.dispose()
      if (rigRef.current === rig) rigRef.current = null
    }
  }, [config.enabled, config.habitat, config.mascot, mountStage, stage])

  useEffect(() => {
    rigRef.current?.setState({
      streaming,
      streamTier,
      hasError,
      camp,
      reducedMotion: config.reducedMotion,
      winter,
    })
  }, [config.enabled, config.habitat, config.mascot, config.reducedMotion, streaming, streamTier, hasError, camp, winter, stage])

  useEffect(() => {
    if (!config.enabled || !stage) return
    return bindInput(stage, text => { rigRef.current?.onUserType(text) })
  }, [config.enabled, config.mascot, session?.id, stage])

  if (!config.enabled) return null
  const style = {
    '--dsh-prism-pets-scale': String(config.scale),
    '--dsh-prism-pets-offset': `${offset}px`,
  } as CSSProperties
  return (
    <div className="dsh-prism-pets" style={style} data-testid="dsh-prism-pets">
      <div className="dsh-prism-pets__stage" ref={setStage} />
    </div>
  )
}
