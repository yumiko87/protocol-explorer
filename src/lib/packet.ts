// ─────────────────────────────────────────────────────────────────────────────
// Packet building helpers. Every lesson builds its packets byte by byte with these,
// so the inspector can show a decoded field tree next to a real hex dump.
//
//   const pkt = tcpFrame(HOME_OUT, { sport: 52344, dport: 80, seq: 0, flags: 'SYN' })
//
// Byte value -1 = "the lesson can't show this byte" (encrypted / random / file data).
// ─────────────────────────────────────────────────────────────────────────────
import type { ColorKey, Field, Layer, Txt } from '../types'
import { L } from './text'

export type Bytes = number[]

// ── well-known addresses used across lessons ────────────────────────────────
export const MAC = {
  laptop: '00:00:5e:00:53:10',
  router: '00:00:5e:00:53:01',
  nas: '00:00:5e:00:53:20',
  tv: '00:00:5e:00:53:30',
  ap: '00:00:5e:00:53:02',
  isp: '00:00:5e:00:53:fe',
  server: '00:00:5e:00:53:40',
  broadcast: 'ff:ff:ff:ff:ff:ff',
}
export const IP = {
  laptop: '192.168.1.10',
  router: '192.168.1.1',
  publicHome: '198.51.100.7',
  dns: '8.8.8.8',
  web: '203.0.113.10',
}

// ── byte helpers ─────────────────────────────────────────────────────────────
export const u8 = (n: number): Bytes => [n & 0xff]
export const u16 = (n: number): Bytes => [(n >>> 8) & 0xff, n & 0xff]
export const u24 = (n: number): Bytes => [(n >>> 16) & 0xff, (n >>> 8) & 0xff, n & 0xff]
export const u32 = (n: number): Bytes => [(n >>> 24) & 0xff, (n >>> 16) & 0xff, (n >>> 8) & 0xff, n & 0xff]
/** Little-endian 16/32-bit (SMB, WireGuard …). */
export const u16le = (n: number): Bytes => [n & 0xff, (n >>> 8) & 0xff]
export const u32le = (n: number): Bytes => [n & 0xff, (n >>> 8) & 0xff, (n >>> 16) & 0xff, (n >>> 24) & 0xff]
/** 'de ad be ef' or 'deadbeef' → bytes. '??' → -1 (unknown). */
export const hex = (s: string): Bytes => {
  const clean = s.replace(/[\s:.-]/g, '')
  const out: Bytes = []
  for (let i = 0; i < clean.length; i += 2) {
    const pair = clean.slice(i, i + 2)
    out.push(pair === '??' ? -1 : parseInt(pair, 16))
  }
  return out
}
/** ASCII / UTF-8 text → bytes. */
export const ascii = (s: string): Bytes => Array.from(new TextEncoder().encode(s))
/** n unknown bytes (encrypted, random or file contents). */
export const unknown = (n: number): Bytes => new Array(Math.max(0, n)).fill(-1)
/** n zero bytes. */
export const zeros = (n: number): Bytes => new Array(Math.max(0, n)).fill(0)
/** Deterministic pseudo-random bytes (for "example" nonces that we still want to show). */
export const pseudo = (n: number, seed = 7): Bytes => {
  let x = seed * 2654435761 >>> 0
  const out: Bytes = []
  for (let i = 0; i < n; i++) {
    x ^= x << 13; x >>>= 0
    x ^= x >>> 17
    x ^= x << 5; x >>>= 0
    out.push(x & 0xff)
  }
  return out
}
export const ipBytes = (ip: string): Bytes => ip.split('.').map((p) => parseInt(p, 10) & 0xff)
export const macBytes = (mac: string): Bytes => mac.split(':').map((p) => parseInt(p, 16))
/** Expand an IPv6 address (supports ::). */
export const ip6Bytes = (ip: string): Bytes => {
  const [head, tail] = ip.split('::')
  const h = head ? head.split(':') : []
  const t = tail !== undefined && tail !== '' ? tail.split(':') : []
  const groups = tail !== undefined ? [...h, ...new Array(8 - h.length - t.length).fill('0'), ...t] : h
  return groups.flatMap((g) => u16(parseInt(g || '0', 16)))
}
export const hexOf = (b: Bytes): string => b.map((x) => (x < 0 ? '··' : x.toString(16).padStart(2, '0'))).join(' ')
export const h16 = (n: number) => '0x' + n.toString(16).padStart(4, '0')
export const h8 = (n: number) => '0x' + n.toString(16).padStart(2, '0')
export const h32 = (n: number) => '0x' + (n >>> 0).toString(16).padStart(8, '0')

/** Internet checksum (RFC 1071). Unknown bytes count as 0. */
export const inetChecksum = (b: Bytes): number => {
  let sum = 0
  for (let i = 0; i < b.length; i += 2) {
    const hi = Math.max(0, b[i])
    const lo = i + 1 < b.length ? Math.max(0, b[i + 1]) : 0
    sum += (hi << 8) | lo
  }
  while (sum >> 16) sum = (sum & 0xffff) + (sum >> 16)
  return ~sum & 0xffff
}

