import type { Protocol } from '../types'
import { ethernetProtocol, pppoeProtocol, wifiProtocol, wpa3Protocol, radiusProtocol, captivePortalProtocol } from './link-wifi'
import { smtpProtocol, pop3Protocol, imapProtocol, ftpProtocol, smbProtocol, modbusProtocol } from './mail-files'
import { dnsProtocol, dnsOverHttpsProtocol, dnssecProtocol, dhcpProtocol, ntpProtocol } from './naming-config'
import { ipProtocol, bgpProtocol, ipv6Protocol, icmpProtocol, igmpProtocol } from './network'
import { cephRbdProtocol, cephRgwProtocol } from './openstack'
import { webrtcProtocol, sipProtocol, rtspProtocol, rtmpProtocol } from './realtime'
import { sshProtocol, tlsProtocol, httpProxyProtocol, socks5Protocol, reverseProxyProtocol, wireguardProtocol, ipsecProtocol } from './security-proxy-vpn'
import { quicProtocol, tcpProtocol, udpProtocol } from './transport'
import { httpProtocol, httpsProtocol, websocketProtocol } from './web'

export const PROTOCOLS: Protocol[] = [
  httpProtocol,
  httpsProtocol,
  websocketProtocol,
  webrtcProtocol,
  sipProtocol,
  rtspProtocol,
  rtmpProtocol,
  quicProtocol,
  tcpProtocol,
  udpProtocol,
  ipProtocol,
  bgpProtocol,
  ipv6Protocol,
  dnsProtocol,
  dnsOverHttpsProtocol,
  dnssecProtocol,
  dhcpProtocol,
  icmpProtocol,
  igmpProtocol,
  ntpProtocol,
  ethernetProtocol,
  pppoeProtocol,
  wifiProtocol,
  wpa3Protocol,
  radiusProtocol,
  captivePortalProtocol,
  smtpProtocol,
  pop3Protocol,
  imapProtocol,
  ftpProtocol,
  smbProtocol,
  sshProtocol,
  tlsProtocol,
  httpProxyProtocol,
  socks5Protocol,
  reverseProxyProtocol,
  wireguardProtocol,
  ipsecProtocol,
  modbusProtocol,
  cephRbdProtocol,
  cephRgwProtocol,
]
