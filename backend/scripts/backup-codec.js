import { randomBytes, scryptSync, createCipheriv, createDecipheriv } from 'node:crypto';
import { createReadStream, createWriteStream } from 'node:fs';
import { appendFile, open, rm } from 'node:fs/promises';
import { pipeline } from 'node:stream/promises';
const MAGIC = Buffer.from('BFBAK01\n');
const HEADER_LENGTH = MAGIC.length + 16 + 12;
const TAG_LENGTH = 16;
function key(passphrase, salt) {
  if (typeof passphrase !== 'string' || passphrase.length < 24) throw new Error('Use a private backup passphrase of at least 24 characters.');
  return scryptSync(passphrase, salt, 32);
}
// No plaintext archive is written during backup. The output file must not already exist.
export async function encryptArchive(input, output, passphrase) {
  const salt = randomBytes(16), iv = randomBytes(12);
  const header = Buffer.concat([MAGIC, salt, iv]);
  const cipher = createCipheriv('aes-256-gcm', key(passphrase, salt), iv);
  cipher.setAAD(header);
  const file = await open(output, 'wx', 0o600);
  try {
    await file.writeFile(header);
    await file.close();
    await pipeline(input, cipher, createWriteStream(output, { flags: 'a', mode: 0o600 }));
    await appendFile(output, cipher.getAuthTag());
  } catch (error) {
    await file.close().catch(() => {});
    await rm(output, { force: true });
    throw error;
  }
}
export async function decryptArchive(input, output, passphrase) {
  const handle = await open(input, 'r');
  let header, tag, size;
  try {
    size = (await handle.stat()).size;
    if (size <= HEADER_LENGTH + TAG_LENGTH) throw new Error('Invalid backup archive.');
    header = Buffer.alloc(HEADER_LENGTH); tag = Buffer.alloc(TAG_LENGTH);
    await handle.read(header, 0, header.length, 0);
    await handle.read(tag, 0, tag.length, size - TAG_LENGTH);
    if (!header.subarray(0, MAGIC.length).equals(MAGIC)) throw new Error('Invalid backup format.');
  } finally { await handle.close(); }
  const decipher = createDecipheriv('aes-256-gcm', key(passphrase, header.subarray(MAGIC.length, MAGIC.length + 16)), header.subarray(MAGIC.length + 16));
  decipher.setAAD(header); decipher.setAuthTag(tag);
  const outputHandle = await open(output, 'wx', 0o600);
  await outputHandle.close();
  try {
    // Authenticate the complete archive before passing any bytes to mongorestore.
    await pipeline(createReadStream(input, { start: HEADER_LENGTH, end: size - TAG_LENGTH - 1 }), decipher, createWriteStream(output, {flags:'w', mode:0o600}));
  } catch {
    await rm(output,{force:true});
    throw new Error('Backup authentication failed (wrong passphrase or damaged file).');
  }
}
