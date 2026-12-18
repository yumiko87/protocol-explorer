import {
  F,
  IN,
  IP,
  MAC,
  OUT,
  ascii,
  dns,
  ethernet,
  frameLen,
  h16,
  h32,
  h8,
  hex,
  ip6Bytes,
  ipBytes,
  ipv4,
  layer,
  macBytes,
  pseudo,
  tcp,
  tcpFrame,
  textLayer,
  tlsRecord,
  u16,
  u24,
  u32,
  u32le,
  u8,
  udpFrame,
  unknown,
  zeros,
  type Bytes,
  type FieldSpec,
} from '../lib/packet'
import { L } from '../lib/text'
import type { ColorKey, Layer, NodeDef, Packet, Txt } from '../types'

// ── standard isometric node presets (1000 × 600 viewBox) ─────────────────────
export const CLIENT_NODE: NodeDef = {
  id: 'client',
  kind: 'laptop',
  label: L('Client', 'Máy khách'),
  sub: IP.laptop,
  x: 155,
  y: 420,
  labelPos: 'below',
}

export const ROUTER_NODE: NodeDef = {
  id: 'router',
  kind: 'router',
  label: L('Router', 'Bộ định tuyến'),
  sub: IP.router,
  x: 420,
  y: 305,
  labelPos: 'below',
}

export const INTERNET_NODE: NodeDef = {
  id: 'internet',
  kind: 'cloud',
  label: L('Internet', 'Internet'),
  x: 670,
  y: 420,
  labelPos: 'below',
}

export const DNS_NODE: NodeDef = {
  id: 'dns',
  kind: 'dns',
  label: L('DNS Resolver', 'DNS Resolver'),
  sub: IP.dns,
  x: 625,
  y: 170,
  labelPos: 'above',
}

export const WEB_NODE = (label: Txt = L('Web Server', 'Máy chủ Web'), sub: Txt = IP.web): NodeDef => ({
  id: 'web',
  kind: 'server',
  label,
  sub,
  x: 825,
  y: 155,
  labelPos: 'above',
})

export const STD_WEB_NODES = (webLabel?: Txt, webSub?: Txt): NodeDef[] => [
  CLIENT_NODE,
  ROUTER_NODE,
  INTERNET_NODE,
  DNS_NODE,
  WEB_NODE(webLabel, webSub),
]

export const STD_WEB_LINKS: [string, string][] = [
  ['client', 'router'],
  ['router', 'internet'],
  ['internet', 'dns'],
  ['internet', 'web'],
]

export const STD_DIRECT_NODES = (serverLabel: Txt, serverSub: Txt, serverKind: NodeDef['kind'] = 'server'): NodeDef[] => [
  CLIENT_NODE,
  ROUTER_NODE,
  INTERNET_NODE,
  { id: 'server', kind: serverKind, label: serverLabel, sub: serverSub, x: 790, y: 175, labelPos: 'above' },
]

export const STD_DIRECT_LINKS: [string, string][] = [
  ['client', 'router'],
  ['router', 'internet'],
  ['internet', 'server'],
]

// ── common reusable packet sequences ─────────────────────────────────────────
export const dnsQueryPair = (o: {
  t0: number
  t1: number
  domain: string
  answerIp: string
  sport?: number
  id?: number
  toNode?: string
  dnsIp?: string
  color?: ColorKey
  labelQuery?: string
  labelResp?: string
}): [Packet, Packet] => {
  const sport = o.sport ?? 54120
  const id = o.id ?? 0x4a2c
  const dnsIp = o.dnsIp ?? IP.dns
  const toNode = o.toNode ?? 'dns'
  const c = o.color ?? 'blue'
  const qLayers = udpFrame(OUT(dnsIp), { sport, dport: 53 }, dns({ id, qname: o.domain, qtype: 'A', color: c }))
  const rLayers = udpFrame(
    IN(dnsIp),
    { sport: 53, dport: sport },
    dns({
      id,
      response: true,
      qname: o.domain,
      qtype: 'A',
      answers: [{ name: o.domain, type: 'A', ttl: 300, data: o.answerIp }],
      color: c,
    }),
  )
  return [
    {
      t: o.t0,
      from: 'client',
      to: toNode,
      src: IP.laptop,
      dst: dnsIp,
      proto: 'DNS',
      info: `Standard query A ${o.domain}`,
      color: c,
      label: o.labelQuery ?? 'DNS QUERY',
      preview: [`A ${o.domain}`, `ID ${h16(id)}`],
      layers: qLayers,
    },
    {
      t: o.t1,
      from: toNode,
      to: 'client',
      src: dnsIp,
      dst: IP.laptop,
      proto: 'DNS',
      info: `Standard query response A ${o.answerIp}`,
      color: c,
      label: o.labelResp ?? 'DNS REPLY',
      preview: [`${o.domain} → ${o.answerIp}`, 'TTL 300s'],
      layers: rLayers,
    },
  ]
}

