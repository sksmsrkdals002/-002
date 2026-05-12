type Handler<T> = (data: T) => void;

/**
 * Tiny, typed event emitter — no external deps.
 * Returns an unsubscribe function from .on() for easy cleanup.
 */
export class EventEmitter<Map extends Record<string, unknown>> {
  private h: Partial<{ [K in keyof Map]: Handler<Map[K]>[] }> = {};

  on<K extends keyof Map>(event: K, handler: Handler<Map[K]>): () => void {
    (this.h[event] ??= []).push(handler);
    return () => this.off(event, handler);
  }

  off<K extends keyof Map>(event: K, handler: Handler<Map[K]>): void {
    this.h[event] = this.h[event]?.filter(h => h !== handler);
  }

  emit<K extends keyof Map>(event: K, data: Map[K]): void {
    this.h[event]?.slice().forEach(h => h(data));
  }

  clear(): void { this.h = {}; }
}