// ── generic layer builder ────────────────────────────────────────────────────
export interface FieldSpec {
  name: Txt
  /** Bytes for the field: an array, or a hex string like '08 00'. Omit for a zero-length annotation. */
  bytes?: Bytes | string
  /** Displayed value. Default: hex of the bytes. */
  value?: string
  desc?: Txt
  example?: boolean
}

/** F(name, bytes, value?, desc?, example?) — shorthand for a FieldSpec. */
export const F = (name: Txt, bytes: Bytes | string, value?: string, desc?: Txt, example?: boolean): FieldSpec => ({
  name,
  bytes,
  value,
  desc,
  example,
})

/** Build a Layer from field specs. Bytes are concatenated in order. */
export const layer = (
  name: string,
  color: ColorKey,
  specs: FieldSpec[],
  opts: { short?: string; summary?: string } = {},
): Layer => {
  const bytes: Bytes = []
  const fields: Field[] = []
  for (const s of specs) {
    const b = s.bytes === undefined ? [] : typeof s.bytes === 'string' ? hex(s.bytes) : s.bytes
    bytes.push(...b)
    fields.push({
      name: s.name,
      value: s.value ?? (b.length ? (b.length > 16 ? hexOf(b.slice(0, 16)) + ' …' : hexOf(b)) : ''),
      desc: s.desc,
      len: b.length,
      example: s.example,
    })
  }
  return { name, short: opts.short, summary: opts.summary, color, bytes, fields }
}

/** A layer whose content cannot be shown (encrypted / file data). */
export const opaque = (name: string, color: ColorKey, n: number, desc?: Txt, value?: string): Layer =>
  layer(name, color, [{ name: L('Encrypted data', 'Dữ liệu mã hoá'), bytes: unknown(n), value: value ?? `${n} bytes`, desc }])

/**
 * A text protocol layer (HTTP, SMTP, FTP, SIP …). Each line becomes a field.
 * `Header: value` lines are split into name/value; the first line is named `firstLine`.
 * Lines are joined with CRLF; a final CRLF is appended to every line.
 * `body` adds extra bytes after the blank line (text, or a number of unknown bytes).
 */
export const textLayer = (
  name: string,
  color: ColorKey,
  lines: string[],
  opts: {
    firstLine?: Txt
    descs?: Record<string, Txt>
    body?: string | number
    bodyName?: Txt
    bodyDesc?: Txt
    blankLine?: boolean
    short?: string
    summary?: string
  } = {},
): Layer => {
  const specs: FieldSpec[] = []
  lines.forEach((line, i) => {
    const m = /^([A-Za-z0-9-]+): (.*)$/.exec(line)
    if (i === 0 || !m) {
      specs.push({
        name: i === 0 ? opts.firstLine ?? L('First line', 'Dòng đầu') : L('Line', 'Dòng'),
        bytes: ascii(line + '\r\n'),
        value: line,
        desc: opts.descs?.[line] ?? (i === 0 ? undefined : opts.descs?.[line.split(' ')[0]]),
      })
    } else {
      specs.push({ name: m[1], bytes: ascii(line + '\r\n'), value: m[2], desc: opts.descs?.[m[1]] })
    }
  })
  if (opts.blankLine !== false && (opts.body !== undefined || opts.blankLine)) {
    specs.push({ name: L('End of headers', 'Hết phần header'), bytes: ascii('\r\n'), value: '\\r\\n', desc: L('A blank line ends the headers.', 'Một dòng trống kết thúc phần header.') })
  }
  if (opts.body !== undefined) {
    const b = typeof opts.body === 'number' ? unknown(opts.body) : ascii(opts.body)
    specs.push({
      name: opts.bodyName ?? L('Body', 'Nội dung'),
      bytes: b,
      value: typeof opts.body === 'number' ? `${opts.body} bytes` : opts.body.length > 60 ? opts.body.slice(0, 57) + '…' : opts.body,
      desc: opts.bodyDesc,
    })
  }
  return layer(name, color, specs, { short: opts.short, summary: opts.summary })
}

// ── link layer ───────────────────────────────────────────────────────────────
const ETHERTYPE: Record<number, string> = {
  0x0800: 'IPv4',
  0x86dd: 'IPv6',
  0x0806: 'ARP',
  0x8863: 'PPPoE Discovery',
  0x8864: 'PPPoE Session',
  0x888e: '802.1X (EAPOL)',
}
const MAC_NAMES: Record<string, Txt> = {
  [MAC.laptop]: L("The laptop's network card.", 'Card mạng của laptop.'),
  [MAC.router]: L('The router: anything beyond the home network goes to it first.', 'Router: mọi thứ ra ngoài mạng nhà đều đi qua nó trước.'),
  [MAC.broadcast]: L('Broadcast: every device on the network receives it.', 'Quảng bá: mọi thiết bị trong mạng đều nhận.'),
}

export interface EthOpts {
  src: string
  dst: string
  /** EtherType; default guessed from the next layer name. */
  type?: number
  srcDesc?: Txt
  dstDesc?: Txt
  /** Pad to the 60-byte Ethernet minimum (default true). */
  pad?: boolean
}