export const tcpHandshake = (o: {
  times: [number, number, number]
  toNode?: string
  dstIp?: string
  sport?: number
  dport?: number
  isn?: { local: number; remote: number }
  color?: ColorKey
}): [Packet, Packet, Packet] => {
  const toNode = o.toNode ?? 'web'
  const dstIp = o.dstIp ?? IP.web
  const sport = o.sport ?? 52344
  const dport = o.dport ?? 80
  const isn = o.isn ?? { local: 0x31a02000, remote: 0x89c41000 }
  const c = o.color ?? 'green'
  return [
    {
      t: o.times[0],
      from: 'client',
      to: toNode,
      src: IP.laptop,
      dst: dstIp,
      proto: 'TCP',
      info: `${sport} → ${dport} [SYN] Seq=0`,
      color: c,
      label: 'SYN',
      preview: [`${sport} → ${dport} [SYN]`, 'Seq=0 Win=64240 MSS=1460'],
      layers: tcpFrame(OUT(dstIp, { id: 0xd821 }), { sport, dport, seq: 0, flags: 'SYN', options: 'syn', isn }),
    },
    {
      t: o.times[1],
      from: toNode,
      to: 'client',
      src: dstIp,
      dst: IP.laptop,
      proto: 'TCP',
      info: `${dport} → ${sport} [SYN, ACK] Seq=0 Ack=1`,
      color: c,
      label: 'SYN-ACK',
      preview: [`${dport} → ${sport} [SYN, ACK]`, 'Seq=0 Ack=1 MSS=1460'],
      layers: tcpFrame(IN(dstIp, { id: 0x4102 }), { sport: dport, dport: sport, seq: 0, ack: 1, flags: 'SYN,ACK', options: 'syn', isn: { local: isn.remote, remote: isn.local } }),
    },
    {
      t: o.times[2],
      from: 'client',
      to: toNode,
      src: IP.laptop,
      dst: dstIp,
      proto: 'TCP',
      info: `${sport} → ${dport} [ACK] Seq=1 Ack=1`,
      color: c,
      label: 'ACK',
      preview: [`${sport} → ${dport} [ACK]`, 'Seq=1 Ack=1'],
      layers: tcpFrame(OUT(dstIp, { id: 0xd822 }), { sport, dport, seq: 1, ack: 1, flags: 'ACK', isn }),
    },
  ]
}

export const tcpClose = (o: {
  times: [number, number, number]
  toNode?: string
  dstIp?: string
  sport?: number
  dport?: number
  cSeq: number
  sSeq: number
  isn?: { local: number; remote: number }
  color?: ColorKey
}): [Packet, Packet, Packet] => {
  const toNode = o.toNode ?? 'web'
  const dstIp = o.dstIp ?? IP.web
  const sport = o.sport ?? 52344
  const dport = o.dport ?? 80
  const isn = o.isn ?? { local: 0x31a02000, remote: 0x89c41000 }
  const c = o.color ?? 'green'
  return [
    {
      t: o.times[0],
      from: 'client',
      to: toNode,
      src: IP.laptop,
      dst: dstIp,
      proto: 'TCP',
      info: `${sport} → ${dport} [FIN, ACK] Seq=${o.cSeq} Ack=${o.sSeq}`,
      color: c,
      label: 'FIN-ACK',
      preview: [`${sport} → ${dport} [FIN, ACK]`],
      layers: tcpFrame(OUT(dstIp, { id: 0xd890 }), { sport, dport, seq: o.cSeq, ack: o.sSeq, flags: 'FIN,ACK', isn }),
    },
    {
      t: o.times[1],
      from: toNode,
      to: 'client',
      src: dstIp,
      dst: IP.laptop,
      proto: 'TCP',
      info: `${dport} → ${sport} [FIN, ACK] Seq=${o.sSeq} Ack=${o.cSeq + 1}`,
      color: c,
      label: 'FIN-ACK',
      preview: [`${dport} → ${sport} [FIN, ACK]`],
      layers: tcpFrame(IN(dstIp, { id: 0x4190 }), { sport: dport, dport: sport, seq: o.sSeq, ack: o.cSeq + 1, flags: 'FIN,ACK', isn: { local: isn.remote, remote: isn.local } }),
    },
    {
      t: o.times[2],
      from: 'client',
      to: toNode,
      src: IP.laptop,
      dst: dstIp,
      proto: 'TCP',
      info: `${sport} → ${dport} [ACK] Seq=${o.cSeq + 1} Ack=${o.sSeq + 1}`,
      color: c,
      label: 'ACK',
      preview: [`${sport} → ${dport} [ACK]`],
      layers: tcpFrame(OUT(dstIp, { id: 0xd891 }), { sport, dport, seq: o.cSeq + 1, ack: o.sSeq + 1, flags: 'ACK', isn }),
    },
  ]
}

