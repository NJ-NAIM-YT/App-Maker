import zlib from 'zlib';

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

/**
 * Generates a crisp 192x192 RGBA PNG app icon (rounded emerald badge with white "A" mark)
 * using pure Node.js zlib so every built APK always ships with a valid launcher icon.
 */
export function generateDefaultAppIconPng(size = 192): Buffer {
  const raw = Buffer.alloc((size * 4 + 1) * size);
  const cx = size / 2;
  const cy = size / 2;
  const radius = size * 0.22;

  for (let y = 0; y < size; y++) {
    const rowStart = y * (size * 4 + 1);
    raw[rowStart] = 0; // filter byte: None
    for (let x = 0; x < size; x++) {
      const idx = rowStart + 1 + x * 4;

      // Soft rounded-square mask
      const dx = Math.max(Math.abs(x - cx) - (size / 2 - radius), 0);
      const dy = Math.max(Math.abs(y - cy) - (size / 2 - radius), 0);
      const dist = Math.sqrt(dx * dx + dy * dy);
      const inside = dist <= radius;

      if (!inside) {
        raw[idx] = 0;
        raw[idx + 1] = 0;
        raw[idx + 2] = 0;
        raw[idx + 3] = 0;
        continue;
      }

      // Clean geometric Android-style play/app mark (white triangle/A) inside emerald tile
      const nx = (x - cx) / (size * 0.5);
      const ny = (y - cy) / (size * 0.5);

      const outerA =
        ny >= -0.45 &&
        ny <= 0.44 &&
        Math.abs(nx) <= (ny + 0.5) * 0.48 &&
        Math.abs(nx) >= (ny + 0.42) * 0.22;
      const crossbar = ny >= 0.08 && ny <= 0.22 && Math.abs(nx) <= 0.28;
      const isGlyph = outerA || crossbar;

      if (isGlyph) {
        raw[idx] = 255;
        raw[idx + 1] = 255;
        raw[idx + 2] = 255;
        raw[idx + 3] = 255;
      } else {
        // Subtle vertical gradient emerald (#059669 -> #047857)
        const t = y / size;
        raw[idx] = Math.round(5 - t * 1);
        raw[idx + 1] = Math.round(150 - t * 30);
        raw[idx + 2] = Math.round(105 - t * 18);
        raw[idx + 3] = 255;
      }
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // color type: RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const idat = zlib.deflateSync(raw, { level: 9 });

  return Buffer.concat([
    signature,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', idat),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}
