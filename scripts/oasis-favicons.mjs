import sharp from 'sharp';
import { writeFile } from 'node:fs/promises';

// Use the same artwork as the site header, with a white backing for dark themes.
const icon = size => sharp('images/oasis-logo.png')
  .flatten({ background: 'white' })
  .resize(size, size, { fit: 'contain', background: 'white' })
  .png();

const png = await icon(192).toBuffer();
await writeFile('images/oasis-favicon.png', png);
await icon(180).toFile('apple-touch-icon.png');
await writeFile('favicon.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 192 192"><image width="192" height="192" href="data:image/png;base64,${png.toString('base64')}"/></svg>\n`);

// ICO directory followed by PNG frames at common browser sizes.
const sizes = [16, 32, 48, 96];
const directory = Buffer.alloc(6 + 16 * sizes.length);
directory.writeUInt16LE(1, 2);
directory.writeUInt16LE(sizes.length, 4);
const frames = [directory];
let offset = directory.length;
for (const [i, size] of sizes.entries()) {
  const frame = await icon(size).ensureAlpha().toBuffer();
  const entry = 6 + 16 * i;
  directory[entry] = directory[entry + 1] = size;
  directory.writeUInt16LE(1, entry + 4);
  directory.writeUInt16LE(32, entry + 6);
  directory.writeUInt32LE(frame.length, entry + 8);
  directory.writeUInt32LE(offset, entry + 12);
  frames.push(frame);
  offset += frame.length;
}
await writeFile('favicon.ico', Buffer.concat(frames));