// ── TLS 1.3 helpers ──────────────────────────────────────────────────────────
export const tls13ClientHello = (sni: string, alpn = 'h2, http/1.1', color: ColorKey = 'teal'): Layer => {
  const sniName = ascii(sni)
  const sniExtData = [...u16(sniName.length + 3), 0x00, ...u16(sniName.length), ...sniName]
  const alpnList = alpn.split(',').map((s) => s.trim()).filter(Boolean)
  const alpnBytes = alpnList.flatMap((a) => [a.length, ...ascii(a)])
  const alpnExtData = [...u16(alpnBytes.length), ...alpnBytes]
  const ksKey = pseudo(32, 11)
  const ksExtData = [...u16(36), ...u16(0x001d), ...u16(32), ...ksKey]
  const svExtData = [2, 0x03, 0x04]

  const extBytesLen =
    4 + sniExtData.length + 4 + svExtData.length + 4 + ksExtData.length + 4 + alpnExtData.length
  const rand = pseudo(32, 3)
  const sid = pseudo(32, 5)
  const ciphers = [0x13, 0x01, 0x13, 0x02, 0x13, 0x03]
  const bodyLen = 2 + 32 + 1 + 32 + 2 + ciphers.length + 2 + 2 + extBytesLen

  return tlsRecord({
    type: 'handshake',
    version: 0x0301,
    color,
    name: 'TLSv1.3',
    summary: `Client Hello (SNI=${sni})`,
    inner: [
      F(L('Handshake type', 'Loại bắt tay'), u8(1), '1 (ClientHello)', L('Starts the TLS handshake.', 'Bắt đầu bắt tay TLS.')),
      F(L('Handshake length', 'Độ dài bắt tay'), u24(bodyLen), `${bodyLen} bytes`),
      F(L('Legacy version', 'Phiên bản cũ'), '03 03', '0x0303 (TLS 1.2)'),
      F(L('Random', 'Số ngẫu nhiên'), rand, '32 random bytes', L('Fresh random bytes so no two handshakes repeat.', '32 byte ngẫu nhiên chống lặp lại phiên.'), true),
      F(L('Session ID', 'Mã phiên'), [32, ...sid], '32 bytes (compatibility)', undefined, true),
      F(L('Cipher suites', 'Bộ mật mã'), [...u16(ciphers.length), ...ciphers], 'TLS_AES_128_GCM_SHA256, TLS_AES_256_GCM_SHA384, CHACHA20'),
      F(L('Compression', 'Nén'), '01 00', 'null (disabled)'),
      F(L('Extensions length', 'Độ dài phần mở rộng'), u16(extBytesLen), `${extBytesLen} bytes`),
      F('SNI (server_name)', [...u16(0x0000), ...u16(sniExtData.length), ...sniExtData], sni, L('Sent in the clear so the server knows which certificate to pick.', 'Gửi dạng rõ để máy chủ chọn đúng chứng chỉ.')),
      F('supported_versions', [...u16(0x002b), ...u16(svExtData.length), ...svExtData], 'TLS 1.3 (0x0304)'),
      F('key_share (x25519)', [...u16(0x0033), ...u16(ksExtData.length), ...ksExtData], '32-byte X25519 public key', L('Client public key share sent immediately for 1-RTT handshake.', 'Khoá công khai X25519 gửi ngay để rút gọn còn 1 RTT.'), true),
      F('ALPN', [...u16(0x0010), ...u16(alpnExtData.length), ...alpnExtData], alpn),
    ],
  })
}

export const tls13ServerHello = (color: ColorKey = 'teal'): Layer => {
  const rand = pseudo(32, 9)
  const sid = pseudo(32, 5)
  const ksKey = pseudo(32, 17)
  const svExt = [...u16(0x002b), ...u16(2), 0x03, 0x04]
  const ksExt = [...u16(0x0033), ...u16(36), ...u16(0x001d), ...u16(32), ...ksKey]
  const extLen = svExt.length + ksExt.length
  const bodyLen = 2 + 32 + 1 + 32 + 2 + 1 + 2 + extLen

  return tlsRecord({
    type: 'handshake',
    version: 0x0303,
    color,
    name: 'TLSv1.3',
    summary: 'Server Hello (TLS_AES_128_GCM_SHA256)',
    inner: [
      F(L('Handshake type', 'Loại bắt tay'), u8(2), '2 (ServerHello)'),
      F(L('Handshake length', 'Độ dài bắt tay'), u24(bodyLen), `${bodyLen} bytes`),
      F(L('Legacy version', 'Phiên bản cũ'), '03 03', '0x0303'),
      F(L('Random', 'Số ngẫu nhiên'), rand, '32 random bytes', undefined, true),
      F(L('Session ID echo', 'Lặp lại mã phiên'), [32, ...sid], '32 bytes', undefined, true),
      F(L('Chosen cipher', 'Mật mã đã chọn'), '13 01', 'TLS_AES_128_GCM_SHA256'),
      F(L('Compression', 'Nén'), '00', 'null'),
      F(L('Extensions length', 'Độ dài mở rộng'), u16(extLen), `${extLen} bytes`),
      F('supported_versions', svExt, 'TLS 1.3 (0x0304)'),
      F('key_share (x25519)', ksExt, '32-byte server X25519 share', L('Both sides now derive the same shared secret.', 'Hai bên giờ tự tính ra chung một khoá bí mật.'), true),
    ],
  })
}

