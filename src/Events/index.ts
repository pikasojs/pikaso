import type {
  EventListenerNames,
  EventPayloads,
  ListenerCallback,
  Nullable,
  SubscribedEvents
} from '../types'

interface Subscription {
  // a method also accepts the callbacks of a single event
  callback(event: { name: string; shapes?: unknown; data?: unknown }): void
}

/**
 * Subscribes to the events of the editor and emits them. It is available as
 * `editor.events`
 */
export class Events {
  /**
   * Represents the list of all event listeners
   */
  private readonly listeners: Partial<
    Record<EventListenerNames, Subscription[]>
  > = {}

  /**
   * Represents the events that wait for a deferred action
   */
  private queue: Nullable<(() => void)[]> = null

  /**
   * Subscribes to one or multiple events
   *
   * @param eventName The name or the names of the events. `*` stands for all of
   * them. See [[EventListenerNames]]
   * @param callback The [[ListenerCallback]]
   * @returns A function that unsubscribes the callback again
   */
  public on<Name extends EventListenerNames>(
    eventName: Name | Name[],
    callback: ListenerCallback<SubscribedEvents<Name>>
  ) {
    const list = Array.isArray(eventName) ? eventName : [eventName]

    list.forEach(name => {
      this.listeners[name] = [...(this.listeners[name] ?? []), { callback }]
    })

    return () => this.off(eventName, callback)
  }

  /**
   * Unsubscribes from one or multiple events
   *
   * @param eventName The name or the names of the events
   * @param callback The [[ListenerCallback]]
   */
  public off<Name extends EventListenerNames>(
    eventName: Name | Name[],
    callback: ListenerCallback<SubscribedEvents<Name>>
  ) {
    const list = Array.isArray(eventName) ? eventName : [eventName]

    list.forEach(name => {
      const listeners = this.listeners[name] ?? []
      const removed = listeners.find(item => item.callback === callback)

      this.listeners[name] = listeners.filter(item => item !== removed)
    })
  }

  /**
   * Emits an event to all subscribers of that event
   *
   * @param eventName The name of the event
   * @param payload The content of the event [[EventPayloads]]
   */
  public emit<Name extends keyof EventPayloads>(
    eventName: Name,
    payload: EventPayloads[Name]
  ) {
    if (this.queue) {
      this.queue.push(() => this.emit(eventName, payload))
      return
    }

    const event = { name: eventName, ...payload }
    const names: EventListenerNames[] = ['*', eventName]

    names.forEach(name =>
      this.listeners[name]?.forEach(listener => {
        // another listener can unsubscribe this one
        if (this.listeners[name]?.includes(listener)) {
          listener.callback(event)
        }
      })
    )
  }

  /**
   * Runs an action and emits its events after it finishes. The events are
   * dropped if the action throws
   *
   * @param action The function that emits the events
   *
   * @internal
   */
  public defer(action: () => void) {
    const queue: (() => void)[] = []

    this.queue = queue

    try {
      action()
    } finally {
      this.queue = null
    }

    queue.forEach(emit => emit())
  }
}
