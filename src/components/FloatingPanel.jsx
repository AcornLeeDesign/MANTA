import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { motion as Motion, useDragControls, useMotionValue } from 'motion/react'
import { MinusCircleIcon, PlusCircleIcon } from '@phosphor-icons/react'

export default function FloatingPanel({ title, boundsRef, className = '', active, onActivate, children }) {
  const panelRef = useRef(null)
  const helpId = useId()
  const contentId = useId()
  const [minimized, setMinimized] = useState(() =>
    window.matchMedia('(max-width: 700px)').matches
  )
  const [expandedHeight, setExpandedHeight] = useState(null)
  const dragControls = useDragControls()
  const x = useMotionValue(0)
  const y = useMotionValue(0)

  // Keep the whole window reachable after a resize or keyboard move.
  const constrainPosition = useCallback(() => {
    if (!boundsRef.current || !panelRef.current) return
    const bounds = boundsRef.current.getBoundingClientRect()
    const panel = panelRef.current.getBoundingClientRect()
    const left = Math.max(bounds.left, Math.min(panel.left, bounds.right - panel.width))
    const top = Math.max(bounds.top, Math.min(panel.top, bounds.bottom - panel.height))
    x.set(x.get() + left - panel.left)
    y.set(y.get() + top - panel.top)
  }, [boundsRef, x, y])

  useEffect(() => {
    const observer = new ResizeObserver(constrainPosition)
    observer.observe(boundsRef.current)
    observer.observe(panelRef.current)
    return () => observer.disconnect()
  }, [boundsRef, constrainPosition])

  const moveWithKeyboard = (event) => {
    const step = event.shiftKey ? 40 : 10
    const directions = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    }

    if (event.key === 'Escape') {
      event.preventDefault()
      x.set(0)
      y.set(0)
    } else if (directions[event.key]) {
      event.preventDefault()
      const [dx, dy] = directions[event.key]
      // Motion values render on the next frame; clamp against layout dimensions.
      const bounds = boundsRef.current.getBoundingClientRect()
      const panel = panelRef.current.getBoundingClientRect()
      x.set(x.get() + Math.max(bounds.left - panel.left, Math.min(dx, bounds.right - panel.right)))
      y.set(y.get() + Math.max(bounds.top - panel.top, Math.min(dy, bounds.bottom - panel.bottom)))
    }
  }

  return (
    <div
      className={`content-panel-slot ${className}`}
      style={{ height: minimized ? expandedHeight : undefined }}
    >
      <Motion.aside
        ref={panelRef}
        className="content-panel"
        aria-label={title}
        style={{ x, y, zIndex: active ? 2 : 1 }}
        onPointerDownCapture={onActivate}
        onFocusCapture={onActivate}
        drag
        dragControls={dragControls}
        dragListener={false}
        dragConstraints={boundsRef}
        dragElastic={0}
        dragMomentum={false}
        onTouchMove={(event) => event.stopPropagation()}
      >
        <div className="content-panel-header">
          <button
            type="button"
            className="content-panel-handle"
            onPointerDown={(event) => dragControls.start(event)}
            onKeyDown={moveWithKeyboard}
            aria-label={`Move ${title} panel`}
            aria-describedby={helpId}
          >
            <span>{title}</span>
          </button>
          <button
            type="button"
            className="content-panel-minimize"
            onClick={() => {
              if (!minimized) setExpandedHeight(panelRef.current.offsetHeight)
              setMinimized(value => !value)
            }}
            aria-label={`${minimized ? 'Restore' : 'Minimize'} ${title} panel`}
            aria-expanded={!minimized}
            aria-controls={contentId}
          >
            {minimized
              ? <PlusCircleIcon size={16} weight="regular" aria-hidden="true" />
              : <MinusCircleIcon size={16} weight="regular" aria-hidden="true" />}
          </button>
        </div>
        <span id={helpId} className="sr-only">
          Drag to move. Use arrow keys to reposition, Shift for larger steps, or Escape to reset.
        </span>

        <div id={contentId} className="content-panel-body" hidden={minimized}>
          {children}
        </div>
      </Motion.aside>
    </div>
  )
}