// ── HTTP helpers ─────────────────────────────────────────────────────────────
export const httpReqLayer = (
  reqLine: string,
  host: string,
  extraHeaders: string[] = ['User-Agent: Mozilla/5.0', 'Accept: text/html,*/*'],
  body?: string | number,
  color: ColorKey = 'amber',
): Layer =>
  textLayer('HTTP', color, [reqLine, `Host: ${host}`, ...extraHeaders], {
    firstLine: L('Request line', 'Dòng yêu cầu'),
    body,
    summary: reqLine,
    descs: {
      Host: L('Which site on the server is being asked for.', 'Trang web nào trên máy chủ đang được yêu cầu.'),
      Connection: L('Ask to keep or upgrade the connection.', 'Yêu cầu giữ hoặc nâng cấp kết nối.'),
    },
  })

export const httpRespLayer = (
  statusLine: string,
  headers: string[],
  body?: string | number,
  color: ColorKey = 'purple',
): Layer =>
  textLayer('HTTP', color, [statusLine, ...headers], {
    firstLine: L('Status line', 'Dòng trạng thái'),
    body,
    summary: statusLine,
    descs: {
      'Content-Type': L('Format of the body.', 'Định dạng của phần thân.'),
      'Content-Length': L('Exact byte length of the body.', 'Độ dài chính xác theo byte của phần thân.'),
    },
  })

// ── WebSocket frame (RFC 6455) ───────────────────────────────────────────────
export const wsFrameLayer = (o: {
  fin?: boolean
  opcode: number
  opcodeName: string
  masked: boolean
  payload: string | number
  color?: ColorKey
}): Layer => {
  const b0 = (o.fin !== false ? 0x80 : 0x00) | (o.opcode & 0x0f)
  const payloadBytes = typeof o.payload === 'number' ? unknown(o.payload) : ascii(o.payload)
  const len = payloadBytes.length
  const b1 = (o.masked ? 0x80 : 0x00) | Math.min(125, len)
  const maskKey = o.masked ? pseudo(4, 29) : []
  const specs: FieldSpec[] = [
    F(L('FIN + Opcode', 'FIN + Mã lệnh'), u8(b0), `${h8(b0)} (FIN=${o.fin !== false ? 1 : 0}, ${o.opcodeName})`),
    F(L('Mask + Length', 'Mặt nạ + Độ dài'), u8(b1), `${o.masked ? 'Masked' : 'Unmasked'}, ${len} bytes`, o.masked ? L('Client frames must be masked.', 'Khung từ client bắt buộc phải che mặt nạ.') : L('Server frames are not masked.', 'Khung từ server không che mặt nạ.')),
  ]
  if (o.masked) specs.push(F(L('Masking key', 'Khoá mặt nạ'), maskKey, undefined, L('4-byte XOR mask key.', 'Khoá mặt nạ XOR 4 byte.'), true))
  if (len > 0) {
    specs.push(
      F(
        L('Payload', 'Dữ liệu'),
        payloadBytes,
        typeof o.payload === 'string' ? o.payload : `${len} bytes`,
        o.masked ? L('XORed on the wire with the masking key.', 'Được XOR trên đường truyền bằng khoá mặt nạ.') : undefined,
      ),
    )
  }
  return layer('WebSocket', o.color ?? (o.masked ? 'amber' : 'purple'), specs, { short: 'WS', summary: o.opcodeName })
}

// ── Wi-Fi 802.11 & EAPOL ─────────────────────────────────────────────────────
export const wifi80211Layer = (o: {
  subtype: number
  subtypeName: string
  dstMac: string
  srcMac: string
  bssid: string
  bodyFields: FieldSpec[]
  color?: ColorKey
}): Layer =>
  layer(
    'IEEE 802.11',
    o.color ?? 'blue',
    [
      F(L('Frame control', 'Điều khiển khung'), [o.subtype << 4, 0x00], `Mgmt: ${o.subtypeName}`),
      F(L('Duration', 'Thời lượng'), '00 00', '0 µs'),
      F(L('Receiver (RA)', 'Bên nhận'), macBytes(o.dstMac), o.dstMac),
      F(L('Transmitter (TA)', 'Bên phát'), macBytes(o.srcMac), o.srcMac),
      F(L('BSSID', 'BSSID'), macBytes(o.bssid), o.bssid),
      F(L('Sequence', 'Số thứ tự'), '10 00', 'Frag=0, Seq=1', undefined, true),
      ...o.bodyFields,
    ],
    { short: '802.11', summary: o.subtypeName },
  )

