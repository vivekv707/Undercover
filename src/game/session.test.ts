import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  beginElimination,
  createSession,
  defaultConfig,
  type GameSession,
} from './session'

const storage = new Map<string, string>()
const localStorageMock = {
  getItem: (key: string) => storage.get(key) ?? null,
  setItem: (key: string, value: string) => storage.set(key, value),
  removeItem: (key: string) => storage.delete(key),
  clear: () => storage.clear(),
}

beforeEach(() => {
  storage.clear()
  vi.stubGlobal('localStorage', localStorageMock)
  vi.spyOn(Math, 'random').mockReturnValue(0.999)
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

const session: GameSession = {
  version: 1,
  config: {
    playerNames: ['A', 'B', 'C', 'D', 'E'],
    undercoverCount: 1,
    mrWhiteCount: 1,
    packIds: ['test'],
    discussionSeconds: 60,
  },
  players: [
    { id: 'a', name: 'A', role: 'civilian', word: 'Coffee', isEliminated: false },
    { id: 'b', name: 'B', role: 'civilian', word: 'Coffee', isEliminated: false },
    { id: 'c', name: 'C', role: 'civilian', word: 'Coffee', isEliminated: false },
    { id: 'd', name: 'D', role: 'undercover', word: 'Tea', isEliminated: false },
    { id: 'e', name: 'E', role: 'mr-white', word: null, isEliminated: false },
  ],
  pair: { civilian: 'Coffee', undercover: 'Tea' },
  pairKey: 'test:Coffee:Tea',
  packId: 'test',
  phase: 'vote',
  revealIndex: 4,
  secretVisible: false,
  round: 1,
  speakerOrder: ['a', 'b', 'c', 'd', 'e'],
  speakerIndex: 4,
  discussionRemaining: 0,
  timerRunning: false,
  voterOrder: ['a', 'b', 'c', 'd', 'e'],
  voterIndex: 4,
  voteReady: false,
  votes: {},
  voteTargetIds: null,
  selectedVote: null,
  tieIds: [],
  eliminatedId: null,
  pendingWinner: null,
  winner: null,
  whiteGuessStatus: 'idle',
}

describe('Mr. White verdict', () => {
  it('marks Mr. White out but defers victory until the final guess', () => {
    const result = beginElimination(session, 'e')

    expect(result.players.find((player) => player.id === 'e')?.isEliminated).toBe(true)
    expect(result.pendingWinner).toBeNull()
    expect(result.phase).toBe('elimination')
  })
})

describe('Undercover role history', () => {
  it('persists the last Undercover assignment and rotates it on replay', () => {
    const firstGame = createSession(defaultConfig)
    const previousUndercover = firstGame.players.find(({ role }) => role === 'undercover')?.name

    const replay = createSession(defaultConfig)

    expect(previousUndercover).toBeDefined()
    expect(replay.players.find(({ role }) => role === 'undercover')?.name)
      .not.toBe(previousUndercover)
  })

  it('replaces role history when the roster changes', () => {
    createSession(defaultConfig)
    const changedRoster = {
      ...defaultConfig,
      playerNames: ['F', ...defaultConfig.playerNames.slice(1)],
    }

    const firstChangedGame = createSession(changedRoster)
    const previousUndercover = firstChangedGame.players.find(({ role }) => role === 'undercover')?.name
    const replay = createSession(changedRoster)

    expect(replay.players.find(({ role }) => role === 'undercover')?.name)
      .not.toBe(previousUndercover)
  })
})