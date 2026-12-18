// Small OOXML-only ZIP transport. Read stored/deflated entries, write stored
// entries. Never materialize an archive on disk or pass names to a filesystem.
const MiB = 1024 ** 2;
export const maxFile = 16 * MiB;
const single = 4 * MiB, selected = 12 * MiB, total = 64 * MiB;
const decode = new TextDecoder('utf-8', {fatal: true});
const encode = new TextEncoder();
const bad = 'Gói Office bị hỏng hoặc không được hỗ trợ.';
const big = 'Gói Office quá lớn để xử lý cục bộ.';
const crcTable = Uint32Array.from({length: 256}, (_, n) => {
  for (let bit = 0; bit < 8; ++bit) n = (n >>> 1) ^ (n & 1 ? 0xedb88320 : 0);
  return n;
});

function check(ok, message = bad) {
  if (!ok) throw Error(message);
}
export function crc32(bytes) {
  let crc = 0xffffffff;
  for (const b of bytes) crc = (crc >>> 8) ^ crcTable[(b ^ crc) & 255];
  return (crc ^ 0xffffffff) >>> 0;
}
function validName(name) {
  check(name.length && name.length <= 512 && !/[:\\\x00-\x1f%?#]/.test(name));
  check(name.replace(/\/$/, '').split('/').every(s => s && s !== '.' && s !== '..'));
  check(!/(?:^|\/)(?:vbaProject(?:Signature)?\.bin|activeX|macrosheets)(?:$|\/)/i.test(name),
    'Không hỗ trợ tệp có macro hoặc ActiveX.');
}

// Check the actual stream length too. A declared length cannot be trusted
// when reserving output space for data supplied by an arbitrary file.
async function inflate(data, size) {
  check(typeof DecompressionStream === 'function',
    'Trình duyệt chưa hỗ trợ giải nén cục bộ. Hãy dùng phiên bản mới hơn.');
  const output = new Uint8Array(size);
  const reader = new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
  let cursor = 0;
  try {
    while (true) {
      const {value, done} = await reader.read();
      if (done) break;
      check(cursor + value.byteLength <= size);
      output.set(value, cursor);
      cursor += value.byteLength;
    }
  } finally {
    await reader.cancel().catch(() => {});
  }
  check(cursor === size);
  return output;
}

// Keep output readable by the same parser. A valid byte count alone allows
// huge numbers of empty elements and disproportionate main-thread DOM work.
function checkXml(xml) {
  check(!/<!DOCTYPE|<!ENTITY|<\?xml-stylesheet|[\u0000-\u0008\u000b\u000c\u000e-\u001f]/i.test(xml),
    'Tệp chứa XML không được phép.');
  let tags = 0;
  for (let p = 0; p < xml.length; p++) if (xml[p] === '<' && ++tags > 200000) throw Error(big);
}

export async function readZip(blob, choose) {
  check(blob.size <= maxFile, 'Tệp Office vượt giới hạn 16 MiB.');
  check(blob.size >= 22);
  const view = new DataView(await blob.arrayBuffer());
  const u16 = pos => view.getUint16(pos, true);
  const u32 = pos => view.getUint32(pos, true);
  const str = (pos, length) => decode.decode(new Uint8Array(view.buffer, pos, length));
  let end = view.byteLength - 22;
  const min = Math.max(0, end - 65535);
  while (end >= min && (u32(end) !== 0x06054b50 || end + 22 + u16(end + 20) !== view.byteLength)) end--;
  check(end >= min && u32(end + 4) === 0);
  const count = u16(end + 10), directory = u32(end + 16);
  check(count && count <= 1024, big);
  check(u16(end + 8) === count && directory + u32(end + 12) === end);
  const names = new Set(), entries = [];
  let all = 0, picked = 0, binary = 0, pos = directory;
  for (let i = 0; i < count; ++i) {
    check(pos + 46 <= end && u32(pos) === 0x02014b50);
    const flags = u16(pos + 8), method = u16(pos + 10);
    check(!(flags & ~0x80e) && [0, 8].includes(method) && !u16(pos + 34),
      'Chỉ hỗ trợ tệp Office không mã hóa, nén kiểu ZIP thông thường.');
    const crc = u32(pos + 16), compressed = u32(pos + 20), size = u32(pos + 24);
    const length = u16(pos + 28), local = u32(pos + 42);
    check(local + 30 <= directory && u32(local) === 0x04034b50);
    if (!(flags & 8)) check(u32(local + 14) === crc && u32(local + 18) === compressed && u32(local + 22) === size);
    check(u16(local + 6) === flags && u16(local + 8) === method && u16(local + 26) === length);
    const start = local + 30 + length + u16(local + 28);
    check(start + compressed <= directory && (method === 8 || compressed === size));
    check(pos + 46 + length <= end && length <= 2048);
    const name = str(pos + 46, length);
    validName(name);
    check(!names.has(name) && str(local + 30, length) === name);
    names.add(name);
    all += size;
    check(all <= total, big);
    entries.push({name, start, compressed, size, crc, method});
    pos += 46 + length + u16(pos + 30) + u16(pos + 32);
  }
  check(pos === end);
  const parts = new Map();
  for (const {name, start, compressed, size, crc, method} of entries) {
    const format = choose(name, names, size);
    if (!format) continue;
    if (format === 'image') binary += size;
    else picked += size;
    check(size <= single && picked <= selected && binary <= 10 * MiB, big);
    const raw = new Uint8Array(view.buffer, start, compressed);
    const plain = method === 8 ? await inflate(raw, size) : raw;
    check(crc32(plain) === crc);
    if (format === 'image') {
      parts.set(name, plain);
      continue;
    }
    const xml = decode.decode(plain);
    checkXml(xml);
    parts.set(name, xml);
  }
  return parts;
}

function header(size, signature) {
  const v = new DataView(new ArrayBuffer(size));
  v.setUint32(0, signature, true);
  return v;
}

export function writeZip(parts, type) {
  check(parts.size && parts.size <= 1024, big);
  const files = [], central = [];
  let offset = 0, length = 0, xmlSize = 0;
  for (const [key, content] of parts) {
    validName(key);
    const name = encode.encode(key), body = typeof content === 'string' ? encode.encode(content) : content;
    check(body instanceof Uint8Array && body.length <= single && offset + body.length <= maxFile, big);
    if (typeof content === 'string') {
      checkXml(content);
      check((xmlSize += body.length) <= selected, big);
    }
    const local = header(30, 0x04034b50);
    const dir = header(46, 0x02014b50);
    dir.setUint16(4, 20, true);
    local.setUint16(4, 20, true);
    local.setUint16(6, 0x800, true);
    local.setUint16(12, 0x21, true); // DOS date 1980-01-01.
    local.setUint32(14, crc32(body), true);
    local.setUint32(18, body.length, true);
    local.setUint32(22, body.length, true);
    local.setUint16(26, name.length, true);
    new Uint8Array(dir.buffer, 6, 24).set(new Uint8Array(local.buffer, 4, 24));
    dir.setUint32(42, offset, true);
    central.push(dir, name);
    files.push(local, name, body);
    length += dir.byteLength + name.length;
    offset += local.byteLength + name.length + body.length;
  }
  const end = header(22, 0x06054b50);
  end.setUint16(8, parts.size, true);
  end.setUint16(10, parts.size, true);
  end.setUint32(12, length, true);
  end.setUint32(16, offset, true);
  check(offset + length + end.byteLength <= maxFile, big);
  return new Blob([...files, ...central, end], {type});
}