export const eapolKeyLayer = (o: {
  msgNum: 1 | 2 | 3 | 4
  infoFlags: number
  nonce?: Bytes
  mic?: Bytes
  keyData?: Bytes
  color?: ColorKey
}): Layer =>
  layer(
    '802.1X EAPOL-Key',
    o.color ?? 'green',
    [
      F(L('Version', 'Phiên bản'), '02', '802.1X-2004'),
      F(L('Type', 'Loại'), '03', 'Key (3)'),
      F(L('Length', 'Độ dài'), u16(95 + (o.keyData?.length ?? 0)), `${95 + (o.keyData?.length ?? 0)} bytes`),
      F(L('Descriptor type', 'Loại mô tả'), '02', 'RSN Key'),
      F(L('Key information', 'Thông tin khoá'), u16(o.infoFlags), `Message ${o.msgNum} of 4`),
      F(L('Key length', 'Độ dài khoá'), '00 10', '16 bytes (AES-CCMP)'),
      F(L('Replay counter', 'Bộ đếm chống lặp'), '00 00 00 00 00 00 00 01', '1'),
      F(L('Key nonce', 'Số ngẫu nhiên'), o.nonce ?? zeros(32), o.nonce ? '32-byte nonce' : '0', undefined, !!o.nonce),
      F(L('Key IV / RSC / ID', 'IV / RSC / ID'), zeros(32), '32 zero bytes'),
      F(L('Key MIC', 'Mã kiểm tra MIC'), o.mic ?? zeros(16), o.mic ? '16-byte integrity check' : 'Not set yet', L('Proves the sender really knows the PMK.', 'Chứng minh bên gửi thực sự biết khoá PMK.')),
      F(L('Key data length', 'Độ dài dữ liệu khoá'), u16(o.keyData?.length ?? 0), `${o.keyData?.length ?? 0} bytes`),
      ...(o.keyData?.length ? [F(L('Key data', 'Dữ liệu khoá'), o.keyData, `${o.keyData.length} bytes`)] : []),
    ],
    { short: 'EAPOL', summary: `4-Way Handshake Msg ${o.msgNum}/4` },
  )

// ── PPPoE & PPP ──────────────────────────────────────────────────────────────
export const pppoeDiscovery = (o: {
  code: number
  codeName: string
  sessionId?: number
  tags: FieldSpec[]
  color?: ColorKey
}): Layer => {
  const payloadLen = o.tags.reduce(
    (n, s) => n + (s.bytes === undefined ? 0 : typeof s.bytes === 'string' ? hex(s.bytes).length : s.bytes.length),
    0,
  )
  return layer(
    'PPPoE Discovery',
    o.color ?? 'blue',
    [
      F(L('Ver / Type', 'Phiên bản / Loại'), '11', 'Ver=1, Type=1'),
      F(L('Code', 'Mã'), u8(o.code), `${h8(o.code)} (${o.codeName})`),
      F(L('Session ID', 'Mã phiên'), u16(o.sessionId ?? 0), h16(o.sessionId ?? 0)),
      F(L('Length', 'Độ dài'), u16(payloadLen), `${payloadLen} bytes`),
      ...o.tags,
    ],
    { short: 'PPPoED', summary: o.codeName },
  )
}

export const pppoeSession = (pppProto: number, protoName: string, inner: Layer[], color: ColorKey = 'green'): Layer[] => {
  const innerLen = 2 + inner.reduce((n, l) => n + l.bytes.length, 0)
  return [
    layer(
      'PPPoE Session',
      color,
      [
        F(L('Ver / Type', 'Phiên bản / Loại'), '11', 'Ver=1, Type=1'),
        F(L('Code', 'Mã'), '00', 'Session data (0x00)'),
        F(L('Session ID', 'Mã phiên'), '00 42', '0x0042'),
        F(L('Length', 'Độ dài'), u16(innerLen), `${innerLen} bytes`),
        F(L('PPP Protocol', 'Giao thức PPP'), u16(pppProto), `${h16(pppProto)} (${protoName})`),
      ],
      { short: 'PPPoE', summary: protoName },
    ),
    ...inner,
  ]
}

