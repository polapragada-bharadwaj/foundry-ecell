'use client'

import { useEffect } from 'react'

/**
 * Progressive reveal for the landing page, no animation library.
 *
 * - Elements marked `data-reveal` start in their resting (visible) state.
 *   Only after this component mounts does it add `reveal-ready` to <html>,
 *   which lets CSS put them in their "before" state. If JS fails, nothing
 *   is ever hidden.
 * - On every scroll frame, every element whose top has reached 88% of the
 *   viewport height gets `data-revealed`, including everything ABOVE the
 *   viewport. (An IntersectionObserver was used before, but it only reports
 *   elements it sees inside the viewport, so a fast scroll, an anchor jump or
 *   a restored scroll position skipped sections and left them hidden.)
 * - `data-count` numbers count up from 0 to their printed value when revealed,
 *   keeping separators and suffixes ("1,500+").
 * - With prefers-reduced-motion, counts are skipped and CSS reduces the
 *   reveals to a short opacity fade.
 */
export default function ScrollReveal() {
  useEffect(() => {
    const root = document.documentElement
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    // A "mask" heading is clipped to zero height before it reveals, so measure
    // its parent's position instead of its own.
    const pending = Array.from(document.querySelectorAll<HTMLElement>('[data-reveal]:not([data-revealed])')).map(el => ({
      el,
      trigger: el.dataset.reveal === 'mask' && el.parentElement ? el.parentElement : el,
    }))
    if (pending.length === 0) return

    let frame = 0

    function check(animateCounts: boolean) {
      frame = 0
      const line = window.innerHeight * 0.88
      for (let i = pending.length - 1; i >= 0; i--) {
        const { el, trigger } = pending[i]
        if (trigger.getBoundingClientRect().top < line) {
          el.dataset.revealed = ''
          if (animateCounts && !reduce) el.querySelectorAll<HTMLElement>('[data-count]').forEach(countUp)
          pending.splice(i, 1)
        }
      }
      if (pending.length === 0) detach()
    }

    const onScroll = () => { if (!frame) frame = requestAnimationFrame(() => check(true)) }
    function detach() {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      if (frame) cancelAnimationFrame(frame)
    }

    // Whatever is already on screen (or above it, e.g. a restored scroll
    // position) shows immediately: no flash and no replayed counts.
    check(false)
    root.classList.add('reveal-ready')
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)

    return () => {
      detach()
      root.classList.remove('reveal-ready')
    }
  }, [])

  return null
}

function countUp(el: HTMLElement) {
  const text = el.dataset.count ?? el.textContent ?? ''
  const match = text.match(/^([^\d]*)([\d,]+)(.*)$/)
  if (!match) return
  const [, prefix, digits, suffix] = match
  const target = Number(digits.replace(/,/g, ''))
  if (!Number.isFinite(target) || target === 0) return

  const format = (n: number) => prefix + Math.round(n).toLocaleString('en-IN') + suffix
  const duration = 1100
  const start = performance.now()
  // Strong ease-out: most of the climb happens early, then it settles.
  const ease = (t: number) => 1 - Math.pow(1 - t, 4)

  function step(now: number) {
    const t = Math.min(1, (now - start) / duration)
    el.textContent = format(target * ease(t))
    if (t < 1) requestAnimationFrame(step)
    else el.textContent = text
  }
  el.textContent = format(0)
  requestAnimationFrame(step)
}