/** Wrap inner layers in an Ethernet II header (adds padding up to 60 bytes). */
export const ethernet = (o: EthOpts, inner: Layer[]): Layer[] => {
  const first = inner[0]?.name ?? ''
  const type =
    o.type ??
    (first.startsWith('IPv6') ? 0x86dd : first.startsWith('ARP') ? 0x0806 : first.startsWith('EAPOL') || first.startsWith('802.1X') ? 0x888e : 0x0800)
  const eth = layer(
    'Ethernet II',
    'grey',
    [
      F(L('Destination', 'Đích'), macBytes(o.dst), o.dst, o.dstDesc ?? MAC_NAMES[o.dst], o.dst !== MAC.broadcast && !o.dst.startsWith('01:00:5e') && !o.dst.startsWith('33:33')),
      F(L('Source', 'Nguồn'), macBytes(o.src), o.src, o.srcDesc ?? MAC_NAMES[o.src], true),
      F(L('Type', 'Loại'), u16(type), `${h16(type)} (${ETHERTYPE[type] ?? '?'})`, L('What the frame carries.', 'Khung mang dữ liệu gì.')),
    ],
    { short: 'Eth', summary: `${o.src} → ${o.dst}` },
  )
  const out = [eth, ...inner]
  const total = out.reduce((n, l) => n + l.bytes.length, 0)
  if (o.pad !== false && total < 60) {
    out.push(
      layer('Padding', 'grey', [F(L('Padding', 'Đệm'), zeros(60 - total), `${60 - total} bytes`, L('Ethernet frames are at least 60 bytes, so short ones are padded with zeros.', 'Khung Ethernet tối thiểu 60 byte nên khung ngắn được đệm thêm số 0.'))], { short: 'Pad' }),
    )
  }
  return out
}

/** ARP request / reply. */
export const arp = (o: { op: 'request' | 'reply'; senderMac: string; senderIp: string; targetMac: string; targetIp: string }): Layer =>
  layer(
    'ARP',
    'blue',
    [
      F(L('Hardware type', 'Loại phần cứng'), '00 01', '1 (Ethernet)'),
      F(L('Protocol type', 'Loại giao thức'), '08 00', '0x0800 (IPv4)'),
      F(L('Sizes', 'Kích thước'), '06 04', L('6, 4', '6, 4').en, L('MAC addresses are 6 bytes, IPv4 addresses 4.', 'Địa chỉ MAC dài 6 byte, IPv4 dài 4 byte.')),
      F(L('Operation', 'Thao tác'), u16(o.op === 'request' ? 1 : 2), o.op === 'request' ? '1 (request)' : '2 (reply)'),
      F(L('Sender MAC', 'MAC người gửi'), macBytes(o.senderMac), o.senderMac),
      F(L('Sender IP', 'IP người gửi'), ipBytes(o.senderIp), o.senderIp),
      F(L('Target MAC', 'MAC đích'), macBytes(o.targetMac), o.targetMac, o.op === 'request' ? L('Unknown yet: that is the question.', 'Chưa biết: đó chính là câu hỏi.') : undefined),
      F(L('Target IP', 'IP đích'), ipBytes(o.targetIp), o.targetIp),
    ],
    { summary: o.op === 'request' ? `Who has ${o.targetIp}? Tell ${o.senderIp}` : `${o.senderIp} is at ${o.senderMac}` },
  )

// ── network layer ────────────────────────────────────────────────────────────
const IPPROTO: Record<string, number> = { TCP: 6, UDP: 17, ICMP: 1, IGMP: 2, ESP: 50, ICMPv6: 58, GRE: 47 }
const IPPROTO_NAME: Record<number, string> = { 6: 'TCP', 17: 'UDP', 1: 'ICMP', 2: 'IGMP', 50: 'ESP', 58: 'ICMPv6', 47: 'GRE' }

export interface Ipv4Opts {
  src: string
  dst: string
  /** IP protocol number; default guessed from the next layer name (TCP/UDP/ICMP/IGMP/ESP). */
  proto?: number
  ttl?: number
  id?: number
  dscp?: number
  /** Don't fragment flag (default true). */
  df?: boolean
  srcDesc?: Txt
  dstDesc?: Txt
  /** Extra header option bytes (e.g. IGMP router alert '94 04 00 00'). */
  options?: Bytes
}

const fixTransportChecksum = (inner: Layer[], pseudoHeader: Bytes) => {
  const l4 = inner[0]
  if (!l4) return
  const off = l4.name === 'TCP' ? 16 : l4.name === 'UDP' ? 6 : -1
  if (off < 0) return
  const seg = inner.flatMap((l) => l.bytes)
  const tmp = seg.slice()
  tmp[off] = 0
  tmp[off + 1] = 0
  const sum = inetChecksum([...pseudoHeader, ...tmp])
  l4.bytes[off] = sum >> 8
  l4.bytes[off + 1] = sum & 0xff
  // update the field value
  let pos = 0
  for (const f of l4.fields) {
    if (pos === off && f.len === 2) {
      f.value = h16(sum)
      break
    }
    pos += f.len
  }
}

