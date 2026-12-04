import {
  compressToEncodedURIComponent,
  decompressFromEncodedURIComponent
} from 'lz-string';

export function encodeComponents(components: unknown[]): string {
  const json = JSON.stringify(components);
  return compressToEncodedURIComponent(json);
}

export function decodeComponents(value: string): unknown[] | null {
  try {
    let json = decompressFromEncodedURIComponent(value);
    if (!json) {
      if (typeof globalThis.atob === 'function') {
        const bytes = Uint8Array.from(globalThis.atob(value), (char) =>
          char.charCodeAt(0)
        );
        json =
          typeof globalThis.TextDecoder === 'function'
            ? new globalThis.TextDecoder('utf-8', { fatal: true }).decode(bytes)
            : decodeURIComponent(
                Array.from(
                  bytes,
                  (byte) => `%${byte.toString(16).padStart(2, '0')}`
                ).join('')
              );
      } else {
        json = Buffer.from(value, 'base64').toString('utf-8');
      }
    }
    return JSON.parse(json);
  } catch (_err) {
    console.warn('Failed to decode shared state');
    return null;
  }
}