// ── DHCP (BOOTP + Magic Cookie + Options) ────────────────────────────────────
export const dhcpLayer = (o: {
  op: 1 | 2
  msgType: number
  msgName: string
  xid?: number
  ciaddr?: string
  yiaddr?: string
  siaddr?: string
  chaddr: string
  options: FieldSpec[]
  color?: ColorKey
}): Layer =>
  layer(
    'DHCP',
    o.color ?? (o.op === 1 ? 'amber' : 'green'),
    [
      F(L('Op / Htype / Hlen / Hops', 'Op / Phần cứng / Độ dài'), [o.op, 1, 6, 0], o.op === 1 ? 'BootRequest (1)' : 'BootReply (2)'),
      F(L('Transaction ID', 'Mã giao dịch'), u32(o.xid ?? 0x3903f326), h32(o.xid ?? 0x3903f326), undefined, true),
      F(L('Secs / Flags', 'Giây / Cờ'), '00 00 80 00', 'Broadcast flag set'),
      F(L('Client IP (ciaddr)', 'IP máy khách'), ipBytes(o.ciaddr ?? '0.0.0.0'), o.ciaddr ?? '0.0.0.0'),
      F(L('Your IP (yiaddr)', 'IP cấp phát'), ipBytes(o.yiaddr ?? '0.0.0.0'), o.yiaddr ?? '0.0.0.0'),
      F(L('Server IP (siaddr)', 'IP máy chủ'), ipBytes(o.siaddr ?? '0.0.0.0'), o.siaddr ?? '0.0.0.0'),
      F(L('Gateway IP (giaddr)', 'IP cổng chuyển'), zeros(4), '0.0.0.0'),
      F(L('Client MAC', 'MAC máy khách'), [...macBytes(o.chaddr), ...zeros(10)], o.chaddr),
      F(L('Server name / Boot file', 'Tên máy chủ / Tệp khởi động'), zeros(192), '192 zero bytes (unused)'),
      F(L('Magic cookie', 'Magic cookie'), '63 82 53 63', '0x63825363 (DHCP)', L('Identifies the options that follow as DHCP.', 'Đánh dấu phần mở rộng phía sau là DHCP.')),
      F(L('Option 53: Message type', 'Tuỳ chọn 53: Loại thông điệp'), [53, 1, o.msgType], o.msgName),
      ...o.options,
      F(L('Option 255: End', 'Tuỳ chọn 255: Kết thúc'), 'ff', 'End of options'),
    ],
    { short: 'DHCP', summary: o.msgName },
  )

// ── BGP-4 ────────────────────────────────────────────────────────────────────
export const bgpLayer = (o: {
  type: 1 | 2 | 3 | 4
  typeName: string
  bodyFields?: FieldSpec[]
  color?: ColorKey
}): Layer => {
  const body = o.bodyFields ?? []
  const bodyLen = body.reduce(
    (n, s) => n + (s.bytes === undefined ? 0 : typeof s.bytes === 'string' ? hex(s.bytes).length : s.bytes.length),
    0,
  )
  const totalLen = 19 + bodyLen
  return layer(
    'BGP',
    o.color ?? 'amber',
    [
      F(L('Marker', 'Dấu đồng bộ'), new Array(16).fill(0xff), '16 × 0xff'),
      F(L('Length', 'Độ dài'), u16(totalLen), `${totalLen} bytes`),
      F(L('Type', 'Loại'), u8(o.type), `${o.type} (${o.typeName})`),
      ...body,
    ],
    { short: 'BGP', summary: o.typeName },
  )
}

// ── QUIC ─────────────────────────────────────────────────────────────────────
export const quicLayer = (o: {
  longHeader: boolean
  packetTypeName: string
  typeCode?: number
  dcid: Bytes
  scid?: Bytes
  pktNum: number
  payloadDesc: Txt
  payloadLen: number
  color?: ColorKey
}): Layer => {
  if (o.longHeader) {
    const first = 0xc0 | ((o.typeCode ?? 0) << 4)
    return layer(
      'QUIC',
      o.color ?? 'green',
      [
        F(L('Flags', 'Cờ'), u8(first), `${h8(first)} (Long Header: ${o.packetTypeName})`),
        F(L('Version', 'Phiên bản'), u32(1), '0x00000001 (QUIC v1, RFC 9000)'),
        F(L('DCID', 'DCID'), [o.dcid.length, ...o.dcid], `${o.dcid.length} bytes`, undefined, true),
        F(L('SCID', 'SCID'), [o.scid?.length ?? 0, ...(o.scid ?? [])], `${o.scid?.length ?? 0} bytes`, undefined, true),
        F(L('Packet number', 'Số gói'), u16(o.pktNum), String(o.pktNum)),
        F(L('Payload', 'Tải dữ liệu'), unknown(o.payloadLen), `${o.payloadLen} bytes`, o.payloadDesc),
      ],
      { short: 'QUIC', summary: o.packetTypeName },
    )
  }
  return layer(
    'QUIC',
    o.color ?? 'amber',
    [
      F(L('Flags', 'Cờ'), '40', 'Short Header (1-RTT protected)'),
      F(L('DCID', 'DCID'), o.dcid, '8-byte Connection ID', L('Lets a connection survive changing Wi-Fi ↔ 5G IP addresses.', 'Giúp kết nối giữ nguyên khi đổi địa chỉ IP giữa Wi-Fi ↔ 5G.'), true),
      F(L('Packet number', 'Số gói'), u16(o.pktNum), String(o.pktNum)),
      F(L('Encrypted frames', 'Khung mã hoá'), unknown(o.payloadLen), `${o.payloadLen} bytes`, o.payloadDesc),
    ],
    { short: 'QUIC', summary: o.packetTypeName },
  )
}

// ── ICMPv6 ───────────────────────────────────────────────────────────────────
export const icmpv6Layer = (o: {
  type: number
  typeName: string
  bodyFields: FieldSpec[]
  color?: ColorKey
}): Layer =>
  layer(
    'ICMPv6',
    o.color ?? 'blue',
    [
      F(L('Type', 'Loại'), u8(o.type), `${o.type} (${o.typeName})`),
      F(L('Code', 'Mã'), '00', '0'),
      F(L('Checksum', 'Checksum'), '00 00', '0x0000', L('Includes the IPv6 pseudo-header.', 'Bao gồm pseudo-header IPv6.')),
      ...o.bodyFields,
    ],
    { short: 'ICMPv6', summary: o.typeName },
  )

