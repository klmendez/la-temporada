import { createContext, useContext } from 'react'
import type { useBrebAlerts } from './useBrebAlerts'

export const BrebContext = createContext<(ReturnType<typeof useBrebAlerts> & { offline: boolean }) | null>(null)
export const useBreb = () => useContext(BrebContext)
