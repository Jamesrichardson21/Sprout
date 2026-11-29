export interface GameProps {
  onDone: () => void
  onExit: () => void
  rounds?: number
  /** Optional target (sound id, shape id ...) when a session step wants a specific item. */
  focus?: string
}
