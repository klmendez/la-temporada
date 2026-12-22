import { useSyncExternalStore, type ReactNode } from 'react'
import { BrebCelebration } from './BrebNotices'
import { BrebContext } from './brebContext'
import { useBrebAlerts } from './useBrebAlerts'

function subscribe(update: () => void) {
  window.addEventListener('online', update)
  window.addEventListener('offline', update)
  return () => {
    window.removeEventListener('online', update)
    window.removeEventListener('offline', update)
  }
}

export default function BrebProvider({ children }: { children: ReactNode }) {
  const offline = useSyncExternalStore(subscribe, () => !navigator.onLine)
  const alerts = useBrebAlerts(offline)
  const notice = alerts.queue[0]
  return <BrebContext.Provider value={{ ...alerts, offline }}>
    {children}
    {notice && <BrebCelebration key={notice.id} notice={notice} dismiss={alerts.dismiss} hasNext={alerts.queue.length > 1} />}
  </BrebContext.Provider>
}