/** Wrap inner layers (TCP/UDP/ICMP…) in an IPv4 header; computes total length and checksums. */
export const ipv4 = (o: Ipv4Opts, inner: Layer[]): Layer[] => {
  const proto = o.proto ?? IPPROTO[inner[0]?.name.split(' ')[0] ?? ''] ?? 6
  const payloadLen = inner.reduce((n, l) => n + l.bytes.length, 0)
  const opt = o.options ?? []
  const ihl = 5 + Math.ceil(opt.length / 4)
  const total = ihl * 4 + payloadLen
  const ttl = o.ttl ?? 64
  const id = o.id ?? 0xd828
  const flags = o.df === false ? 0 : 0x4000
  const hdr = [
    ...u8(0x40 | ihl),
    ...u8((o.dscp ?? 0) << 2),
    ...u16(total),
    ...u16(id),
    ...u16(flags),
    ...u8(ttl),
    ...u8(proto),
    0,
    0,
    ...ipBytes(o.src),
    ...ipBytes(o.dst),
    ...opt,
  ]
  const ck = inetChecksum(hdr)
  hdr[10] = ck >> 8
  hdr[11] = ck & 0xff
  const specs: FieldSpec[] = [
    F(L('Version, header length', 'Phiên bản, độ dài header'), hdr.slice(0, 1), `4, ${ihl * 4} bytes`, ihl === 5 ? L('IPv4, with no options.', 'IPv4, không có tuỳ chọn.') : L('IPv4, with options.', 'IPv4, có tuỳ chọn.')),
    F(L('DSCP, ECN', 'DSCP, ECN'), hdr.slice(1, 2), `${o.dscp ?? 0}, 0`, L('Priority and congestion marks; 0 means ordinary traffic.', 'Đánh dấu ưu tiên và tắc nghẽn; 0 là lưu lượng thông thường.')),
    F(L('Total length', 'Tổng độ dài'), hdr.slice(2, 4), `${total} bytes`, L('This header and everything inside it.', 'Header này và mọi thứ bên trong.')),
    F(L('Identification', 'Định danh'), hdr.slice(4, 6), h16(id), L('Labels the packet in case it has to be split into fragments.', 'Gắn nhãn gói tin phòng khi phải chia nhỏ.'), true),
    F(L('Flags, fragment offset', 'Cờ, vị trí phân mảnh'), hdr.slice(6, 8), flags ? "Don't fragment" : '0', flags ? L("Don't split this packet; find a smaller size instead.", 'Đừng chia nhỏ gói này; hãy dùng kích thước nhỏ hơn.') : undefined),
    F(L('Time to live', 'Thời gian sống (TTL)'), hdr.slice(8, 9), String(ttl), L('Each router takes one off; at zero the packet is dropped, so it cannot loop forever.', 'Mỗi router trừ đi 1; về 0 thì gói bị huỷ nên không thể lặp vô hạn.')),
    F(L('Protocol', 'Giao thức'), hdr.slice(9, 10), `${proto} (${IPPROTO_NAME[proto] ?? '?'})`, L('What is inside.', 'Bên trong chứa gì.')),
    F(L('Header checksum', 'Checksum header'), hdr.slice(10, 12), h16(ck), L('Catches damage to this header on the way.', 'Phát hiện header bị hỏng trên đường đi.')),
    F(L('Source address', 'Địa chỉ nguồn'), hdr.slice(12, 16), o.src, o.srcDesc),
    F(L('Destination address', 'Địa chỉ đích'), hdr.slice(16, 20), o.dst, o.dstDesc),
  ]
  if (opt.length) specs.push(F(L('Options', 'Tuỳ chọn'), hdr.slice(20), hexOf(opt)))
  const ip = layer('IPv4', 'navy', specs, { short: 'IPv4', summary: `${o.src} → ${o.dst}` })
  fixTransportChecksum(inner, [...ipBytes(o.src), ...ipBytes(o.dst), 0, proto, ...u16(payloadLen)])
  return [ip, ...inner]
}

export interface Ipv6Opts {
  src: string
  dst: string
  /** Next header; default guessed (TCP 6, UDP 17, ICMPv6 58). */
  next?: number
  hopLimit?: number
  flowLabel?: number
  srcDesc?: Txt
  dstDesc?: Txt
}

