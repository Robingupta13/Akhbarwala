/** Asset-specific v05 cast material IDs exported from original sculpt calls.
 * Original mesh data and animation remain exactly unchanged. The sidecar is
 * bound to exported vertex count and bitwise position/linear-colour fingerprint,
 * so an updated or reordered model cannot silently receive a stale mask.
 */
import { Uint8BufferAttribute } from 'three';
import manifest from '../../assets/characters/v12/background/finish-masks.json' with { type: 'json' };

export const BACKGROUND_FINISH_MANIFEST = manifest;
const validIds = new Set(Object.values(manifest.surfaceIds));

export function decodeBackgroundMask(entry) {
  const bytes = Uint8Array.from(atob(entry.maskRle), c => c.charCodeAt(0));
  const ids = new Uint8Array(entry.vertexCount);
  let i = 0, cursor = 0;
  while (i < bytes.length) {
    const kind = bytes[i++];
    if (!validIds.has(kind)) throw Error('Invalid background finish ID');
    let len = 0, shift = 0, c;
    do {
      if (i >= bytes.length || shift > 21) throw Error('Truncated background finish run');
      c = bytes[i++];
      len += (c & 127) * 2 ** shift;
      shift += 7;
    } while (c & 128);
    if (len < 1 || cursor + len > ids.length) throw Error('Invalid background finish length');
    ids.fill(kind, cursor, cursor + len);
    cursor += len;
  }
  if (cursor !== ids.length) throw Error('Wrong background finish vertex count');
  return ids;
}

/** Fast stable hash of float32 POSITION then linear COLOR_0 in GLB order. */
export function backgroundGeometryFingerprint(geometry) {
  const position = geometry.getAttribute('position'), color = geometry.getAttribute('color');
  if (!(position?.array instanceof Float32Array) || !(color?.array instanceof Float32Array)
      || position.itemSize !== 3 || color.itemSize !== 3 || position.count !== color.count
      || position.isInterleavedBufferAttribute || color.isInterleavedBufferAttribute) return null;
  let hash = 2166136261;
  // Float32Array uses native byte order; use a canonical little-endian view so
  // this matches the GLB accessor even on an unusual big-endian platform.
  const littleEndian = new Uint8Array(new Uint16Array([1]).buffer)[0] === 1;
  const tmp = new DataView(new ArrayBuffer(4));
  for (const attr of [position, color]) {
    const a = attr.array;
    if (littleEndian) {
      for (const byte of new Uint8Array(a.buffer,a.byteOffset,a.byteLength))
        hash = Math.imul(hash ^ byte, 16777619);
    } else {
      for (const value of a) {
        tmp.setFloat32(0, value, true);
        for (let b=0;b<4;b++) hash = Math.imul(hash ^ tmp.getUint8(b), 16777619);
      }
    }
  }
  return (hash >>> 0).toString(16).padStart(8,'0');
}

/**
 * Return existing GLB explicit mask, or attach the matching background mask.
 * Returns null for roles without an authored sidecar / mismatched geometry;
 * consumers can retain their existing fallback. Never changes vertex paint,
 * geometry, skinning, binding matrices, animation or an explicit hero mask.
 */
export function applyBackgroundMask(geometry, role) {
  const explicit = geometry.getAttribute('_finish_id');
  if (explicit) return explicit;
  const entry = manifest.assets[role];
  if (!entry || geometry.getAttribute('position')?.count !== entry.vertexCount
      || backgroundGeometryFingerprint(geometry) !== entry.positionColorFNV1a) return null;
  const mask = new Uint8BufferAttribute(decodeBackgroundMask(entry),1,false);
  geometry.setAttribute('_finish_id',mask);
  return mask;
}
