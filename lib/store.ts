import { create } from 'zustand'
import { itemById, items, type Action, type ItemId } from './content'

const RANDOM: Action[] = ['rage', 'rage', 'work', 'shout', 'yawn', 'angry', 'checklist', 'steth', 'coffee', 'spray', 'read', 'pilates']

/** The colours visitors can pick for the two stage lamps. */
export const LIGHTS = ['white', 'blue', 'yellow', 'rainbow', 'off'] as const
export type Light = (typeof LIGHTS)[number]

type State = {
  selected: ItemId | null
  hovered: ItemId | null
  tested: Partial<Record<ItemId, true>>
  action: Action
  /** Goes up each time an action starts, so the same action can restart. */
  run: number
  line: number
  squashed: number
  /** The flashing stage lamps. */
  lights: Light
  select: (id: ItemId | null) => void
  hover: (id: ItemId | null) => void
  play: (a: Action) => void
  playRandom: () => void
  nextLine: () => void
  squash: () => void
  setLights: (l: Light) => void
  /** Moves on to the next colour, for clicks on a lamp. */
  nextLights: () => void
}

export const useStore = create<State>((set, get) => ({
  selected: null,
  hovered: null,
  tested: {},
  action: 'wave',
  run: 0,
  line: 0,
  squashed: 0,
  lights: 'white',
  select: (id) =>
    set((s) =>
      id
        ? { selected: id, tested: { ...s.tested, [id]: true }, action: itemById[id].action, run: s.run + 1, line: 0 }
        : { selected: null, action: 'idle', run: s.run + 1, line: 0 },
    ),
  hover: (hovered) => set({ hovered }),
  play: (action) => set((s) => ({ action, run: s.run + 1, line: 0 })),
  playRandom: () => {
    const pool = RANDOM.filter((a) => a !== get().action)
    get().play(pool[Math.floor(Math.random() * pool.length)])
  },
  nextLine: () => set((s) => ({ line: s.line + 1 })),
  setLights: (lights) => set({ lights }),
  nextLights: () => set((s) => ({ lights: LIGHTS[(LIGHTS.indexOf(s.lights) + 1) % LIGHTS.length] })),
  squash: () => set((s) => ({ squashed: s.squashed + 1 })),
}))

export const allTested = (t: State['tested']) => items.every((i) => t[i.id])
