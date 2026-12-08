import { useCallback, useEffect, useId, useRef, useState, useSyncExternalStore } from 'react'
import { motion as Motion, useDragControls, useMotionValue } from 'motion/react'
import { MinusCircleIcon, PlusCircleIcon } from '@phosphor-icons/react'

const mobileQuery = '(max-width: 700px)'
const getIsMobile = () => window.matchMedia(mobileQuery).matches
function subscribeToBreakpoint(onChange) {
  const query = window.matchMedia(mobileQuery)
  query.addEventListener('change', onChange)
  return () => query.removeEventListener('change', onChange)
}

function getPanelLimits(panel, boundsElement) {
  const bounds = boundsElement.getBoundingClientRect()
  const slot = panel.parentElement.getBoundingClientRect()
  const left = slot.left + panel.offsetLeft
  const top = slot.top + panel.offsetTop
  return {
    minX: bounds.left - left,
    maxX: bounds.right - left - panel.offsetWidth,
    minY: bounds.top - top,
    maxY: bounds.bottom - top - panel.offsetHeight,
  }
}

export default function FloatingPanel({ title, boundsRef, className = '', active, onActivate, children }) {
  const isMobile = useSyncExternalStore(subscribeToBreakpoint, getIsMobile)
  const panelRef = useRef(null)
  const helpId = useId()
  const contentId = useId()
  const [minimized, setMinimized] = useState(getIsMobile)
  const [expandedHeight, setExpandedHeight] = useState(null)
  const dragControls = useDragControls()
  const x = useMotionValue(0)
  const y = useMotionValue(0)

  // Keep the whole window reachable after a resize or keyboard move.
  const constrainPosition = useCallback(() => {
    if (!boundsRef.current || !panelRef.current) return
    const limits = getPanelLimits(panelRef.current, boundsRef.current)
    x.set(Math.max(limits.minX, Math.min(x.get(), limits.maxX)))
    y.set(Math.max(limits.minY, Math.min(y.get(), limits.maxY)))
  }, [boundsRef, x, y])

  useEffect(() => {
    const observer = new ResizeObserver(constrainPosition)
    observer.observe(boundsRef.current)
    observer.observe(panelRef.current)
    // A sibling opening can move this panel without changing its own size.
    for (const slot of boundsRef.current.children) observer.observe(slot)
    return () => observer.disconnect()
  }, [boundsRef, constrainPosition])

  const moveWithKeyboard = (event) => {
    if (isMobile) return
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
      // Clamp against the layout origin, even before Motion renders the last keypress.
      const limits = getPanelLimits(panelRef.current, boundsRef.current)
      x.set(Math.max(limits.minX, Math.min(x.get() + dx, limits.maxX)))
      y.set(Math.max(limits.minY, Math.min(y.get() + dy, limits.maxY)))
    }
  }

  return (
    <div
      className={`content-panel-slot ${className}`}
      style={{ '--panel-slot-height': minimized && expandedHeight ? `${expandedHeight}px` : undefined }}
    >
      <Motion.aside
        ref={panelRef}
        className="content-panel"
        aria-label={title}
        style={{ x: isMobile ? 0 : x, y: isMobile ? 0 : y, zIndex: active ? 2 : 1 }}
        onPointerDownCapture={onActivate}
        onFocusCapture={onActivate}
        drag={!isMobile}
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
            onPointerDown={isMobile ? undefined : (event) => dragControls.start(event)}
            onKeyDown={moveWithKeyboard}
            aria-label={isMobile ? title : `Move ${title} panel`}
            aria-describedby={isMobile ? undefined : helpId}
            tabIndex={isMobile ? -1 : 0}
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
