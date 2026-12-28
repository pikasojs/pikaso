import Konva from 'konva'

import type { Nullable, UnknownObject } from './common'

/**
 * A node that a step can change
 */
export type HistoryNode = Konva.Stage | Konva.Layer | Konva.Shape | Konva.Group

/**
 * What a step keeps of a node, before or after its change
 */
export interface HistorySnapshot {
  /**
   * The attributes that the step changes
   */
  attributes: UnknownObject
  /**
   * The group or the layer of the node
   */
  parent: Nullable<Konva.Container>
  /**
   * The node right below it
   */
  previous: Nullable<Konva.Node>
  /**
   * The position among the nodes of the parent
   */
  index: number
}

/**
 * A node that a step changes
 */
export interface HistoryState {
  node: HistoryNode
  before: HistorySnapshot
  after: HistorySnapshot
}

/**
 * A step of the history
 */
export interface HistoryStep {
  /**
   * The changed nodes
   */
  states: HistoryState[]
}

/**
 * The attributes and the options of an animation, such as `duration`
 */
export type HistoryAnimation = Omit<Konva.TweenConfig, 'node'>