/** Wrap inner layers in an IPv6 header. */
export const ipv6 = (o: Ipv6Opts, inner: Layer[]): Layer[] => {
  const next = o.next ?? IPPROTO[inner[0]?.name.split(' ')[0] ?? ''] ?? 58
  const payloadLen = inner.reduce((n, l) => n + l.bytes.length, 0)
  const hop = o.hopLimit ?? 64
  const fl = o.flowLabel ?? 0
  const first = [0x60 | 0, (fl >> 16) & 0x0f, (fl >> 8) & 0xff, fl & 0xff]
  const ip = layer(
    'IPv6',
    'navy',
    [
      F(L('Version, class, flow label', 'Phiên bản, lớp, nhãn luồng'), first, `6, 0, ${h16(fl)}`, L('IPv6; ordinary priority.', 'IPv6; ưu tiên thông thường.')),
      F(L('Payload length', 'Độ dài dữ liệu'), u16(payloadLen), `${payloadLen} bytes`, L('Everything after this 40-byte header.', 'Mọi thứ sau header 40 byte này.')),
      F(L('Next header', 'Header kế tiếp'), u8(next), `${next} (${IPPROTO_NAME[next] ?? '?'})`),
      F(L('Hop limit', 'Giới hạn hop'), u8(hop), String(hop), L('Like IPv4 TTL: each router takes one off.', 'Giống TTL của IPv4: mỗi router trừ 1.')),
      F(L('Source address', 'Địa chỉ nguồn'), ip6Bytes(o.src), o.src, o.srcDesc),
      F(L('Destination address', 'Địa chỉ đích'), ip6Bytes(o.dst), o.dst, o.dstDesc),
    ],
    { short: 'IPv6', summary: `${o.src} → ${o.dst}` },
  )
  fixTransportChecksum(inner, [...ip6Bytes(o.src), ...ip6Bytes(o.dst), ...u32(payloadLen), 0, 0, 0, next])
  // ICMPv6 checksum
  if (inner[0]?.name.startsWith('ICMPv6')) {
    const seg = inner.flatMap((l) => l.bytes)
    seg[2] = 0
    seg[3] = 0
    const sum = inetChecksum([...ip6Bytes(o.src), ...ip6Bytes(o.dst), ...u32(payloadLen), 0, 0, 0, 58, ...seg])
    inner[0].bytes[2] = sum >> 8
    inner[0].bytes[3] = sum & 0xff
    if (inner[0].fields[2]?.len === 2) inner[0].fields[2].value = h16(sum)
  }
  return [ip, ...inner]
}

// ── transport layer ──────────────────────────────────────────────────────────
export type TcpFlag = 'FIN' | 'SYN' | 'RST' | 'PSH' | 'ACK' | 'URG'
const FLAG_BITS: Record<TcpFlag, number> = { FIN: 1, SYN: 2, RST: 4, PSH: 8, ACK: 16, URG: 32 }

export interface TcpOpts {
  sport: number
  dport: number
  seq: number
  ack?: number
  /** e.g. 'SYN', 'SYN,ACK', 'ACK', 'PSH,ACK', 'FIN,ACK'. */
  flags: string
  win?: number
  /**
   * TCP options: 'syn' adds MSS 1460, SACK permitted, timestamps, window scale (20 bytes);
   * 'ts' adds NOP NOP + timestamps (12 bytes); or raw option bytes.
   */
  options?: 'syn' | 'ts' | Bytes
  /** Optional SACK block [left, right] appended to the options. */
  sack?: [number, number]
  /** Show relative seq/ack values (default true): bytes carry ISN + rel. */
  isn?: { local: number; remote: number }
}

const PORT_NAMES: Record<number, string> = {
  80: 'HTTP', 443: 'HTTPS', 53: 'DNS', 22: 'SSH', 25: 'SMTP', 587: 'SMTP submission', 465: 'SMTPS', 110: 'POP3', 995: 'POP3S', 143: 'IMAP',
  993: 'IMAPS', 21: 'FTP', 445: 'SMB', 179: 'BGP', 554: 'RTSP', 1935: 'RTMP', 5060: 'SIP', 502: 'Modbus', 1080: 'SOCKS', 8080: 'HTTP alt / proxy',
  3128: 'proxy', 67: 'DHCP server', 68: 'DHCP client', 123: 'NTP', 500: 'IKE', 4500: 'IPsec NAT-T', 51820: 'WireGuard', 1812: 'RADIUS', 3478: 'STUN',
}
const portDesc = (p: number): Txt | undefined =>
  PORT_NAMES[p] ? L(`${PORT_NAMES[p]}'s well-known port.`, `Cổng quen thuộc của ${PORT_NAMES[p]}.`) : p >= 49152 ? L('A temporary port the OS picked for this connection.', 'Cổng tạm hệ điều hành chọn cho kết nối này.') : undefined

