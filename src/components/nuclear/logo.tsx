'use client'

import { useState } from 'react'

/** Company logo from its site's icon (via Google's favicon service), with a monogram fallback. */
export function Logo({ name, site, size = 32 }: { name: string; site?: string; size?: number }) {
  const [failed, setFailed] = useState(false)
  const domain = site ? new URL(site).hostname.replace(/^www\./, '') : null
  const box = { width: size, height: size }

  if (!domain || failed) {
    return (
      <span className="logo grid shrink-0 place-items-center text-xs font-bold text-(--muted)" style={box} aria-hidden>
        {name.charAt(0).toUpperCase()}
      </span>
    )
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      className="logo shrink-0 object-contain"
      style={box}
      src={`https://www.google.com/s2/favicons?domain=${domain}&sz=64`}
      alt=""
      loading="lazy"
      onError={() => setFailed(true)}
    />
  )
}
