import Konva from 'konva'

import type { Nullable, UnknownObject } from './common'

export type HistoryNode = Konva.Stage | Konva.Layer | Konva.Shape | Konva.Group

export interface HistorySnapshot {
  attributes: UnknownObject
  parent: Nullable<Konva.Container>
  previous: Nullable<Konva.Node>
  index: number
}

export interface HistoryState {
  node: HistoryNode
  before: HistorySnapshot
  after: HistorySnapshot
}

export interface HistoryStep {
  states: HistoryState[]
}

export type HistoryAnimation = Omit<Konva.TweenConfig, 'node'>