/** A TCP header layer. Use inside ipv4()/ipv6() so the checksum is filled in. */
export const tcp = (o: TcpOpts, inner: Layer[] = []): Layer[] => {
  const flags = o.flags.split(/[ ,]+/).filter(Boolean) as TcpFlag[]
  const fbits = flags.reduce((n, f) => n | (FLAG_BITS[f] ?? 0), 0)
  let opt: Bytes = []
  const optFields: FieldSpec[] = []
  if (o.options === 'syn') {
    opt = hex('02 04 05 b4 04 02 08 0a 6b 2c 1e 07 00 00 00 00 01 03 03 07')
    optFields.push(F(L('Options', 'Tuỳ chọn'), opt, 'MSS 1460, SACK OK, timestamps, window scale 7', L('Max segment size, selective ACKs allowed, timestamps, window scaling.', 'Kích thước đoạn tối đa, cho phép ACK chọn lọc, timestamp, nhân cửa sổ.'), true))
  } else if (o.options === 'ts') {
    opt = hex('01 01 08 0a 6b 2c 1e 2a 3f 9c 00 11')
    optFields.push(F(L('Options', 'Tuỳ chọn'), opt, 'NOP, NOP, timestamps', L('Timestamps help measure round-trip time.', 'Timestamp giúp đo thời gian khứ hồi.'), true))
  } else if (Array.isArray(o.options)) {
    opt = o.options
    optFields.push(F(L('Options', 'Tuỳ chọn'), opt))
  }
  if (o.sack) {
    const base = o.isn?.remote ?? 0
    const s = [1, 1, 5, 10, ...u32(base + o.sack[0]), ...u32(base + o.sack[1])]
    opt = [...opt, ...s]
    optFields.push(F('SACK', s, `left ${o.sack[0]}, right ${o.sack[1]}`, L('"I also have these bytes": a gap is missing before them.', '"Tôi cũng có các byte này": còn thiếu một khoảng trước chúng.')))
  }
  while (opt.length % 4) {
    opt.push(1)
    optFields.push(F('NOP', [1], 'padding'))
  }
  const off = 5 + opt.length / 4
  const isnL = o.isn?.local ?? 0
  const isnR = o.isn?.remote ?? 0
  const seqAbs = (isnL + o.seq) >>> 0
  const ackAbs = o.ack !== undefined ? (isnR + o.ack) >>> 0 : 0
  const win = o.win ?? (flags.includes('SYN') ? 64240 : 502)
  const hdr = [...u16(o.sport), ...u16(o.dport), ...u32(seqAbs), ...u32(ackAbs), ((off << 4) & 0xf0), fbits, ...u16(win), 0, 0, 0, 0]
  const l = layer(
    'TCP',
    'green',
    [
      F(L('Source port', 'Cổng nguồn'), hdr.slice(0, 2), String(o.sport), portDesc(o.sport), o.sport >= 49152),
      F(L('Destination port', 'Cổng đích'), hdr.slice(2, 4), String(o.dport), portDesc(o.dport), o.dport >= 49152),
      F(L('Sequence number', 'Số thứ tự'), hdr.slice(4, 8), `${o.seq} (relative)`, L('Counts bytes sent so far, so the other side can put them in order.', 'Đếm số byte đã gửi để bên kia sắp xếp đúng thứ tự.'), true),
      F(L('Acknowledgment', 'Số xác nhận'), hdr.slice(8, 12), o.ack !== undefined ? `${o.ack} (relative)` : '0', o.ack !== undefined ? L('"I have everything up to this byte."', '"Tôi đã nhận đủ đến byte này."') : undefined, o.ack !== undefined),
      F(L('Header length', 'Độ dài header'), hdr.slice(12, 13), `${off * 4} bytes`),
      F(L('Flags', 'Cờ'), hdr.slice(13, 14), `${h8(fbits)} (${flags.join(', ')})`, flagDesc(flags)),
      F(L('Window', 'Cửa sổ'), hdr.slice(14, 16), String(win), L('How many more bytes the sender can take right now.', 'Bên gửi còn nhận thêm được bao nhiêu byte.')),
      F(L('Checksum', 'Checksum'), hdr.slice(16, 18), '0x0000', L('Covers the header, the data and the IP addresses.', 'Bao gồm header, dữ liệu và địa chỉ IP.')),
      F(L('Urgent pointer', 'Con trỏ khẩn'), hdr.slice(18, 20), '0'),
      ...optFields,
    ],
    { summary: `${o.sport} → ${o.dport} [${flags.join(', ')}]` },
  )
  return [l, ...inner]
}

const flagDesc = (f: TcpFlag[]): Txt => {
  if (f.includes('SYN') && f.includes('ACK')) return L('SYN-ACK: "OK, and here is my starting number."', 'SYN-ACK: "OK, và đây là số bắt đầu của tôi."')
  if (f.includes('SYN')) return L('SYN: "Let\'s connect; here is my starting number."', 'SYN: "Kết nối nhé; đây là số bắt đầu của tôi."')
  if (f.includes('RST')) return L('RST: abort the connection.', 'RST: huỷ kết nối ngay.')
  if (f.includes('FIN')) return L('FIN: "I have nothing more to send."', 'FIN: "Tôi không còn gì để gửi."')
  if (f.includes('PSH')) return L('PSH: hand this data to the app straight away.', 'PSH: chuyển dữ liệu này cho ứng dụng ngay.')
  return L('ACK: acknowledges data received.', 'ACK: xác nhận dữ liệu đã nhận.')
}

export interface UdpOpts {
  sport: number
  dport: number
}

/** A UDP header layer (length and checksum filled in by ipv4()/ipv6()). */
export const udp = (o: UdpOpts, inner: Layer[] = []): Layer[] => {
  const len = 8 + inner.reduce((n, l) => n + l.bytes.length, 0)
  const l = layer(
    'UDP',
    'teal',
    [
      F(L('Source port', 'Cổng nguồn'), u16(o.sport), String(o.sport), portDesc(o.sport), o.sport >= 49152),
      F(L('Destination port', 'Cổng đích'), u16(o.dport), String(o.dport), portDesc(o.dport), o.dport >= 49152),
      F(L('Length', 'Độ dài'), u16(len), `${len} bytes`, L('This 8-byte header plus the data.', 'Header 8 byte cộng dữ liệu.')),
      F(L('Checksum', 'Checksum'), '00 00', '0x0000', L('Catches damaged datagrams; there is no resend.', 'Phát hiện datagram hỏng; không có gửi lại.')),
    ],
    { summary: `${o.sport} → ${o.dport}` },
  )
  return [l, ...inner]
}

