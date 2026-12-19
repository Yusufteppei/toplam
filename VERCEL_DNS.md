# Toplam Vercel DNS

Domain to connect: `toplam.zaidyusuf.com`  
Vercel project: `toplam`  
Vercel production branch: `main`

## Required record for `toplam.zaidyusuf.com`

Use this CNAME record at your DNS provider:

| Type | Host / Name | Value / Target | TTL |
| --- | --- | --- | --- |
| CNAME | `toplam` | `49cb5c7d1739ded8.vercel-dns-017.com` | Automatic / 300 |

The trailing-dot form is equivalent:

`49cb5c7d1739ded8.vercel-dns-017.com.`

Vercel fallback CNAME:

`cname.vercel-dns.com`

Remove any existing `A`, `AAAA`, or conflicting `CNAME` record named
`toplam` before adding the CNAME. Vercel custom domains are excluded from the
project's Vercel Authentication protection, so `toplam.zaidyusuf.com` will be
public once DNS resolves.

## A records (optional root-domain setup)

These A records are Vercel's current recommended values for the root domain
`zaidyusuf.com`. They are **not required** for `toplam.zaidyusuf.com`; the
subdomain should use the CNAME above.

| Type | Host / Name | Value | TTL |
| --- | --- | --- | --- |
| A | `@` | `216.198.79.1` | Automatic / 300 |
| A | `@` | `64.29.17.1` | Automatic / 300 |

Vercel fallback A record:

| Type | Host / Name | Value | TTL |
| --- | --- | --- | --- |
| A | `@` | `76.76.21.21` | Automatic / 300 |

Do not mix the two A-record sets.

## Namecheap setup

The current nameservers for `zaidyusuf.com` are
`dns1.registrar-servers.com` and `dns2.registrar-servers.com`. In Namecheap:

1. Open **Domain List** and select `zaidyusuf.com`.
2. Open **Advanced DNS**.
3. Add the `toplam` CNAME record from the table above.
4. Delete any conflicting `A`, `AAAA`, or `CNAME` records for `toplam`.
5. Wait for DNS propagation, then verify with:

```bash
vercel domains verify toplam.zaidyusuf.com --json
```

Expected verification result: `configuredBy: "dns"` and
`domainStatus: "valid-configuration"`.
