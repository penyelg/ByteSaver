import React, { createContext, useCallback, useContext, useMemo, useState } from 'react'
import LegalPage from '../pages/LegalPage'

const LegalDialogContext = createContext(null)

export function LegalDialogProvider({ children }) {
  const [policy, setPolicy] = useState(null)
  const openLegal = useCallback((nextPolicy = 'privacy') => setPolicy(nextPolicy), [])
  const closeLegal = useCallback(() => setPolicy(null), [])
  const value = useMemo(() => ({ openLegal }), [openLegal])

  return <LegalDialogContext.Provider value={value}>
    {children}
    <LegalPage open={policy !== null} policyKey={policy || 'privacy'} onClose={closeLegal} />
  </LegalDialogContext.Provider>
}

export function useLegalDialog() {
  const value = useContext(LegalDialogContext)
  if (!value) throw new Error('useLegalDialog must be used inside LegalDialogProvider')
  return value
}
