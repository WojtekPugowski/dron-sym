// Transport symulator ↔ panel instruktora – tylko interfejs (docs/architektura-fizyki.md §6).
// Implementacje sieciowe (BroadcastChannelTransport – P13, WebSocketTransport – poza planem)
// nie są częścią P1. Para w pamięci służy wyłącznie testom.

/**
 * @typedef {Object} Transport
 * @property {(msg: TransportMsg) => void} send
 * @property {(handler: (msg: TransportMsg) => void) => () => void} onMessage – zwraca funkcję wypisania
 * @property {() => void} close
 */

/**
 * @typedef {{ kind: 'polecenie', command: object }
 *   | { kind: 'stan', t: number, snapshot: object }
 *   | { kind: 'zdarzenie', event: object }
 *   | { kind: 'katalog', emergencies: object[] }
 *   | { kind: 'hello', role: 'symulator' | 'panel', sessionId: string }} TransportMsg
 */

export const TRANSPORT_MSG_KINDS = Object.freeze(['polecenie', 'stan', 'zdarzenie', 'katalog', 'hello']);

/** Para połączonych transportów w pamięci (test): to, co wyśle `a`, odbiera `b`, i odwrotnie. */
export function createMemoryTransportPair() {
  const make = () => ({ handlers: new Set(), peer: null, closed: false });
  const A = make();
  const B = make();
  A.peer = B;
  B.peer = A;
  const wrap = (end) => ({
    send(msg) {
      if (end.closed) throw new Error('Transport zamknięty');
      if (!TRANSPORT_MSG_KINDS.includes(msg?.kind)) throw new Error(`Nieznany rodzaj wiadomości: ${msg?.kind}`);
      const copy = structuredClone(msg);
      for (const h of end.peer.handlers) h(copy);
    },
    onMessage(handler) {
      end.handlers.add(handler);
      return () => end.handlers.delete(handler);
    },
    close() {
      end.closed = true;
      end.handlers.clear();
    },
  });
  return { a: wrap(A), b: wrap(B) };
}

/**
 * Łączy pętlę z transportem: zdarzenia szyny → `zdarzenie`, `polecenie` → kolejka pętli.
 * Zwraca funkcję rozłączenia. Wysyłka nie wpływa na stan symulacji (subskrybent szyny).
 */
export function bridgeLoop(loop, transport) {
  const offBus = loop.bus.subscribe((event) => transport.send({ kind: 'zdarzenie', event }));
  const offMsg = transport.onMessage((msg) => {
    if (msg.kind === 'polecenie') loop.enqueue(msg.command);
  });
  return () => {
    offBus();
    offMsg();
  };
}