/** ICMP echo request/reply (or any type/code with `rest` bytes). */
export const icmp = (o: { type: number; code?: number; id?: number; seq?: number; data?: Bytes; rest?: Bytes; label?: string; desc?: Txt }): Layer => {
  const body = o.rest ?? [...u16(o.id ?? 1), ...u16(o.seq ?? 1)]
  const data = o.data ?? []
  const b = [o.type, o.code ?? 0, 0, 0, ...body, ...data]
  const ck = inetChecksum(b)
  const names: Record<number, string> = { 0: 'Echo reply', 8: 'Echo request', 3: 'Destination unreachable', 11: 'Time exceeded' }
  const specs: FieldSpec[] = [
    F(L('Type', 'Loại'), u8(o.type), `${o.type} (${o.label ?? names[o.type] ?? '?'})`, o.desc),
    F(L('Code', 'Mã'), u8(o.code ?? 0), String(o.code ?? 0)),
    F(L('Checksum', 'Checksum'), u16(ck), h16(ck)),
  ]
  if (o.rest) specs.push(F(L('Rest of header', 'Phần còn lại'), body))
  else specs.push(F(L('Identifier', 'Định danh'), u16(o.id ?? 1), String(o.id ?? 1), undefined, true), F(L('Sequence', 'Số thứ tự'), u16(o.seq ?? 1), String(o.seq ?? 1)))
  if (data.length) specs.push(F(L('Data', 'Dữ liệu'), data, `${data.length} bytes`))
  return layer('ICMP', 'amber', specs, { summary: o.label ?? names[o.type] })
}

// ── DNS ──────────────────────────────────────────────────────────────────────
const QTYPE: Record<string, number> = { A: 1, NS: 2, CNAME: 5, SOA: 6, MX: 15, TXT: 16, AAAA: 28, DS: 43, RRSIG: 46, DNSKEY: 48, HTTPS: 65, OPT: 41 }
export const dnsName = (name: string): Bytes => {
  if (name === '' || name === '.') return [0]
  return [...name.replace(/\.$/, '').split('.').flatMap((p) => [p.length, ...ascii(p)]), 0]
}

export interface DnsRecord {
  name: string
  type: keyof typeof QTYPE | string
  ttl?: number
  /** For A/AAAA: the address; NS/CNAME: a name; MX: 'pref name'; otherwise raw data bytes via `raw`. */
  data?: string
  raw?: Bytes
  desc?: Txt
}

/** A complete DNS message (question + optional answer / authority / additional records). */
export const dns = (o: {
  id: number
  response?: boolean
  rd?: boolean
  ra?: boolean
  aa?: boolean
  ad?: boolean
  rcode?: number
  qname: string
  qtype?: string
  answers?: DnsRecord[]
  authority?: DnsRecord[]
  additional?: DnsRecord[]
  color?: ColorKey
  name?: string
}): Layer => {
  const qtype = o.qtype ?? 'A'
  let flags = 0
  if (o.response) flags |= 0x8000
  if (o.aa) flags |= 0x0400
  if (o.rd !== false) flags |= 0x0100
  if (o.ra ?? o.response) flags |= 0x0080
  if (o.ad) flags |= 0x0020
  flags |= o.rcode ?? 0
  const an = o.answers ?? []
  const ns = o.authority ?? []
  const ad = o.additional ?? []
  const specs: FieldSpec[] = [
    F(L('Transaction ID', 'Mã giao dịch'), u16(o.id), h16(o.id), L('Matches the answer to the question.', 'Ghép câu trả lời với câu hỏi.'), true),
    F(L('Flags', 'Cờ'), u16(flags), h16(flags) + (o.response ? ' (response' + (o.aa ? ', authoritative' : '') + (o.rcode === 3 ? ', no such name' : '') + ')' : ' (standard query' + (o.rd !== false ? ', recursion desired' : '') + ')'),
      o.response ? L('A response.', 'Một câu trả lời.') : o.rd !== false ? L('A question; "please do the whole lookup for me".', 'Một câu hỏi; "hãy tra cứu toàn bộ giúp tôi".') : L('A question; just tell me what you know.', 'Một câu hỏi; chỉ cần cho biết những gì bạn biết.')),
    F(L('Questions', 'Số câu hỏi'), u16(1), '1'),
    F(L('Answer records', 'Bản ghi trả lời'), u16(an.length), String(an.length)),
    F(L('Authority records', 'Bản ghi thẩm quyền'), u16(ns.length), String(ns.length)),
    F(L('Additional records', 'Bản ghi bổ sung'), u16(ad.length), String(ad.length)),
    F(L('Query', 'Truy vấn'), [...dnsName(o.qname), ...u16(QTYPE[qtype] ?? 1), ...u16(1)], `${o.qname}: type ${qtype}, class IN`),
  ]
  const rr = (r: DnsRecord, label: Txt) => {
    const t = QTYPE[r.type] ?? 1
    let data: Bytes
    let shown = r.data ?? ''
    if (r.raw) data = r.raw
    else if (r.type === 'A') data = ipBytes(r.data!)
    else if (r.type === 'AAAA') data = ip6Bytes(r.data!)
    else if (r.type === 'MX') {
      const [pref, host] = r.data!.split(' ')
      data = [...u16(parseInt(pref, 10)), ...dnsName(host)]
    } else data = dnsName(r.data ?? '')
    if (r.raw && !r.data) shown = `${data.length} bytes`
    const nameBytes = r.name === o.qname ? [0xc0, 0x0c] : dnsName(r.name)
    specs.push(
      F(label, [...nameBytes, ...u16(t), ...u16(1), ...u32(r.ttl ?? 300), ...u16(data.length), ...data], `${r.name}: ${r.type} ${shown}${r.ttl !== undefined ? ` (TTL ${r.ttl}s)` : ''}`, r.desc),
    )
  }
  an.forEach((r) => rr(r, L('Answer', 'Trả lời')))
  ns.forEach((r) => rr(r, L('Authority', 'Thẩm quyền')))
  ad.forEach((r) => rr(r, L('Additional', 'Bổ sung')))
  return layer(o.name ?? 'DNS', o.color ?? 'blue', specs, { summary: o.response ? `Response ${qtype} ${o.qname}` : `Query ${qtype} ${o.qname}` })
}

