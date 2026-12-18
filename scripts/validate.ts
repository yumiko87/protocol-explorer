import { PROTOCOLS } from '../src/protocols/index'
import type { LText, Layer, Protocol } from '../src/types'

declare const process: { exit(code?: number): never }

let errors = 0
const err = (msg: string) => {
  console.error('ERROR:', msg)
  errors++
}

const checkText = (v: unknown, path: string) => {
  if (v == null || typeof v === 'string') return
  if (Array.isArray(v)) {
    v.forEach((item, i) => checkText(item, `${path}[${i}]`))
    return
  }
  if (typeof v === 'object') {
    const obj = v as Record<string, unknown>
    if ('en' in obj && 'vi' in obj && Object.keys(obj).length === 2) {
      const lt = obj as unknown as LText
      if (typeof lt.en !== 'string' || !lt.en.trim()) err(`${path}.en is empty`)
      if (typeof lt.vi !== 'string' || !lt.vi.trim()) err(`${path}.vi is empty`)
      return
    }
    for (const [k, val] of Object.entries(obj)) {
      if (k === 'bytes' || k === 'fields') continue
      checkText(val, `${path}.${k}`)
    }
  }
}

const hasPath = (p: Protocol, from: string, to: string, explicitPath?: string[]): boolean => {
  if (explicitPath && explicitPath.length >= 2) {
    if (explicitPath[0] !== from || explicitPath[explicitPath.length - 1] !== to) return false
    const nodeIds = new Set(p.nodes.map((n) => n.id))
    return explicitPath.every((id) => nodeIds.has(id))
  }
  if (from === to) return true
  const adj = new Map<string, string[]>()
  for (const n of p.nodes) adj.set(n.id, [])
  for (const [a, b] of p.links) {
    adj.get(a)?.push(b)
    adj.get(b)?.push(a)
  }
  const seen = new Set<string>([from])
  const queue = [from]
  while (queue.length) {
    const cur = queue.shift()!
    if (cur === to) return true
    for (const nxt of adj.get(cur) ?? []) {
      if (!seen.has(nxt)) {
        seen.add(nxt)
        queue.push(nxt)
      }
    }
  }
  return false
}

const validateLayer = (l: Layer, prefix: string) => {
  if (!l.bytes.length) err(`${prefix}: layer has 0 bytes`)
  for (let i = 0; i < l.bytes.length; i++) {
    const b = l.bytes[i]
    if (!Number.isInteger(b) || (b !== -1 && (b < 0 || b > 255))) {
      err(`${prefix}: invalid byte at offset ${i}: ${b}`)
      break
    }
  }
  const fieldSum = l.fields.reduce((s, f) => s + f.len, 0)
  if (fieldSum !== l.bytes.length) {
    err(`${prefix}: sum of field lens (${fieldSum}) !== bytes.length (${l.bytes.length})`)
  }
}

const run = () => {
  if (PROTOCOLS.length !== 41) err(`Expected 41 protocols, got ${PROTOCOLS.length}`)

  const counts = { core: 0, application: 0, security: 0, openstack: 0 }
  const seenIds = new Set<string>()
  let totalSteps = 0
  let totalPackets = 0
  let totalLayers = 0
  let totalBytes = 0

  for (const p of PROTOCOLS) {
    if (seenIds.has(p.id)) err(`Duplicate protocol id: ${p.id}`)
    seenIds.add(p.id)
    counts[p.category]++
    if (p.osi < 1 || p.osi > 7 || !Number.isInteger(p.osi)) err(`${p.id}: invalid OSI layer ${p.osi}`)

    checkText(p, p.id)

    const nodeIds = new Set<string>()
    for (const n of p.nodes) {
      if (nodeIds.has(n.id)) err(`${p.id}: duplicate node id ${n.id}`)
      nodeIds.add(n.id)
      if (n.x < 0 || n.x > 1000 || n.y < 0 || n.y > 600) {
        err(`${p.id}: node ${n.id} coordinates (${n.x}, ${n.y}) out of 0..1000 x 0..600`)
      }
    }

    for (const [a, b] of p.links) {
      if (!nodeIds.has(a) || !nodeIds.has(b)) err(`${p.id}: link [${a}, ${b}] references unknown node`)
    }

    const coveredPackets = new Set<number>()
    if (!p.steps.length) err(`${p.id}: has 0 steps`)
    p.steps.forEach((s, si) => {
      totalSteps++
      for (const pi of s.packets) {
        if (pi < 0 || pi >= p.packets.length || !Number.isInteger(pi)) {
          err(`${p.id} step ${si + 1}: invalid packet index ${pi}`)
        } else {
          coveredPackets.add(pi)
        }
      }
      for (const fId of s.focus ?? []) {
        if (!nodeIds.has(fId)) err(`${p.id} step ${si + 1}: focus references unknown node ${fId}`)
      }
    })

    if (!p.packets.length) err(`${p.id}: has 0 packets`)
    let prevT = -1
    p.packets.forEach((pkt, pi) => {
      totalPackets++
      if (!nodeIds.has(pkt.from)) err(`${p.id} pkt ${pi}: unknown from node ${pkt.from}`)
      if (!nodeIds.has(pkt.to)) err(`${p.id} pkt ${pi}: unknown to node ${pkt.to}`)
      if (!hasPath(p, pkt.from, pkt.to, pkt.path)) {
        err(`${p.id} pkt ${pi}: no valid path from ${pkt.from} to ${pkt.to}`)
      }
      if (pkt.t < prevT) err(`${p.id} pkt ${pi}: timestamp ${pkt.t} < previous ${prevT}`)
      prevT = pkt.t
      if (!coveredPackets.has(pi)) err(`${p.id} pkt ${pi}: not referenced by any step`)
      if (!pkt.layers.length) err(`${p.id} pkt ${pi}: has 0 layers`)
      pkt.layers.forEach((l, li) => {
        totalLayers++
        totalBytes += l.bytes.length
        validateLayer(l, `${p.id} pkt ${pi} (${pkt.label}) layer ${li} (${l.name})`)
      })
    })
  }

  if (counts.core !== 11) err(`Expected 11 core protocols, got ${counts.core}`)
  if (counts.application !== 19) err(`Expected 19 application protocols, got ${counts.application}`)
  if (counts.security !== 9) err(`Expected 9 security protocols, got ${counts.security}`)
  if (counts.openstack !== 2) err(`Expected 2 openstack protocols, got ${counts.openstack}`)

  console.log(
    `Validated ${PROTOCOLS.length} protocols (core=${counts.core}, application=${counts.application}, security=${counts.security}, openstack=${counts.openstack}), ` +
      `${totalSteps} steps, ${totalPackets} packets, ${totalLayers} layers, ${totalBytes} bytes.`,
  )
  if (errors > 0) {
    console.error(`Failed with ${errors} error(s).`)
    process.exit(1)
  }
  console.log('All checks passed!')
}

run()
