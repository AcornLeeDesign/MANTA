import { useRef, useState } from 'react'
import { useReducedMotion } from 'motion/react'
import { useTypewriter } from '../hooks/useTypewriter'
import FloatingPanel from './FloatingPanel'

export function ContentBlock({ content, showBody, showRig, setShowBody, setShowRig }) {
  const boundsRef = useRef(null)
  const [activePanel, setActivePanel] = useState('notes')
  const reducedMotion = useReducedMotion()
  const { output } = useTypewriter({ content, isActive: !reducedMotion })

  return (
    <div ref={boundsRef} className="content-panel-bounds" data-no-roll>
      <FloatingPanel
        title="ABOUT"
        boundsRef={boundsRef}
        className="content-panel-notes"
        active={activePanel === 'notes'}
        onActivate={() => setActivePanel('notes')}
      >
        <div className="content-panel-scroll" tabIndex={0} aria-label="Notes">
          <div className="content-panel-writing content">
            {/* Reserve the final text height so typing never moves the window. */}
            <p className="content-panel-text-size" aria-hidden="true">{content}</p>
            <p className="content-panel-text" aria-hidden="true">{reducedMotion ? content : output}</p>
            <p className="sr-only">{content}</p>
          </div>
        </div>
      </FloatingPanel>
      <FloatingPanel
        title="CONTROLS"
        boundsRef={boundsRef}
        className="content-panel-settings"
        active={activePanel === 'controls'}
        onActivate={() => setActivePanel('controls')}
      >
        <div className="content-panel-instructions content-panel-writing content">
          <p>Point or drag to change swimming direction. Tap to spin.</p>
        </div>
        <div className="content-panel-controls">
          <button
            type="button"
            onClick={() => setShowBody(!showBody)}
            className="toggle-button"
            aria-label="Skeleton view"
            aria-pressed={!showBody}
          >
            {showBody ? 'skeleton' : 'body'}
          </button>
          <button
            type="button"
            onClick={() => setShowRig(!showRig)}
            className="toggle-button"
            aria-label="Show rig"
            aria-pressed={showRig}
          >
            {showRig ? 'no rig' : 'rig'}
          </button>
        </div>
      </FloatingPanel>
      <FloatingPanel
        title="TOOLS"
        boundsRef={boundsRef}
        className="content-panel-tools"
        active={activePanel === 'tools'}
        onActivate={() => setActivePanel('tools')}
      >
        <div className="content-panel-scroll content-panel-writing content" tabIndex={0} aria-label="Tools used">
          <p>Modeled and rigged in Blender, Animation and materials applied with claude/codex.</p>
        </div>
      </FloatingPanel>
    </div>
  )
}

export default ContentBlock
