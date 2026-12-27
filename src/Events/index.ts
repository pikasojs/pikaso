import type {
  EventListenerCallbackEvent,
  EventListenerNames,
  ListenerCallback,
  Nullable
} from '../types'

interface EventListeners {
  [key: string]: ListenerCallback[]
}

export class Events {
  /**
   * Represents the list of all event listeneres
   */
  private listeners: EventListeners = {}

  /**
   * Represents the events that wait for a deferred action
   */
  private queue: Nullable<Parameters<Events['emit']>[]> = null

  /**
   * Subscribes to one or multiple events
   *
   * @param eventName The event name or array of event names. it can be one of [[EventListenerNames]]
   * @param callback The callback [[EventListenerCallbackEvent]]
   */
  public on(
    eventName: EventListenerNames | EventListenerNames[],
    callback: ListenerCallback
  ) {
    const list = Array.isArray(eventName) ? eventName : [eventName]

    list.forEach(name => {
      if (!this.listeners[name]) {
        this.listeners[name] = []
      }

      this.listeners[name].push(callback)
    })
  }

  /**
   * UnSubscribes from one or multiple events
   *
   * @param eventName The event name. it can be one of [[EventListenerNames]]
   * @param callback The callback [[EventListenerCallbackEvent]]
   */
  public off(
    eventName: EventListenerNames | EventListenerNames[],
    callback: ListenerCallback
  ) {
    const list = Array.isArray(eventName) ? eventName : [eventName]

    list.forEach(name => {
      if (!this.listeners[name]) {
        return
      }

      const index = this.listeners[name].indexOf(callback)
      if (index > -1) {
        this.listeners[name].splice(index, 1)
      }
    })
  }

  /**
   * Emits an event to all subscribers of that event
   *
   * @param eventName The event Name [[EventListenerNames]]
   * @param data The event data [[EventListenerCallbackEvent]]
   */
  public emit(
    eventName: EventListenerNames,
    data?: EventListenerCallbackEvent
  ) {
    if (this.queue) {
      this.queue.push([eventName, data])
      return
    }

    if (!this.listeners[eventName] && !this.listeners['*']) {
      return
    }

    const events = ['*', eventName]

    events.forEach(name => {
      this.listeners[name]?.forEach(fn => {
        fn({
          name: eventName,
          ...data
        })
      })
    })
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
    const queue: Parameters<Events['emit']>[] = []

    this.queue = queue

    try {
      action()
    } finally {
      this.queue = null
    }

    queue.forEach(([eventName, data]) => this.emit(eventName, data))
  }
}