// ── IGMP ─────────────────────────────────────────────────────────────────────
export const igmpLayer = (o: {
  type: number
  typeName: string
  maxResp?: number
  groupIp: string
  color?: ColorKey
}): Layer =>
  layer(
    'IGMP',
    o.color ?? 'blue',
    [
      F(L('Type', 'Loại'), u8(o.type), `${h8(o.type)} (${o.typeName})`),
      F(L('Max response time', 'Thời gian phản hồi tối đa'), u8(o.maxResp ?? 0), `${(o.maxResp ?? 0) / 10}s`),
      F(L('Checksum', 'Checksum'), '1a 2b', '0x1a2b'),
      F(L('Group address', 'Địa chỉ nhóm'), ipBytes(o.groupIp), o.groupIp),
    ],
    { short: 'IGMP', summary: `${o.typeName} ${o.groupIp}` },
  )

// ── SMB2 ─────────────────────────────────────────────────────────────────────
export const smb2Layer = (o: {
  cmd: number
  cmdName: string
  msgId: number
  bodyFields: FieldSpec[]
  color?: ColorKey
  isResponse?: boolean
}): Layer => {
  const hdrLen = 64
  const bodyLen = o.bodyFields.reduce(
    (n, s) => n + (s.bytes === undefined ? 0 : typeof s.bytes === 'string' ? hex(s.bytes).length : s.bytes.length),
    0,
  )
  const nbLen = hdrLen + bodyLen
  return layer(
    'SMB2',
    o.color ?? (o.isResponse ? 'purple' : 'amber'),
    [
      F(L('NetBIOS length', 'Độ dài NetBIOS'), [0x00, (nbLen >> 16) & 0xff, (nbLen >> 8) & 0xff, nbLen & 0xff], `${nbLen} bytes`),
      F(L('Protocol ID', 'Mã giao thức'), 'fe 53 4d 42', '0xfe SMB'),
      F(L('Header size / Credits', 'Kích thước header'), '40 00 00 00 00 00 00 00', '64 bytes'),
      F(L('Status', 'Trạng thái'), zeros(4), o.isResponse ? 'STATUS_SUCCESS (0)' : '0'),
      F(L('Command', 'Lệnh'), [o.cmd & 0xff, (o.cmd >> 8) & 0xff], `${h16(o.cmd)} (${o.cmdName})`),
      F(L('Flags / Credits', 'Cờ / Credit'), o.isResponse ? '01 00 01 00 00 00 00 00' : '01 00 00 00 00 00 00 00', o.isResponse ? 'Response' : 'Request'),
      F(L('Message ID', 'Mã thông điệp'), u32le(o.msgId), String(o.msgId)),
      F(L('Tree/Session IDs', 'Mã Tree / Session'), zeros(32), 'Process + Tree + Session ID'),
      ...o.bodyFields,
    ],
    { short: 'SMB2', summary: o.cmdName },
  )
}

// ── Modbus/TCP ───────────────────────────────────────────────────────────────
export const modbusLayer = (o: {
  txId: number
  unitId?: number
  fc: number
  fcName: string
  dataFields: FieldSpec[]
  color?: ColorKey
}): Layer => {
  const pduBodyLen = 1 + o.dataFields.reduce(
    (n, s) => n + (s.bytes === undefined ? 0 : typeof s.bytes === 'string' ? hex(s.bytes).length : s.bytes.length),
    0,
  )
  const mbapLen = 1 + pduBodyLen
  return layer(
    'Modbus/TCP',
    o.color ?? 'amber',
    [
      F(L('Transaction ID', 'Mã giao dịch'), u16(o.txId), String(o.txId)),
      F(L('Protocol ID', 'Mã giao thức'), '00 00', '0 (Modbus)'),
      F(L('Length', 'Độ dài'), u16(mbapLen), `${mbapLen} bytes`),
      F(L('Unit ID', 'Mã thiết bị'), u8(o.unitId ?? 1), String(o.unitId ?? 1)),
      F(L('Function code', 'Mã hàm'), u8(o.fc), `${h8(o.fc)} (${o.fcName})`),
      ...o.dataFields,
    ],
    { short: 'Modbus', summary: o.fcName },
  )
}

// ── WireGuard ────────────────────────────────────────────────────────────────
export const wgLayer = (o: {
  msgType: 1 | 2 | 4
  msgName: string
  fields: FieldSpec[]
  color?: ColorKey
}): Layer =>
  layer(
    'WireGuard',
    o.color ?? 'teal',
    [F(L('Message type', 'Loại thông điệp'), [o.msgType, 0, 0, 0], `${o.msgType} (${o.msgName})`), ...o.fields],
    { short: 'WG', summary: o.msgName },
  )

