import { useOrbital } from '../store'

/** Shown until the surface maps have arrived. index.html has the same line for before that. */
export function Loading() {
  const loaded = useOrbital((state) => state.loaded)
  return (
    <p className="loading" role="status">
      {loaded ? '' : 'Loading the planets'}
    </p>
  )
}
