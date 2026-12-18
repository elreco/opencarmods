import { createContext, useContext } from 'react'

export type StageJob = { src: string; label: string; cancel: () => void }
export type ShowJob = (job?: StageJob) => void
export const StageJobs = createContext<ShowJob | null>(null)
export function useStageJob() {
  const show = useContext(StageJobs)
  if (!show) throw Error('Missing studio stage')
  return show
}