// ── IKEv2 & ESP ──────────────────────────────────────────────────────────────
export const ikeLayer = (o: {
  exchangeType: number
  exchangeName: string
  flags: number
  msgId: number
  payloads: FieldSpec[]
  color?: ColorKey
}): Layer => {
  const payloadLen = o.payloads.reduce(
    (n, s) => n + (s.bytes === undefined ? 0 : typeof s.bytes === 'string' ? hex(s.bytes).length : s.bytes.length),
    0,
  )
  return layer(
    'IKEv2',
    o.color ?? 'blue',
    [
      F(L('Initiator SPI', 'SPI bên khởi tạo'), pseudo(8, 21), '8-byte SPI', undefined, true),
      F(L('Responder SPI', 'SPI bên đáp'), o.msgId === 0 && (o.flags & 0x08) ? zeros(8) : pseudo(8, 22), o.msgId === 0 && (o.flags & 0x08) ? '0' : '8-byte SPI', undefined, true),
      F(L('Next payload / Version', 'Payload kế / Phiên bản'), [0x21, 0x20], 'IKEv2 (2.0)'),
      F(L('Exchange type', 'Loại trao đổi'), u8(o.exchangeType), `${o.exchangeType} (${o.exchangeName})`),
      F(L('Flags', 'Cờ'), u8(o.flags), o.flags & 0x20 ? 'Response' : 'Initiator'),
      F(L('Message ID', 'Mã thông điệp'), u32(o.msgId), String(o.msgId)),
      F(L('Length', 'Độ dài'), u32(28 + payloadLen), `${28 + payloadLen} bytes`),
      ...o.payloads,
    ],
    { short: 'IKEv2', summary: o.exchangeName },
  )
}

export const espLayer = (spi: number, seq: number, encLen: number, color: ColorKey = 'teal'): Layer =>
  layer(
    'ESP',
    color,
    [
      F(L('SPI', 'SPI'), u32(spi), h32(spi), L('Identifies which IPsec security association (keys) to use.', 'Xác định bộ khoá IPsec nào cần dùng để giải mã.')),
      F(L('Sequence number', 'Số thứ tự'), u32(seq), String(seq)),
      F(L('Encrypted payload + ICV', 'Dữ liệu mã hoá + ICV'), unknown(encLen), `${encLen} bytes`, L('Original IP packet + TCP/HTTP hidden inside.', 'Gói IP + TCP/HTTP gốc được giấu bên trong.')),
    ],
    { short: 'ESP', summary: `SPI=${h32(spi)} Seq=${seq}` },
  )

// ── RTP & STUN ───────────────────────────────────────────────────────────────
export const rtpLayer = (o: {
  pt: number
  ptName: string
  seq: number
  ts: number
  ssrc?: number
  payloadLen: number
  color?: ColorKey
}): Layer =>
  layer(
    'RTP',
    o.color ?? 'purple',
    [
      F(L('Version / Flags', 'Phiên bản / Cờ'), '80', 'RTP v2'),
      F(L('Payload type', 'Loại dữ liệu'), u8(o.pt), `${o.pt} (${o.ptName})`),
      F(L('Sequence number', 'Số thứ tự'), u16(o.seq), String(o.seq)),
      F(L('Timestamp', 'Mốc thời gian'), u32(o.ts), String(o.ts)),
      F(L('SSRC', 'SSRC'), u32(o.ssrc ?? 0x12345678), h32(o.ssrc ?? 0x12345678), undefined, true),
      F(L('Media frames', 'Khung đa phương tiện'), unknown(o.payloadLen), `${o.payloadLen} bytes`),
    ],
    { short: 'RTP', summary: `${o.ptName} Seq=${o.seq}` },
  )

export const stunLayer = (o: {
  msgType: number
  msgName: string
  attrs?: FieldSpec[]
  color?: ColorKey
}): Layer => {
  const attrs = o.attrs ?? []
  const attrLen = attrs.reduce(
    (n, s) => n + (s.bytes === undefined ? 0 : typeof s.bytes === 'string' ? hex(s.bytes).length : s.bytes.length),
    0,
  )
  return layer(
    'STUN',
    o.color ?? 'green',
    [
      F(L('Message type', 'Loại thông điệp'), u16(o.msgType), `${h16(o.msgType)} (${o.msgName})`),
      F(L('Message length', 'Độ dài'), u16(attrLen), `${attrLen} bytes`),
      F(L('Magic cookie', 'Magic cookie'), '21 12 a4 42', '0x2112A442'),
      F(L('Transaction ID', 'Mã giao dịch'), pseudo(12, 33), '12 bytes', undefined, true),
      ...attrs,
    ],
    { short: 'STUN', summary: o.msgName },
  )
}

export { frameLen, ethernet, ipv4, tcp, tcpFrame, udpFrame, IN, OUT, IP, MAC, ascii, u8, u16, u32, ipBytes, ip6Bytes, macBytes, zeros, unknown, pseudo, hex }
