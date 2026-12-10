import React from 'react'
import { Link, useLocation } from 'react-router-dom'

const links = [
  ['/privacy', 'Privacy policy'],
  ['/terms', 'Terms and conditions'],
  ['/cookies', 'Cookie policy'],
]

export default function LegalLinks({ className = '', activePolicy = null }) {
  const location = useLocation()
  const returnTo = `${location.pathname}${location.search}`

  return <nav className={`legal-links ${className}`.trim()} aria-label="Legal information">
    {links.map(([to, label]) => <Link key={to} to={to} state={{ from: returnTo }} aria-current={activePolicy === to.slice(1) ? 'page' : undefined}>{label}</Link>)}
  </nav>
}
