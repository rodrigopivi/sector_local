// Public API for story progression. See README.md in this directory.
export { PARTS, SEALS, ITEMS } from './types'
export type {
  Part, SealId, SealState, Seals, ItemId, Light, Mood, Spawn, Location,
  StoryEvent, StoryEventType, ProgressState, Objective, Rejection, Transition,
  Outcome, CheckpointWrite, LoadStatus, LoadResult, StorageLike,
} from './types'
export {
  DEFAULT_CONFIG, DEFAULT_SPAWNS, DEFAULT_MOODS, PENDING_FACTS,
  createConfig, unverifiedLocations,
} from './config'
export type { ProgressionConfig, ConfigOverrides } from './config'
export {
  TRANSITIONS, EVENT_PART, isPart, startOf, parseEvent, eventKey, apply,
  objectiveOf, moodOf, spawnOf,
} from './machine'
export {
  SCHEMA, VERSION, MAX_BYTES, encodeCheckpoint, decodeCheckpoint, checkpointStore, defaultStorage,
} from './storage'
export type { CheckpointV1, CheckpointStore, StorageSource } from './storage'
export { createProgression } from './controller'
export type { Progression, ProgressionOptions, DispatchResult, Change, Listener } from './controller'