// ── TLS ──────────────────────────────────────────────────────────────────────
const TLS_CT: Record<string, number> = { ccs: 20, alert: 21, handshake: 22, appdata: 23 }
/**
 * A TLS record. `inner` are the fields after the 5-byte record header; or give `len` for an
 * encrypted record whose content is unknown.
 */
export const tlsRecord = (o: {
  type: 'handshake' | 'appdata' | 'ccs' | 'alert'
  inner?: FieldSpec[]
  len?: number
  color?: ColorKey
  name?: string
  summary?: string
  /** Legacy record version (default 0x0303, shown as TLS 1.2 for compatibility). */
  version?: number
  innerDesc?: Txt
}): Layer => {
  const inner = o.inner ?? [{ name: L('Encrypted record', 'Bản ghi mã hoá'), bytes: unknown(o.len ?? 0), value: `${o.len ?? 0} bytes`, desc: o.innerDesc ?? L('Only the two endpoints hold the keys to read this.', 'Chỉ hai đầu mới có khoá để đọc phần này.') }]
  const innerLen = inner.reduce((n, s) => n + (s.bytes === undefined ? 0 : typeof s.bytes === 'string' ? hex(s.bytes).length : s.bytes.length), 0)
  const ct = TLS_CT[o.type]
  const v = o.version ?? 0x0303
  const ctName = { 20: 'Change Cipher Spec', 21: 'Alert', 22: 'Handshake', 23: 'Application Data' }[ct]
  return layer(
    o.name ?? 'TLS',
    o.color ?? 'purple',
    [
      F(L('Content type', 'Loại nội dung'), u8(ct), `${ct} (${ctName})`, ct === 23 ? L('Encrypted records all look like "application data" from outside.', 'Từ bên ngoài, mọi bản ghi mã hoá đều trông như "application data".') : undefined),
      F(L('Version', 'Phiên bản'), u16(v), v === 0x0301 ? '0x0301 (TLS 1.0, for compatibility)' : '0x0303 (TLS 1.2, for compatibility)', L('Frozen at an old value so old middleboxes let it through.', 'Giữ giá trị cũ để các thiết bị trung gian cũ cho qua.')),
      F(L('Length', 'Độ dài'), u16(innerLen), `${innerLen} bytes`),
      ...inner,
    ],
    { summary: o.summary ?? ctName },
  )
}

// ── one-call frame builders for the common home-network cases ───────────────
export interface Hop {
  srcMac: string
  dstMac: string
  src: string
  dst: string
  ttl?: number
  id?: number
}
/** Laptop → router → internet, seen on the home network. */
export const OUT = (dst: string, extra: Partial<Hop> = {}): Hop => ({ srcMac: MAC.laptop, dstMac: MAC.router, src: IP.laptop, dst, ...extra })
/** Internet → laptop, seen on the home network (TTL already decremented). */
export const IN = (src: string, extra: Partial<Hop> = {}): Hop => ({ srcMac: MAC.router, dstMac: MAC.laptop, src, dst: IP.laptop, ttl: 54, ...extra })

/** Ethernet + IPv4 + TCP (+ app layers). */
export const tcpFrame = (h: Hop, t: TcpOpts, ...app: Layer[]): Layer[] =>
  ethernet({ src: h.srcMac, dst: h.dstMac }, ipv4({ src: h.src, dst: h.dst, ttl: h.ttl, id: h.id }, tcp(t, app)))

/** Ethernet + IPv4 + UDP (+ app layers). */
export const udpFrame = (h: Hop, u: UdpOpts, ...app: Layer[]): Layer[] =>
  ethernet({ src: h.srcMac, dst: h.dstMac }, ipv4({ src: h.src, dst: h.dst, ttl: h.ttl, id: h.id, df: false }, udp(u, app)))

/** Total bytes of a frame. */
export const frameLen = (layers: Layer[]) => layers.reduce((n, l) => n + l.bytes.length, 0)

/** Format seconds like the packet table: 0.058s */
export const secs = (t: number) => `${t.toFixed(3)}s`
