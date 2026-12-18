// ─────────────────────────────────────────────────────────────────────────────
// Protocol Explorer data model.
// Every lesson (src/protocols/*.ts) exports one `Protocol` built with these types.
// ─────────────────────────────────────────────────────────────────────────────

/** Supported content languages. */
export type Lang = 'en' | 'vi'

/** A localised string. Use the `L(en, vi)` helper from lib/text.ts. */
export interface LText {
  en: string
  vi: string
}

/** Either a localised string or a plain string that is the same in every language (IPs, hostnames, hex). */
export type Txt = LText | string

/**
 * Colour keys used for legend dots, packet rows, arrows and byte-layer tints.
 * They map to CSS variables `--c-<key>` (see styles/theme.css).
 */
export type ColorKey =
  | 'blue' // DNS / generic first colour
  | 'green' // TCP / handshakes
  | 'amber' // requests
  | 'purple' // responses
  | 'teal'
  | 'red'
  | 'pink'
  | 'navy'
  | 'grey'
  | 'orange'

export type Category = 'core' | 'application' | 'security' | 'openstack'

/** Icon drawn for a node in the isometric network view. */
export type NodeKind =
  | 'laptop' // the client
  | 'router' // home router / generic router
  | 'cloud' // "Internet"
  | 'server' // web / mail / generic server tower
  | 'dns' // stacked-disk DNS / database server
  | 'switch'
  | 'ap' // Wi-Fi access point
  | 'nas'
  | 'tv' // TV / set-top box
  | 'plc' // industrial PLC
  | 'phone' // IP phone / mobile
  | 'camera' // IP camera
  | 'proxy'
  | 'shield' // VPN / firewall / gateway
  | 'tower' // ISP / transit / BGP router (big router)
  | 'clock' // time server
  | 'key' // auth server (RADIUS etc.)
  | 'vm' // OpenStack virtual machine
  | 'osd' // Ceph OSD storage node

export interface NodeDef {
  id: string
  kind: NodeKind
  /** Display name, e.g. 'Client', 'Web Server', 'www.example.com'. */
  label: Txt
  /** Second line, usually an IP address. */
  sub?: Txt
  /**
   * Position of the node centre in the network canvas viewBox (0..1000 × 0..600).
   * Leave ~90px margin at the edges for labels.
   */
  x: number
  y: number
  /** Where to put the label relative to the icon (default 'below'). */
  labelPos?: 'below' | 'above' | 'left' | 'right'
}

/** One decoded field inside a layer of a packet. */
export interface Field {
  name: Txt
  /** Human-readable value, e.g. '0x0800 (IPv4)', '192.168.1.10'. */
  value: string
  /** Short explanation shown under the value. */
  desc?: Txt
  /** Number of bytes this field occupies (offset is implicit: fields are laid out in order). 0 = no bytes (annotation only). */
  len: number
  /** True when the value is an example that differs in every real capture (shows an "E.G." badge). */
  example?: boolean
}

/** A protocol layer inside a packet (Ethernet II, IPv4, TCP, HTTP …). */
export interface Layer {
  /** Heading, e.g. 'Ethernet II', 'IPv4', 'TCP', 'HTTP'. */
  name: string
  /** Short label for the proportional byte bar, defaults to name. */
  short?: string
  /** Text shown after the heading, e.g. '192.168.1.10 → 203.0.113.10'. */
  summary?: string
  color: ColorKey
  /**
   * Raw bytes of this layer. `-1` marks a byte the lesson cannot show
   * (encrypted / random / file content); rendered as `··`.
   */
  bytes: number[]
  /** Decoded fields; the sum of `len` should equal bytes.length (validated). */
  fields: Field[]
}

export interface Packet {
  /** Seconds since the lesson started, e.g. 0.058. */
  t: number
  /** Node ids (must exist in protocol.nodes). */
  from: string
  to: string
  /**
   * Optional list of node ids the packet animates through, including from and to.
   * Default: [from, to] (or the shortest path over protocol.links).
   */
  path?: string[]
  /** Address text for the SOURCE / DESTINATION columns. */
  src: string
  dst: string
  /** PROTOCOL column, e.g. 'TCP', 'HTTP', 'TLSv1.3'. */
  proto: string
  /** INFO column, e.g. '52344 → 80 [SYN] Seq=0'. */
  info: string
  color: ColorKey
  /** Shown as a red LOST badge; the animation stops half way. */
  lost?: boolean
  /** Displayed SIZE in bytes when it differs from the frame length (e.g. multi-segment responses). */
  size?: number
  /** Short title on the animated callout card, e.g. 'GET /'. */
  label: string
  /** Up to 3 short preview lines on the callout card, e.g. ['GET / HTTP/1.1', 'Host: www.example.com']. */
  preview?: string[]
  /** Where the capture is seen from (inspector subtitle). Defaults to protocol.vantage. */
  vantage?: Txt
  /** The bytes of (the first frame of) this packet, outermost layer first. */
  layers: Layer[]
}

export interface Fact {
  k: Txt
  v: Txt
}

export interface Step {
  /** Short upper-case-able title, e.g. 'TCP Connection'. */
  title: Txt
  /** One-line subtitle, e.g. 'Establishes a reliable link'. */
  sub: Txt
  /** Explanation paragraph (2–5 sentences, plain English, friendly). */
  text: Txt
  /** Indices into protocol.packets that are sent during this step (in order). May be empty. */
  packets: number[]
  /** Key/value facts shown under the explanation. */
  facts?: Fact[]
  /** Node ids to emphasise during this step (optional). */
  focus?: string[]
}

export interface LegendItem {
  color: ColorKey
  label: Txt
}

export interface Protocol {
  /** URL-safe id, e.g. 'http', 'dns-over-https'. */
  id: string
  /** Short name shown in the list, e.g. 'HTTP', 'TLS/SSL'. */
  name: string
  /** Subtitle in the list, e.g. 'Hypertext Transfer Protocol'. */
  title: Txt
  category: Category
  /** OSI layer number 1..7 shown in the header strip. */
  osi: 1 | 2 | 3 | 4 | 5 | 6 | 7
  /** Plain-English overview paragraph. */
  overview: Txt
  /** Spec table, e.g. LAYER / DEFAULT PORT / TRANSPORT / DEFINED IN. */
  facts: Fact[]
  nodes: NodeDef[]
  /** Undirected links drawn as dashed lines: [nodeIdA, nodeIdB]. */
  links: [string, string][]
  /** Lifelines for the sequence view in order. Default: every node used as a packet endpoint, in nodes order. */
  lanes?: string[]
  legend: LegendItem[]
  /** Small note after the legend, e.g. 'Data ACKs not shown'. */
  legendNote?: Txt
  /** Default inspector subtitle, e.g. "Seen on the laptop's home network". */
  vantage: Txt
  steps: Step[]
  packets: Packet[]
}
