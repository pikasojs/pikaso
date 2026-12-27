import type { LabelModel } from '../shape/models/LabelModel'
import type { TextModel } from '../shape/models/TextModel'
import type { ShapeModel } from '../shape/ShapeModel'

import type { Dimensions, Nullable, Point } from './common'
import type { CropOptions } from './cropper'
import type { FilterFunctions, Filters } from './filters'
import type { TextSelection } from './text-styles'

export interface EmptyPayload {
  shapes?: undefined
  data?: undefined
}

export interface DataPayload<Content> {
  shapes?: undefined
  data: Content
}

export interface ShapesPayload<Shape = ShapeModel> {
  shapes: Shape[]
  data?: undefined
}

export interface ShapesDataPayload<Content, Shape = ShapeModel> {
  shapes: Shape[]
  data: Content
}

export interface HistoryEventData {
  step: number
  total: number
  canUndo: boolean
  canReset: boolean
  canRedo: boolean
}

/**
 * The content of each event
 */
export interface EventPayloads {
  'board:rescale': DataPayload<{ transform: string }>
  'board:zoom': DataPayload<Point & { scale: number }>
  'board:change-active-drawing': DataPayload<{ type: Nullable<string> }>
  'shape:create': ShapesPayload
  'shape:dragstart': ShapesPayload
  'shape:dragmove': ShapesPayload
  'shape:dragend': ShapesPayload
  'shape:delete': ShapesPayload
  'shape:rotate': ShapesPayload
  'shape:destroy': ShapesPayload
  'shape:undelete': ShapesPayload
  'shape:selectable': ShapesDataPayload<{ selectable: boolean }>
  'group:create': DataPayload<{ groupName: string }>
  'group:delete': DataPayload<{ groupName: string }>
  'group:undelete': DataPayload<{ groupName: string }>
  'group:destroy': DataPayload<{ groupName: string }>
  'group:attach': ShapesDataPayload<{ groupName: string }>
  'group:detach': ShapesDataPayload<{ groupName: string }>
  'group:ungroup': DataPayload<{ groupName: string }>
  'label:update-text': ShapesDataPayload<{ text: string }, LabelModel>
  'text:update-text': ShapesDataPayload<{ text: string }, TextModel>
  'text:editstart': ShapesPayload<LabelModel | TextModel>
  'text:editend': ShapesPayload<LabelModel | TextModel>
  'text:select': ShapesDataPayload<TextSelection, LabelModel | TextModel>
  'flip:x': ShapesPayload
  'flip:y': ShapesPayload
  'history:create': DataPayload<HistoryEventData>
  'history:undo': DataPayload<HistoryEventData>
  'history:redo': DataPayload<HistoryEventData>
  'history:reset': DataPayload<HistoryEventData>
  'selection:change': ShapesPayload
  'selection:move': ShapesDataPayload<{ axis: 'x' | 'y'; value: number }>
  'selection:dragstart': ShapesPayload
  'selection:dragmove': ShapesPayload
  'selection:dragend': ShapesPayload
  'selection:transformstart': ShapesPayload
  'selection:transform': ShapesPayload
  'selection:transformend': ShapesPayload
  'selection:delete': ShapesPayload
  'filter:add': ShapesDataPayload<{ filters: Filters | Filters[] }>
  'filter:remove': ShapesDataPayload<{
    filters: FilterFunctions | FilterFunctions[]
  }>
  'rotation:straighten': EmptyPayload
  'rotation:transform': EmptyPayload
  crop: DataPayload<{
    options: Partial<CropOptions>
    rect: Dimensions & Point
  }>
}

/**
 * The names that a listener can subscribe to. `*` stands for all events
 */
export type EventListenerNames = '*' | keyof EventPayloads

/**
 * The names of the events that a subscription gets
 */
export type SubscribedEvents<Name extends EventListenerNames> =
  Name extends keyof EventPayloads ? Name : keyof EventPayloads

/**
 * The event that a listener gets. It is any of the events by default
 */
export type EventListenerCallbackEvent<
  Name extends keyof EventPayloads = keyof EventPayloads
> = {
  [Key in Name]: { name: Key } & EventPayloads[Key]
}[Name]

export type ListenerCallback<
  Name extends keyof EventPayloads = keyof EventPayloads
> = (event: EventListenerCallbackEvent<Name>) => void

export interface IEmitter {
  emit: (eventName: string, data: object) => void
}
