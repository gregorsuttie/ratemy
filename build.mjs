// Builds the RateMy site: index.html, docs/index.html and one docs page per product.
// Run:  node build.mjs
// To mark a product as published, set its `repo` to the GitHub URL below and rebuild.
import { writeFileSync, mkdirSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const PROFILE = 'https://github.com/gsuttie';

// A short fingerprint of the stylesheet and script, added to their URLs so browsers
// fetch the new files after a change instead of showing a cached copy.
const VER = createHash('sha1')
  .update(readFileSync(join(here, 'assets', 'site.css')))
  .update(readFileSync(join(here, 'assets', 'site.js')))
  .digest('hex').slice(0, 8);

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/* ── Icons (24px stroke) ──────────────────────────────────────────────── */
const svg = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const icons = {
  shield: svg('<path d="M12 3l8 3v6c0 4.5-3.2 8-8 9-4.8-1-8-4.5-8-9V6z"/><circle cx="12" cy="11.5" r="3"/><path d="M9 11.5h6M12 8.5v6"/>'),
  wall: svg('<rect x="3" y="4" width="18" height="16" rx="1.5"/><path d="M3 9.3h18M3 14.7h18M9 4v5.3M15 4v5.3M6 9.3v5.4M12 9.3v5.4M18 9.3v5.4M9 14.7V20M15 14.7V20"/>'),
  radar: svg('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.5"/><path d="M12 12l6.4-6.4"/><circle cx="12" cy="12" r="1"/>'),
  database: svg('<ellipse cx="12" cy="6" rx="8" ry="3"/><path d="M4 6v6c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6"/>'),
  backup: svg('<path d="M4 12a8 8 0 1 1 2.6 5.9"/><path d="M4 18v-5h5"/><path d="M12 8v4l3 2"/>'),
  globe: svg('<circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.400-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.500 5.600 12 3z"/>'),
  key: svg('<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M16 7l3 3M14 9l2 2"/>'),
  layers: svg('<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 12.5l9 5 9-5M3 17l9 5 9-5"/>'),
  branch: svg('<circle cx="6" cy="5" r="2.5"/><circle cx="6" cy="19" r="2.5"/><circle cx="18" cy="8" r="2.5"/><path d="M6 7.5v9M18 10.5c0 4-6 3-12 6"/>'),
  github: '<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"/></svg>',
  book: svg('<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 21a2 2 0 0 1 2-2h13v2"/>'),
  left: svg('<path d="M15 5l-7 7 7 7"/>'),
  right: svg('<path d="M9 5l7 7-7 7"/>'),
  pause: svg('<path d="M9 5v14M15 5v14"/>'),
  play: svg('<path d="M8 5l11 7-11 7z"/>'),
  check: svg('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
};

/* ── Products ─────────────────────────────────────────────────────────── */
const AZ_PREREQ = '.NET 10 SDK, the Azure CLI, and a signed-in account with Reader access to the subscriptions you want to scan.';
const azRun = (dir) => `az login                       # optionally: az login --tenant <tenant-id>\ncd src/${dir}\ndotnet run`;
const BANDS = 'A is 90 or more, B is 75 or more, C is 60 or more, D is 45 or more, E is 30 or more, and F is anything below 30.';
const scoreCols = ['Category', 'Points', 'What earns it'];

const products = [
  {
    id: 'ratemywaf', name: ['RateMy', 'WAF'], icon: 'shield', port: 5210, dir: 'RateMyWaf',
    repo: 'https://github.com/gsuttie/ratemywaf',
    tag: 'Find every Azure Web Application Firewall in a tenant, grade each one A to F, and see exactly which change lifts the grade.',
    rates: ['Front Door WAFs, per endpoint and custom domain', 'Application Gateway WAFs, per HTTP listener', 'WAF logs, sorted into false positives and real attacks'],
    sample: { rows: [['a', 'fd-contoso-prod', 96], ['b', 'agw-shop-uksouth', 81], ['c', 'fd-marketing', 64], ['f', 'agw-legacy-internal', 12]], win: ['Switch fd-marketing to Prevention mode', 'C becomes B'] },
    intro: [
      'RateMyWAF is a read-only Blazor Server app. It finds the Web Application Firewalls in the Azure subscriptions you choose, scores each one out of 100, and turns the score into a grade from A to F.',
      'Every gap comes with the fix, the points the fix gains and the grade it would produce, so you always know which change is worth doing first.',
    ],
    flowsTitle: 'What it rates',
    flows: [
      ['Front Door WAFs', 'Classic, Standard and Premium Front Doors. Coverage is rated per endpoint and custom domain against the WAF security policies that actually cover them.'],
      ['Application Gateway WAFs', 'Application Gateways of any tier. Coverage is rated per HTTP listener: gateway-level policy, per-listener policy or the legacy inline WAF configuration. Non-WAF tiers are called out.'],
    ],
    steps: [
      ['Scope', 'Pick the tenant and subscriptions. Only subscriptions that contain the product are highlighted.'],
      ['Grades', 'A to F per resource, findings with fixes, the policy inventory and Word reports.'],
      ['Logs', 'WAF log analysis that separates false positives from real attacks, with fix scripts.'],
    ],
    scoring: [
      ['WAF coverage and state', 30, 'An enabled WAF policy on every endpoint, domain or listener (pro-rated).'],
      ['Prevention mode', 20, 'Linked policies blocking rather than only logging (pro-rated).'],
      ['Managed rule protection', 20, 'Default rule set 10, on the latest version 5, Bot Manager rule set 5.'],
      ['Logging and monitoring', 15, 'WAF diagnostic logs enabled 10, flowing to Log Analytics 5.'],
      ['Tuning hygiene', 10, 'Deductions for disabled managed rules, action overrides and exclusions.'],
      ['Hardening extras', 5, 'Rate-limit rule 2, geo or IP rule 1, request body inspection 2.'],
    ],
    caps: [['f', 'No enabled WAF at all.'], ['d', 'Any endpoint, domain or listener without a WAF. No WAF is worse than a detection-only WAF.'], ['c', 'Detection-only mode.'], ['c', 'No managed rule set.'], ['b', 'WAF logging switched off.']],
    perms: ['Reader on the subscriptions.', 'Log Analytics Reader on the workspace the WAF logs land in, for the Logs step.'],
    reads: [
      'Front Doors (classic and CDN profiles with a Front Door SKU), their endpoints, custom domains and security policies.',
      'Application Gateways, listeners, URL path rules and legacy inline WAF configuration.',
      'WAF policies: state, mode, managed rule sets and overrides, exclusions, custom rules and associations.',
      'The latest available managed rule set versions per product.',
      'Diagnostic settings: which WAF log categories are enabled and where they go.',
      'For the Logs step, a Log Analytics query over the WAF log tables.',
    ],
    readsVia: 'Everything is read through Azure Resource Graph and ARM GET calls.',
    fixNote: 'The fix scripts it generates are PowerShell that you review and run yourself.',
    extras: [
      ['Where the logs are queried from', ['Resources often have several diagnostic settings, sometimes pointing at workspaces in other subscriptions. The Logs step lists every Log Analytics workspace your credential can see across the tenant and pre-selects the one the resource sends its firewall log to. "Auto-detect" falls back to a resource-centric query, which lets Azure locate the workspace.']],
    ],
  },
  {
    id: 'ratemyazurefirewall', name: ['RateMy', 'Azure|Firewall'], icon: 'wall', port: 5220, dir: 'RateMyAzureFirewall',
    repo: 'https://github.com/gsuttie/ratemyAzureFirewall',
    tag: 'Find every Azure Firewall in a tenant, grade each one A to F, and see exactly which change lifts the grade.',
    rates: ['Firewalls in hub virtual networks', 'Firewalls in Virtual WAN secured hubs', 'Firewall logs, sorted into legitimate traffic and real attacks'],
    sample: { rows: [['a', 'afw-hub-uksouth', 93], ['b', 'afw-hub-westeurope', 78], ['c', 'afw-vwan-hub-01', 61], ['d', 'afw-dev-classic', 47]], win: ['Set threat intelligence to Deny on afw-vwan-hub-01', 'C becomes B'] },
    intro: [
      'RateMyAzureFirewall is a read-only Blazor Server app. It finds the Azure Firewalls in the subscriptions you choose and grades each one from A to F on the policy and rules that drive it.',
      'It is built the same way as RateMyWAF: the same wizard, the same look and the same 100-point scoring skeleton, applied to Azure Firewall.',
    ],
    flowsTitle: 'What it rates',
    flows: [
      ['VNet Firewalls', 'Azure Firewalls deployed in a hub virtual network. Rated on the Firewall Policy, or the classic inline rules, that drives them.'],
      ['Secured Hub Firewalls', 'Azure Firewalls inside Virtual WAN secured hubs, managed through Firewall Manager. Base-policy inheritance is resolved, so the effective rules, threat intelligence and IDPS settings are what gets rated.'],
    ],
    steps: [
      ['Scope', 'Pick the tenant and subscriptions. Only subscriptions that contain that deployment model are highlighted.'],
      ['Grades', 'A to F per firewall, findings with fixes, the policy inventory and Word reports.'],
      ['Logs', 'Firewall log analysis that separates legitimate traffic from real attacks, with fix scripts.'],
    ],
    scoring: [
      ['Policy and rule coverage', 30, 'A Firewall Policy or classic rules attached 15, application (FQDN) rules 10, network rules 5.'],
      ['Threat intelligence', 20, 'Deny 20, Alert only 10, Off 0.'],
      ['IDPS and TLS inspection', 20, 'Premium tier 5, IDPS in Deny 10 (Alert 5), TLS inspection configured 5.'],
      ['Logging and monitoring', 15, 'Firewall diagnostic logs enabled 10, flowing to Log Analytics 5.'],
      ['Rule hygiene', 10, 'Deductions for network rules that allow any destination on any port, application rules that allow *, and DNAT rules publishing RDP or SSH to any source.'],
      ['Hardening extras', 5, 'DNS proxy 2, availability zones 1, web categories or URL filtering 2.'],
    ],
    caps: [['f', 'No policy or rules.'], ['d', 'A policy with no rules.'], ['d', 'Threat intelligence off.'], ['c', 'Threat intelligence in alert-only mode.'], ['b', 'No IDPS: Standard or Basic tier, classic rules, or IDPS off.'], ['b', 'Firewall logging off.']],
    perms: ['Reader on the subscriptions.', 'Log Analytics Reader on the workspace the firewall logs land in, for the Logs step.'],
    reads: [
      'Azure Firewalls: SKU and tier, attached Firewall Policy, availability zones, IP configurations, virtual hub, forced tunnelling and any classic inline rule collections.',
      'Firewall Policies: tier, threat intelligence mode and allow list, IDPS mode, bypass rules and signature overrides, TLS inspection, DNS proxy, base and child policies.',
      'Every rule collection group with its network, application and DNAT rules, flagged for overly permissive patterns.',
      'Diagnostic settings: which firewall log categories are enabled and where they go.',
      'For the Logs step, a Log Analytics query over the structured AZFW tables and the legacy AzureDiagnostics rows.',
    ],
    readsVia: 'Everything is read through Azure Resource Graph and ARM GET calls.',
    fixNote: 'The fix scripts it generates are PowerShell that you review and run yourself.',
    extras: [],
  },
  {
    id: 'ratemyazuresecurity', name: ['RateMy', 'Azure|Security'], icon: 'radar', port: 5220, dir: 'RateMyAzureSecurity', unit: 'subscription',
    repo: 'https://github.com/gsuttie/ratemyazuresecurity',
    tag: 'Find everything in an Azure tenant that faces the Internet, follow the path traffic takes to reach it, and grade each subscription A to F.',
    rates: ['Every Internet-facing resource, shown as a path with a verdict', 'WAFs, Azure Firewall, the hub network and open data services', 'Defender for Cloud secure score, plans and open recommendations'],
    sample: { rows: [['a', 'Contoso Connectivity', 98], ['b', 'Contoso Production', 77], ['f', 'Contoso Dev-Test', 20]], win: ['Put the 5 open entry points in Contoso Dev-Test behind a WAF or firewall', 'F becomes E'] },
    sampleNote: 'The whole flow then runs on a built-in estate of a connectivity hub, a production spoke and an unconnected dev/test subscription',
    intro: [
      'RateMyAzureSecurity is a read-only Blazor Server app. It finds what is exposed to the Internet in the Azure subscriptions you choose, works out what stands in front of each resource, scores each subscription out of 100, and turns the score into a grade from A to F.',
      'Each Internet-facing resource is shown as a path, from the Internet through a public IP, Front Door, Application Gateway or Azure Firewall to the backend, with one of five verdicts and the reason for it.',
    ],
    flowsTitle: 'The five verdicts',
    flowCols: ['Verdict', 'What it means'],
    flows: [
      ['Critical', 'Management ports (22, 3389, 5985, 5986) or all ports open to the whole Internet, a data store open to every address, or data readable without credentials.'],
      ['Direct', 'Reachable from the Internet with nothing inspecting the traffic.'],
      ['Partial', 'Something is in front, but it only logs, can be bypassed, or is only partly restricted.'],
      ['Protected', 'Reached only through a WAF in Prevention mode, a hardened firewall, or a restricted network rule set.'],
      ['Not exposed', 'Has a public address or hostname, but nothing can reach it.'],
    ],
    steps: [
      ['Scope', 'Pick the tenant and subscriptions. Subscriptions that look like a hub, with a firewall, gateways or a virtual hub, are marked.'],
      ['Grades', 'The overall grade, the hub and network topology, a rating per subscription with its improvements, findings with fixes and Word reports.'],
      ['Exposure', 'Every Internet-facing resource as a path from the Internet to the backend, with a verdict and the reason for it.'],
      ['Recommendations', 'Defender for Cloud secure score and plans, plus the open Defender for Cloud and Azure Advisor security recommendations.'],
    ],
    scoring: [
      ['Internet exposure', 25, 'Share of compute and application entry points that are protected rather than open, weighted by how badly.'],
      ['Edge protection', 20, 'WAF in Prevention on every web edge 14, Azure Firewall threat intelligence and IDPS 6.'],
      ['Network architecture', 15, 'Connected to a hub 6, NSG on every workload subnet 4, forced egress through a firewall 3, DDoS protection 2.'],
      ['Data and platform services', 15, 'Storage, databases, vaults and registries private or restricted rather than open.'],
      ['Defender for Cloud', 15, 'Relevant Defender plans switched on 8, secure score 7.'],
      ['Open recommendations', 10, 'Few high-severity Defender recommendations 6, few high-impact Advisor security recommendations 4.'],
    ],
    caps: [['d', 'Management ports or all ports open to the Internet.'], ['d', 'A data store open to the whole Internet or readable anonymously.'], ['c', 'A public web edge without a WAF.'], ['b', 'No Defender for Cloud plan switched on.']],
    capsNote: 'The weakest subscription sets the overall grade.',
    perms: ['Reader on the subscriptions.', 'Security Reader is useful where Reader alone does not return Defender for Cloud data. A part of the scan that cannot be read is listed as a warning on the Grades step rather than failing the scan.'],
    reads: [
      'Resource Graph Resources: public IPs, network interfaces, NSGs, load balancers, Application Gateways, Front Doors, WAF policies, virtual networks and peerings, route tables, Azure Firewalls and firewall policies, virtual hubs, gateways, web apps, container apps, AKS, API Management and container groups.',
      'Data and platform services: Storage, Key Vault, SQL, PostgreSQL and MySQL flexible servers, Cosmos DB, Container Registry, Azure AI services and AI Search, for public network access, firewall rules and private endpoints.',
      'Resource Graph cdnresources: Front Door endpoints, custom domains and security policies.',
      'Resource Graph securityresources and advisorresources: Defender plans, secure score, unhealthy assessments and Advisor security recommendations.',
      'ARM GET: Front Door origins, firewall policy rule collection groups (DNAT rules), web app access restrictions, SQL, PostgreSQL and MySQL firewall rules, and blob container access levels.',
    ],
    readsVia: 'Everything is read through Azure Resource Graph and ARM GET calls. To find the hub, the network topology is read across every subscription the credential can see in the tenant, not only the ones selected. Everything else is read for the selected subscriptions only.',
    fixNote: 'The fixes it suggests are steps you carry out yourself.',
    extras: [
      ['Know the limits', [[
        'The Resource Graph queries and ARM API versions have been exercised against the sample estate and canned JSON in the tests, not yet against a live tenant.',
        'Not covered: Service Bus, Event Hubs, Redis, Static Web Apps, and the network interfaces of virtual machine scale sets.',
        'NSG evaluation considers inbound TCP and any-protocol rules with Internet-wide sources. Application security groups and Azure Virtual Network Manager security admin rules are not evaluated.',
        'A grade is a reading of configuration, not a penetration test.',
      ]]],
    ],
  },
  {
    id: 'ratemyazuresql', name: ['RateMy', 'Azure|SQL'], icon: 'database', port: 5221, dir: 'RateMyAzureSql',
    repo: 'https://github.com/gsuttie/ratemyAzureSQLSetup',
    tag: 'Find every Azure SQL database in a tenant and grade each one A to F on security and backups, with ready-to-review scripts for the backup changes.',
    rates: ['SQL Databases and their logical servers', 'SQL Managed Instances', 'Backup plans, with the script to reach them'],
    sample: { rows: [['a', 'sqldb-orders-prod', 94], ['b', 'sqldb-crm-prod', 79], ['c', 'sqlmi-finance/ledger', 66], ['e', 'sqldb-reporting-dev', 38]], win: ['Add long-term retention to sqldb-crm-prod', 'B becomes A'] },
    intro: [
      'RateMyAzureSQL is a read-only Blazor Server app. It finds the Azure SQL databases in the subscriptions you choose and grades each one from A to F: half the score is security, half is backups.',
      'Its third step is a backup planner. You pick the plan you want, it shows what would change on each database, and it writes the PowerShell or Azure CLI script that gets you there.',
    ],
    flowsTitle: 'What it rates',
    flows: [
      ['SQL Databases', 'Logical servers and the databases on them, elastic pools included. Server settings such as public access, firewall rules, TLS, Microsoft Entra admin, Defender for SQL, auditing and the encryption key count for every database on the server.'],
      ['Managed Instances', 'SQL Managed Instances and their databases: public data endpoint, TLS, Entra admin, Defender, instance-level backup storage redundancy, zone redundancy and instance failover groups.'],
    ],
    steps: [
      ['Scope', 'Pick the tenant and subscriptions. Only subscriptions that contain that product are highlighted.'],
      ['Grades', 'A to F per database, findings with fixes, the server inventory and Word reports.'],
      ['Backups', 'Pick a target backup plan, see the changes per database, generate the script, and list the long-term backups that actually exist.'],
    ],
    scoring: [
      ['Security: network exposure', 15, 'Public access disabled 15. A public endpoint with narrow firewall rules 8. A rule covering the whole internet 0.'],
      ['Security: identity and access', 10, 'Microsoft Entra admin 5, Entra-only authentication 5.'],
      ['Security: threat protection and auditing', 15, 'Defender for SQL 6, vulnerability assessment 3, auditing 6.'],
      ['Security: encryption', 10, 'Transparent data encryption 7, minimum TLS 1.2 3.'],
      ['Backups: point-in-time restore', 15, '35 days 15, 28 days 13, 14 days 11, 7 days 8, less pro-rated.'],
      ['Backups: long-term retention', 15, 'Weekly 5, monthly 5, yearly 5.'],
      ['Backups: storage redundancy', 10, 'Geo or geo-zone 10, zone 5, local 0.'],
      ['Backups: geo and zone resilience', 10, 'Failover group 6 (geo-replica without a group 4), zone redundant 4.'],
    ],
    caps: [['d', 'Open to the whole internet through a 0.0.0.0 to 255.255.255.255 firewall rule.'], ['d', 'Transparent data encryption off.'], ['c', 'Locally redundant backup storage.'], ['b', 'No long-term retention, no Defender for SQL, or no Microsoft Entra admin.']],
    perms: ['Reader on the subscriptions. If a setting cannot be read, the scan says so and awards partial points for it rather than failing.'],
    reads: [
      'Logical servers and managed instances: public network access, private endpoints, minimum TLS version, firewall rules, Entra admin, Defender for SQL, vulnerability assessment, auditing, encryption protector and failover groups.',
      'Databases: tier and SKU, elastic pool, zone redundancy, backup storage redundancy, point-in-time retention, long-term retention policy, transparent data encryption and geo-replication links.',
      'On demand in the Backups step, the long-term retention backups that exist for a database.',
    ],
    readsVia: 'Everything is read through Azure Resource Graph and ARM GET calls.',
    fixNote: 'The scripts it generates are PowerShell or Azure CLI that you review and run yourself.',
    extras: [
      ['The Backups step', [
        'The third step answers one question: what should my backups look like, and what do I run to get there?',
        ['Three presets, Baseline, Recommended and Compliance, or set every value yourself.',
          'Every rated database shows its current restore window, long-term retention, storage redundancy and backup score, plus the exact changes the plan would make.',
          'Generate a PowerShell (Az.Sql) or Azure CLI script per server, with each option toggleable. Copy or download it, review it, run it yourself.',
          '"List the backups that exist" reads the long-term backups Azure actually holds, so a policy configured yesterday is not mistaken for years of restore points.',
          'Cost notes explain what each choice does to the bill.'],
      ]],
    ],
  },
  {
    id: 'ratemyazurebackups', name: ['RateMy', 'Azure|Backups'], icon: 'backup', port: 5220, dir: 'RateMyAzureBackups',
    repo: 'https://github.com/gsuttie/ratemyAzureBackups',
    tag: 'Find every backup vault in an Azure tenant, grade each one A to F, and see exactly which change lifts the grade.',
    rates: ['Recovery Services vaults and what they protect', 'Backup vaults for blobs, disks, databases and AKS', 'Backup jobs, and every VM that no vault protects'],
    sample: { rows: [['a', 'rsv-prod-uksouth', 97], ['b', 'bv-data-prod', 82], ['d', 'rsv-shared-services', 51], ['f', 'rsv-old-migration', 0]], win: ['Resume protection on 2 stopped items in rsv-shared-services', 'D becomes B'] },
    intro: [
      'RateMyAzureBackups is a read-only Blazor Server app. It finds the backup vaults in the subscriptions you choose, checks that every protected item is healthy and has a recent recovery point, and grades each vault from A to F.',
      'It also lists every virtual machine in scope that no vault protects, and it is careful to say what it could not assess rather than claim complete coverage.',
    ],
    flowsTitle: 'What it rates',
    flows: [
      ['Recovery Services vaults', 'Azure VMs, SQL Server and SAP HANA in Azure VMs, Azure Files and MARS protected items. Every item is checked for a healthy protection state and a recent successful recovery point.'],
      ['Backup vaults', 'Data Protection vaults with blob storage, managed disk, PostgreSQL, MySQL and AKS backup instances. The last backup of each instance is derived from its recent jobs.'],
    ],
    steps: [
      ['Scope', 'Pick the tenant and subscriptions. Only subscriptions that contain that vault product are highlighted.'],
      ['Grades', 'A to F per vault, findings with fixes, the policy inventory and reports.'],
      ['Jobs', 'Backup job analysis that separates persistent failures from transient ones, shows changes against the previous period and offers fix scripts.'],
    ],
    scoring: [
      ['Protection health', 30, 'Every protected item actively protected, none with protection stopped or in error (pro-rated).'],
      ['Backup freshness', 20, 'A successful recovery point within the expected window for every active item: 36 hours for daily and hourly policies, 8 days for weekly.'],
      ['Redundancy and restore', 20, 'Geo-redundant storage 12 (zone-redundant 8, locally redundant 0), Cross Region Restore 8.'],
      ['Vault security', 15, 'Soft delete 5, immutable vault locked 5 (unlocked 3), multi-user authorization 3, public network access disabled 2.'],
      ['Policy hygiene', 10, 'Daily or more frequent schedule 4, at least 30 days retention 3, weekly, monthly or yearly retention 3.'],
      ['Monitoring and alerts', 5, 'Built-in Azure Monitor alerts for all job failures 3, diagnostics to Log Analytics 2.'],
    ],
    caps: [['f', 'Nothing protected.'], ['d', 'Any item with protection stopped or in error.'], ['c', 'Any last backup failed.'], ['c', 'Soft delete disabled.'], ['b', 'Locally redundant storage.']],
    perms: ['Reader on the subscriptions. Backup Reader is not required.', 'Access to billing data, for example Cost Management Reader, for the cost figures. If the cost query fails, the rest of the assessment still works and says so.'],
    reads: [
      'Recovery Services vaults and Backup vaults: storage redundancy, Cross Region Restore, soft delete, immutability, multi-user authorization, public network access and job-failure alerts.',
      'Protected items and backup instances: protection state, last backup status and time, source resource and policy.',
      'Backup policies: schedule frequency, retention, instant restore snapshots and SQL log backup cadence.',
      'Backup jobs from roughly the last month.',
      'Diagnostic settings on every vault.',
      'Every virtual machine in the scanned subscriptions, to list the ones no Recovery Services vault protects.',
      'Actual Backup-category charges for the last 30 complete days, from Cost Management.',
    ],
    readsVia: 'Everything is read through Azure Resource Graph, ARM GET calls and the Cost Management query operation, which does not modify resources.',
    fixNote: 'The fix scripts it generates are PowerShell (Az.RecoveryServices and Az.DataProtection) that you review and run yourself.',
    extras: [
      ['What the assessment covers', [
        ['A resource inventory that separates missing vault protection from resources it could not assess.',
          'Backup locations and storage: region, redundancy and Cross Region Restore.',
          'Schedules and retention per workload policy.',
          'Current costs, grouped by billed resource, with currencies never mixed.',
          'Recommended policies for Development, Test, Production and Critical environments. The environment comes from tags or a manual override, never guessed from names.',
          'Recovery requirements per resource: owner, RPO and RTO, required retention and restore-test evidence.'],
        'Reports come as Word, Markdown or an HTML preview. The Markdown pastes straight into a GitHub issue.',
      ]],
      ['Know the limits', ['Missing vault evidence is not proof that native, cross-scope or third-party backups are absent, and the app reports unknown coverage rather than claiming complete tenant protection. Achieved RPO, RTO and restore success still need recovery testing.']],
    ],
  },
  {
    id: 'ratemyazuredr', name: ['RateMy', 'Azure|DR'], icon: 'globe', port: 5230, dir: 'RateMyAzureDR', unit: 'subscription',
    repo: 'https://github.com/gsuttie/ratemyAzureDR',
    tag: 'Read the disaster recovery setup of your Azure subscriptions, grade each one A to F, and see exactly which change lifts the grade.',
    rates: ['Site Recovery replication, its health and the last failover drill', 'Geo-replicated databases and storage, and availability zones', 'Cross-region backup restore, failover routing and Service Health alerts'],
    sample: { rows: [['a', 'Contoso Production', 100], ['b', 'Contoso Customer Portal', 78], ['d', 'Contoso Data Platform', 55], ['f', 'Contoso Legacy Apps', 0]], win: ['Give the 5 single-region data services in Contoso Data Platform a second region', 'D becomes B'] },
    intro: [
      'RateMyAzureDR is a read-only Blazor Server app. It reads how the Azure subscriptions you choose would cope with losing a region, scores each one out of 100, and turns the score into a grade from A to F.',
      'The categories are weighted by what hurts most in a regional outage: whether the compute and the data can come up somewhere else, whether one zone failure takes the workload down, whether backups can be restored elsewhere, and whether failover has ever been rehearsed.',
    ],
    flowsTitle: null,
    flows: [],
    steps: [
      ['Scope', 'Pick the tenant and subscriptions. Subscriptions with workloads to assess are listed first, with counts.'],
      ['Grades', 'A to F per subscription, score breakdown, findings with fixes, the workload inventory, a fix script per subscription and Word or Markdown reports.'],
    ],
    scoring: [
      ['VM replication', 25, 'Virtual machines replicated to another region with Azure Site Recovery (pro-rated).'],
      ['Data geo-replication', 25, 'Databases and storage accounts with a copy in a second region (pro-rated).'],
      ['Zone resilience', 15, 'Compute and data that survive the loss of one availability zone (pro-rated).'],
      ['Backup recoverability', 15, 'Geo-redundant vault storage 9, Cross Region Restore 6.'],
      ['DR drills and plans', 10, 'A test failover within the last 180 days 6, a recovery plan 4.'],
      ['Failover routing and alerts', 10, 'Front Door or Traffic Manager 5, a Service Health alert 3, healthy replication 2.'],
    ],
    caps: [['d', 'Nothing in the subscription can fail over to another region.'], ['c', 'Any replication in critical health.'], ['b', 'Replication that has never completed a test failover.'], ['b', 'Every Recovery Services vault is locally redundant.']],
    capsNote: 'The weakest subscription sets the overall grade.',
    perms: ['Reader on the subscriptions.'],
    reads: [
      'Virtual machines, scale sets, App Service plans and AKS clusters: availability zones and zone redundancy.',
      'Azure SQL databases and managed instances, Cosmos DB, PostgreSQL and MySQL flexible servers: failover groups, geo-replicas, regions, geo-redundant backup and zone redundancy.',
      'Storage accounts: LRS, ZRS, GRS or GZRS redundancy.',
      'Recovery Services vaults: storage redundancy, Cross Region Restore, Site Recovery replicated items with their health and last test failover, and recovery plans.',
      'Azure Front Door and Traffic Manager profiles.',
      'Activity log alerts on Service Health events.',
    ],
    readsVia: 'Everything is read through one Azure Resource Graph query and two ARM GET calls per Recovery Services vault.',
    fixNote: 'The fix scripts it generates are Azure CLI that you review, complete and run yourself.',
    extras: [
      ['How empty and unknown settings are scored', ['A category with nothing to assess, such as VM replication in a subscription with no virtual machines, scores full marks. A setting the scan cannot read earns half its points and never triggers a cap. A subscription with no workloads and no vaults is listed as not graded.']],
      ['Know the limits', [[
        'Replication and redundancy show that a second copy exists, not that your recovery time and recovery point objectives are met. Only a failover drill proves that.',
        'Virtual machine replication is read from Azure Site Recovery. Machines protected by another product, or rebuilt from code, show as not replicated.',
        'Multi-region deployments of scale sets, App Service and AKS cannot be recognised from resource properties, so they are assessed for zone resilience only.',
        'A replica or vault in a subscription outside the selection is not seen. Site Recovery vaults often live in another subscription, so include it in the scan.',
        'The tool does not know which subscriptions are production. A dev or test subscription with no disaster recovery grades low; leave it out of the selection if that is intended.',
      ]]],
    ],
  },
  {
    id: 'ratemykeyvault', name: ['RateMy', 'Key|Vault'], icon: 'key', port: 5220, dir: 'RateMyKeyVault',
    repo: 'https://github.com/gsuttie/ratemyKeyVault',
    tag: 'Find the Azure Key Vaults in your subscriptions, pick the ones to assess, and grade each one A to F. It never reads a secret value.',
    rates: ['Access control, network exposure and data protection', 'Secrets, keys and certificates that are expired or have no expiry', 'Audit logging, with a fix script per vault'],
    sample: { rows: [['a', 'kv-contoso-prod', 100], ['b', 'kv-contoso-app', 77], ['c', 'kv-contoso-data', 62], ['f', 'kv-contoso-dev', 4]], win: ['Turn on purge protection for kv-contoso-app', 'B becomes A'] },
    intro: [
      'RateMyKeyVault is a read-only Blazor Server app. It finds the Key Vaults in the subscriptions you choose, lets you tick the ones to assess, and grades each from A to F.',
      'It reads item metadata only: names, enabled state and expiry dates. It cannot read a secret value or key material, and it never asks for one.',
    ],
    flowsTitle: null,
    flows: [],
    steps: [
      ['Scope', 'Pick the tenant and subscriptions. Only subscriptions that contain key vaults are highlighted.'],
      ['Vaults', 'See the key vaults it found and tick the ones to rate.'],
      ['Grades', 'A to F per vault, score breakdown, improvements, findings with fixes, a PowerShell fix script per vault and Word reports.'],
    ],
    scoring: [
      ['Access control', 25, 'Azure RBAC permission model 15, least-privilege access policies 10. Deductions for policies granting purge or all, and for more than five policies.'],
      ['Network exposure', 20, 'Firewall default action Deny 12 (plus 3 when public network access is disabled entirely), private endpoint 5.'],
      ['Data protection', 20, 'Soft delete 8, purge protection 12.'],
      ['Logging and monitoring', 15, 'AuditEvent diagnostic log enabled 10, flowing to Log Analytics 5.'],
      ['Secret and certificate hygiene', 15, 'Every enabled secret, key and certificate has an expiry date 8 (pro-rated), nothing expired 5, nothing expiring within 30 days 2.'],
      ['Hardening extras', 5, 'VM, template and disk-encryption access flags off 2, 90-day soft-delete retention 2, Premium SKU 1.'],
    ],
    caps: [['c', 'Open to all networks.'], ['c', 'Soft delete off.'], ['b', 'Purge protection off.'], ['b', 'Audit logging off.'], ['b', 'Expired items still enabled.']],
    perms: ['Reader on the subscriptions, for discovery, vault properties and diagnostic settings.', 'Key Vault Reader on the vaults (or list on secrets, keys and certificates in access-policy vaults), for the hygiene check. This reads metadata only.'],
    reads: [
      'Azure Resource Graph: key vaults with SKU, permission model, access policies, soft delete, purge protection, retention, public network access, firewall rules and private endpoint connections.',
      'ARM GET: diagnostic settings, to see whether the AuditEvent log is enabled and where it goes.',
      'Key Vault data plane GET: item metadata, used to find items without expiry dates, expired items and items expiring soon.',
    ],
    readsVia: 'Everything is read-only.',
    fixNote: 'The fix scripts it generates are PowerShell (Az.KeyVault and Az.Monitor) that you review and run yourself.',
    extras: [
      ['When a vault cannot be listed', ['A vault whose contents cannot be listed, because of a firewall, a missing permission, private-endpoint-only DNS or the wrong tenant, is still graded on its configuration and gets partial credit for hygiene. The Grades page names the vault and the error, says what it means and tells you how to fix it.']],
    ],
  },
  {
    id: 'ratemyazuresubscriptions', name: ['RateMy', 'Azure|Subscriptions'], icon: 'layers', port: 5220, dir: 'RateMyAzureSubscriptions',
    repo: 'https://github.com/gsuttie/ratemyAzureSubscriptions',
    tag: 'Audit an Azure environment against Microsoft’s best practices, grade six areas A to F, and turn every finding into a prioritised improvement plan.',
    rates: ['Compute, networking, security and storage', 'Microsoft Entra ID and Azure role assignments', 'A P1, P2, P3 improvement plan with effort'],
    sample: { rows: [['b', 'Compute', 83], ['c', 'Networking', 68], ['a', 'Storage', 91], ['d', 'Microsoft Entra ID', 52]], win: ['Block legacy authentication in Entra ID', 'D becomes C'] },
    intro: [
      'RateMyAzureSubscriptions is a read-only Blazor Server app. It reviews the subscriptions you choose for security, governance, performance, reliability and cost, and grades six areas from A to F.',
      'Every finding goes into a prioritised improvement plan, with recommendations based on operational impact and Microsoft guidance, that you can download as a Word document.',
    ],
    flowsTitle: 'The six areas it reviews',
    flows: [
      ['Compute', 'Virtual machines, App Services and plans: sizing, configuration, availability, backup, performance and cost.'],
      ['Networking', 'Virtual networks, subnets, NSGs, public IPs, private endpoints, DDoS, Bastion, Network Watcher and flow logs.'],
      ['Security', 'Microsoft Defender for Cloud plans, secure score and recommendations, Azure Policy, Key Vault and SQL hardening, Activity Log export.'],
      ['Storage', 'Storage accounts: access controls, network restrictions, redundancy, soft delete and versioning, lifecycle management and encryption.'],
      ['Microsoft Entra ID', 'Conditional Access and MFA, legacy authentication, privileged roles, guest settings, user permissions and authentication methods.'],
      ['Identity and Access Management', 'Azure RBAC assignments, Owners and privileged roles, groups versus users, custom roles, service principals, managed identities, orphaned and guest assignments.'],
    ],
    steps: [
      ['Scope', 'Pick the tenant, the subscriptions and which areas to audit.'],
      ['Grades', 'A to F per area with score breakdown, improvements, findings with fixes and scripts, the inventory and Word reports.'],
      ['Improvement plan', 'Every finding grouped P1, P2 or P3 with effort, filterable by area and downloadable as a Word document.'],
    ],
    scoringCols: ['Area', 'Categories and points', 'Caps'],
    scoring: [
      ['Compute', 'Availability 25, Backup 20, Configuration and security 25, Performance and sizing 15, Cost 15', 'Unmanaged disks: B at most. No VM backed up: C at most.'],
      ['Networking', 'Segmentation 25, Internet exposure 25, Threat protection 15, Monitoring 15, Hygiene and cost 20', 'Management port open to the internet: D at most. Subnet without an NSG: B at most.'],
      ['Security', 'Defender for Cloud 30, Posture 20, Policy and governance 15, Encryption and secrets 20, Logging 15', 'No Defender plans: C at most. Activity Log not exported: B at most.'],
      ['Storage', 'Access control 30, Network security 20, Data protection 25, Lifecycle and cost 15, Encryption and configuration 10', 'Anonymous blob access: C at most. HTTP or TLS below 1.2: C at most.'],
      ['Microsoft Entra ID', 'Conditional Access and MFA 35, Privileged access 20, External collaboration 15, User settings 15, Auth methods and risk 15', 'No MFA enforcement: D at most. Legacy auth not blocked: C at most.'],
      ['IAM', 'Least privilege 30, Group-based access 15, Workload identities 25, Hygiene 15, Scope discipline 15', 'More than 5 subscription Owners: C at most. Wildcard custom role: B at most.'],
    ],
    scoringNote: 'Every area is scored on its own 100-point scale. The overall grade is the letter for the average of the assessed areas, and is never more than one band above the weakest area. Areas with nothing to assess are marked "not assessed" and left out.',
    caps: null,
    perms: ['Reader on the subscriptions.', 'For the Microsoft Entra ID area, Microsoft Graph read access. A signed-in user who holds Global Reader (or Security Reader plus Directory Readers) is enough.', 'Anything the credential cannot read is reported as a warning and rated as unknown for half points, rather than failing the scan.'],
    reads: [
      'VMs, disks, App Services and plans, and Azure Backup protected items.',
      'Virtual networks and subnets, NSGs and rules, public IPs, private endpoints, Network Watchers, flow logs, Bastion and Azure Firewall.',
      'Storage accounts, with blob service properties and lifecycle policies.',
      'Key Vaults, SQL servers and Log Analytics workspaces.',
      'Defender for Cloud pricing, secure score and assessments, Azure Policy assignments and subscription diagnostic settings.',
      'Role assignments and definitions, user-assigned identities and app registration credentials.',
      'Entra: security defaults, Conditional Access policies, privileged directory role members, user and guest counts, and the authentication methods policy.',
    ],
    readsVia: 'Everything is read through Azure Resource Graph, ARM GET calls and Microsoft Graph read calls.',
    fixNote: 'The fix scripts it generates are Azure CLI that you review and run yourself.',
    extras: [
      ['Audit one area at a time', ['Untick areas on the Scope step and audit the rest later from the Grades step. Each area’s data is merged into the same result, and the reports and improvement plan cover whatever has been audited so far.']],
      ['What is left out', ['Restore tests are never reviewed. Any resource, subnet or resource group whose name contains "restore" is filtered out, and the Grades step shows the rule and how many resources it skipped. Change the words with Audit:ExcludePatterns in appsettings.json.']],
    ],
  },
  {
    id: 'ratemygithubenterprise', name: ['RateMy', 'GitHub|Enterprise'], icon: 'branch', port: 5220, dir: 'RateMyGitHubEnterprise',
    repo: 'https://github.com/gsuttie/ratemyGitHubEnterprise', github: true,
    tag: 'Read the organizations in a GitHub Enterprise, grade each one A to F, and see exactly which change lifts the grade.',
    rates: ['Single sign-on, two-factor and owner counts', 'Branch protection, secret scanning and Dependabot', 'Which repository is missing which control'],
    sample: { rows: [['a', 'contoso-platform', 92], ['b', 'contoso-apps', 80], ['c', 'contoso-data', 63], ['d', 'contoso-labs', 49]], win: ['Require approving reviews across contoso-apps', 'B becomes A'] },
    intro: [
      'RateMyGitHubEnterprise is a read-only Blazor Server app. It reads the organizations in a GitHub Enterprise and grades each one from A to F.',
      'The categories are weighted in the order an attacker meets them: getting an account, getting code onto the default branch, finding a leaked secret, exploiting a dependency, abusing the pipeline, and using privileges members were never meant to have.',
    ],
    flowsTitle: null,
    flows: [],
    steps: [
      ['Scope', 'Pick the enterprise and the organizations to rate.'],
      ['Grades', 'A to F per organization, findings with fixes, enterprise policies and Word reports.'],
      ['Repositories', 'See which repository is missing which control.'],
    ],
    scoring: [
      ['Identity and access', 25, 'Single sign-on 10, two-factor required 9, 2 to 5 owners 6.'],
      ['Branch protection and review', 20, 'Default branch protected 8, approving review required 8, status checks required 4. Each is pro-rated over active repositories.'],
      ['Secret protection', 15, 'Secret scanning 7, push protection 5, both on for new repositories 3.'],
      ['Dependencies and code scanning', 15, 'Dependabot alerts 5, security updates 3, code scanning 5, dependency graph and alerts on for new repositories 2.'],
      ['GitHub Actions hardening', 10, 'Allowed actions restricted 4, read-only GITHUB_TOKEN 4, workflows cannot approve pull requests 2.'],
      ['Member privileges', 10, 'Base permission none or read 3, no public repository creation 2, no private forking 2, visibility 1, deletion 1, outside collaborators 1.'],
      ['Alert backlog', 5, 'No open secret alerts 2, no critical Dependabot alerts 2, no critical code scanning alerts 1.'],
    ],
    caps: [['d', 'Neither single sign-on nor two-factor is required.'], ['b', 'Single sign-on is not configured.'], ['d', 'No default branch is protected.'], ['c', 'Fewer than half of the default branches are protected.'], ['c', 'Secret scanning is on for no repository.'], ['d', 'Base permission is admin.'], ['b', 'Base permission is write.'], ['b', 'Any action is allowed and the workflow token is read-write.']],
    capsNote: 'The enterprise takes the grade of its weakest organization.',
    prereq: '.NET 10 SDK and the GitHub CLI, signed in to an account that is an owner of the organizations you want to rate.',
    run: 'gh auth login\ngh auth refresh -s admin:org,read:enterprise,security_events\ncd src/RateMyGitHubEnterprise\ndotnet run',
    perms: ['read:org, to list your organizations and their members.', 'repo, to list private repositories, their branch rules and security settings.', 'admin:org, because GitHub only returns the full organization settings to an owner token with this scope.', 'security_events, for code scanning results and open alert counts.', 'read:enterprise, for enterprise policies. This one is optional and needs an enterprise owner.'],
    permsIntro: 'The token needs these scopes. The app only ever reads.',
    reads: [
      'Your organizations, your role in each, and the enterprise that owns them.',
      'Organization settings: two-factor requirement, base permission, member privileges and defaults for new repositories.',
      'Owners, member and outside collaborator counts, and whether a SAML identity provider is configured.',
      'The Actions policy: allowed actions, default GITHUB_TOKEN permission and whether workflows can approve pull requests.',
      'Repositories: visibility, archived state, secret scanning, push protection, Dependabot alerts and security updates.',
      'For each active repository, the rules that apply to the default branch and whether a code scanning analysis exists.',
      'Counts of open secret scanning alerts and critical Dependabot and code scanning alerts.',
    ],
    readsVia: 'Everything is a GET request or a GraphQL query.',
    fixNote: 'The fixes it suggests are steps you carry out yourself.',
    extras: [
      ['Details that matter', [[
        'Unknown is not off. A setting the token cannot read earns half its points, never triggers a cap, and the scan says what it could not read.',
        'Archived repositories are ignored in the score but still listed.',
        'Organization and enterprise rulesets count towards a protected default branch.',
        'Enterprise Managed Users get the two-factor points automatically, because sign-in is enforced by the identity provider.',
      ]]],
      ['GitHub Enterprise Server and data residency', ['Set GitHub:ApiUrl in appsettings.json to point at Enterprise Cloud with data residency (https://api.SUBDOMAIN.ghe.com) or GitHub Enterprise Server (https://HOSTNAME/api/v3). Server versions that lack rulesets or organization-level alert lists report those checks as unknown.']],
    ],
  },
];

const fullName = (p) => p.name.join('').replaceAll('|', '');
// "|" marks where a long product name may wrap.
const nameHtml = (p) => `Rate<span>My</span><wbr>${p.name[1].replaceAll('|', '<wbr>')}`;
const repoLabel = (p) => (p.repo ? 'Get it on GitHub' : 'Not on GitHub yet');

/* ── Top ten ──────────────────────────────────────────────────────────── */
const topTen = [
  ['Grade every resource from A to F', 'Each tool scans the tenant and subscriptions you pick, scores every resource out of 100 and gives it a letter you can explain in one breath.', 'All nine tools'],
  ['Show the exact change that lifts the grade', 'Every improvement is listed with the points it gains and the grade it would produce, so the biggest win is always visible.', 'All nine tools'],
  ['Stop a good score hiding a serious gap', 'Hard caps hold the grade down while something critical is wrong. A WAF in detection-only mode cannot score above a C, whatever else is right.', 'All nine tools'],
  ['Write the fix script for you', 'PowerShell or Azure CLI, generated for the resource in front of you. You review it and you run it. The tools never run it for you.', 'The seven Azure tools'],
  ['Produce reports you can hand over', 'Summary and detailed-findings reports download as Word documents. Several tools also export Markdown that pastes straight into a GitHub issue.', 'All nine tools'],
  ['Tell real attacks from false positives', 'The log step reads your firewall logs from Log Analytics and separates noise from genuine attacks, so you tune the right rules.', 'RateMyWAF and RateMyAzureFirewall'],
  ['Build a prioritised improvement plan', 'Every finding is grouped as P1, P2 or P3 with an effort estimate, filterable by area and downloadable as a Word document.', 'RateMyAzureSubscriptions'],
  ['Plan your backups and find what is unprotected', 'Pick a target backup plan and see the changes per database, or list every virtual machine that no vault protects.', 'RateMyAzureSQL and RateMyAzureBackups'],
  ['Run on sample data with no cloud access', 'Click "Try with sample data" and the whole flow runs on a realistic built-in estate that covers every grade band.', 'All nine tools'],
  ['Stay read-only from start to finish', 'Reader access is enough to scan. Nothing in your environment is ever modified, and RateMyKeyVault never reads a secret value.', 'All nine tools'],
];

/* ── Shared page chrome ───────────────────────────────────────────────── */
const head = (title, desc, root) => `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,100..900&display=swap" rel="stylesheet">
<link rel="stylesheet" href="${root}assets/site.css?v=${VER}">
<link rel="icon" href="${root}assets/favicon.svg" type="image/svg+xml">
</head>
<body>
<a class="skip" href="#main">Skip to content</a>`;

const header = (root, current) => `
<header class="site-head">
  <div class="wrap site-head__in">
    <a class="brand" href="${root}index.html" aria-label="RateMy home">
      <span class="brand__mark" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></span>RateMy
    </a>
    <nav class="site-nav" aria-label="Main">
      <a href="${root}index.html#tools">Tools</a>
      <a href="${root}index.html#top-ten">Top ten</a>
      <a href="${root}index.html#free">Free to use</a>
      <a href="${root}docs/index.html"${current === 'docs' ? ' aria-current="page"' : ''}>Docs</a>
      <a class="btn" href="${PROFILE}">${icons.github}GitHub</a>
      <a class="site-logo" href="https://gregorsuttie.github.io/" aria-label="Azure Greg, Gregor Suttie's site"><img src="${root}assets/azuregreg.png" alt="Azure Greg" width="217" height="224"></a>
    </nav>
  </div>
</header>`;

const footer = (root) => `
<footer class="site-foot">
  <div class="wrap site-foot__in">
    <p>RateMy tools are free and open source under the MIT licence. Built by Gregor Suttie.</p>
    <nav aria-label="Footer">
      <a href="${root}docs/index.html">Docs</a>
      <a href="${root}index.html#free">Licence</a>
      <a href="${PROFILE}">GitHub</a>
    </nav>
  </div>
</footer>
<script src="${root}assets/site.js?v=${VER}"></script>
</body>
</html>
`;

const codeBlock = (text) => `<div class="code"><button class="code__copy" type="button">Copy</button><pre>${esc(text)}</pre></div>`;

/* ── Home ─────────────────────────────────────────────────────────────── */
const bandRows = [['a', '90 to 100'], ['b', '75 to 89'], ['c', '60 to 74'], ['d', '45 to 59'], ['e', '30 to 44'], ['f', '0 to 29']];

const slide = (p, i) => `
      <article class="slide" id="slide-${p.id}" role="tabpanel" aria-labelledby="tab-${p.id}">
        <div class="slide__copy">
          <div class="slide__icon">${icons[p.icon]}</div>
          <h3 class="slide__name">${nameHtml(p)}</h3>
          <p class="slide__tag">${esc(p.tag)}</p>
          <ul class="slide__rates">${p.rates.map((r) => `<li>${esc(r)}</li>`).join('')}</ul>
          <div class="btn-row">
            <a class="btn btn--light" href="docs/${p.id}.html">${icons.book}Read the docs</a>
            ${p.repo
    ? `<a class="btn btn--outline-light" href="${p.repo}">${icons.github}Get it on GitHub</a>`
    : `<span class="btn btn--muted">${icons.github}Not on GitHub yet</span>`}
          </div>
        </div>
        <div class="result" aria-label="Example result">
          <p class="result__title">Example result from the built-in sample data</p>
          <ul class="result__rows">
            ${p.sample.rows.map(([g, n, s]) => `<li class="result__row"><span class="grade grade--${g}" aria-label="Grade ${g.toUpperCase()}">${g.toUpperCase()}</span><span class="result__name">${esc(n)}</span><span class="result__score">${s}</span></li>`).join('\n            ')}
          </ul>
          <p class="result__win"><strong>Biggest win:</strong> ${esc(p.sample.win[0])}. ${esc(p.sample.win[1])}.</p>
        </div>
      </article>`;

const home = () => `${head('RateMy: free tools that grade your Azure and GitHub setup A to F', 'Nine free, open-source tools that scan your Azure and GitHub setup, grade every resource A to F and show the exact change that lifts each grade.', '')}
${header('', 'home')}
<main id="main">

<section class="hero">
  <div class="wrap hero__in">
    <div class="hero__copy">
      <h1 class="display">What grade would your Azure get?</h1>
      <p class="lede">Nine free, open-source tools that scan your Azure and GitHub setup, grade every resource from A to F, and show the exact change that lifts each grade.</p>
      <div class="btn-row">
        <a class="btn" href="#tools">See the nine tools</a>
        <a class="btn btn--ghost" href="#free">Get them free on GitHub</a>
      </div>
      <ul class="hero__facts">
        <li>Free under the MIT licence</li>
        <li>Read-only scans</li>
        <li>Runs on your own machine</li>
      </ul>
    </div>

    <figure class="bands" data-bands>
      <div class="bands__chart">
        <ol class="bands__rows" aria-hidden="true">
          ${bandRows.map(([g, r]) => `<li class="band band--${g}"><span class="band__range">${r}</span><span class="band__letter">${g.toUpperCase()}</span></li>`).join('\n          ')}
        </ol>
        <div class="bands__marker" aria-hidden="true"><span data-score>52</span></div>
      </div>
      <ul class="fixes">
        <li class="fix"><span class="fix__box">${icons.check.replace('currentColor', '#fff').replace('stroke-width="2"', 'stroke-width="3.5"')}</span><span class="fix__pts">+12</span><span>Put a WAF policy on the uncovered endpoint</span></li>
        <li class="fix"><span class="fix__box">${icons.check.replace('currentColor', '#fff').replace('stroke-width="2"', 'stroke-width="3.5"')}</span><span class="fix__pts">+20</span><span>Switch the policy from Detection to Prevention</span></li>
        <li class="fix"><span class="fix__box">${icons.check.replace('currentColor', '#fff').replace('stroke-width="2"', 'stroke-width="3.5"')}</span><span class="fix__pts">+15</span><span>Send the WAF logs to Log Analytics</span></li>
      </ul>
      <figcaption class="bands__foot">
        <span>An illustration using RateMyWAF’s scoring model. <span data-status role="status">Score 52, grade D</span>.</span>
        <button class="bands__replay" type="button" data-replay>Replay</button>
      </figcaption>
    </figure>
  </div>
</section>

<section class="section showcase on-dark" id="tools" data-carousel aria-roledescription="carousel" aria-label="The nine RateMy tools">
  <div class="wrap">
    <div class="section__head">
      <div>
        <h2 class="display">Nine tools. All free.</h2>
        <p class="lede" style="margin-top:1rem">Each one is a small web app you run yourself. Point it at a tenant, read the grades, fix what matters.</p>
      </div>
    </div>
    <div class="car__tabs" role="tablist" aria-label="Choose a tool">
      ${products.map((p, i) => `<button class="car__tab" type="button" role="tab" id="tab-${p.id}" aria-controls="slide-${p.id}" aria-selected="${i === 0}">${esc(fullName(p))}</button>`).join('\n      ')}
    </div>
    <div class="car__track">${products.map(slide).join('')}
    </div>
    <div class="car__bar">
      <span class="car__count" data-count aria-live="polite">1 of ${products.length}</span>
      <div class="car__ctrls">
        <button class="car__btn" type="button" data-pause aria-label="Pause the carousel"><span class="i-pause">${icons.pause}</span><span class="i-play" hidden>${icons.play}</span></button>
        <button class="car__btn" type="button" data-prev aria-label="Previous tool">${icons.left}</button>
        <button class="car__btn" type="button" data-next aria-label="Next tool">${icons.right}</button>
      </div>
    </div>
  </div>
</section>

<section class="section" id="top-ten">
  <div class="wrap">
    <div class="section__head">
      <h2 class="display">Top ten things these tools can do</h2>
      <p class="lede">The short version of what you get when you run one.</p>
    </div>
    <ol class="ten">
      ${topTen.map(([t, d, w]) => `<li class="ten__item"><div><h3>${esc(t)}</h3><p>${esc(d)}</p><span class="ten__where">${esc(w)}</span></div></li>`).join('\n      ')}
    </ol>
  </div>
</section>

<section class="section free" id="free">
  <div class="wrap free__in">
    <div class="free__copy">
      <h2 class="display">Free for anyone to use</h2>
      <p>Every RateMy tool is released under the MIT licence. There is nothing to buy, no account to create and no trial that runs out.</p>
      <ul class="rights">
        <li>Use it at work, for clients or at home</li>
        <li>Copy it, change it and share your version</li>
        <li>Use it commercially at no charge</li>
        <li>Keep the copyright and licence notice with any copy</li>
      </ul>
      <p>The licence comes with no warranty. Review any script a tool generates before you run it.</p>
    </div>
    <div class="table-scroll">
      <table class="repos">
        <caption>Where to get each tool</caption>
        <thead><tr><th scope="col">Tool</th><th scope="col">Licence</th><th scope="col">Source</th></tr></thead>
        <tbody>
          ${products.map((p) => `<tr><th scope="row"><a href="docs/${p.id}.html">${esc(fullName(p))}</a></th><td><span class="pill pill--ok">MIT</span></td><td>${p.repo ? `<a href="${p.repo}">${esc(p.repo.replace('https://', ''))}</a>` : '<span class="pill pill--wait">Not on GitHub yet</span>'}</td></tr>`).join('\n          ')}
        </tbody>
      </table>
    </div>
  </div>
</section>

</main>
${footer('')}`;

/* ── Docs ─────────────────────────────────────────────────────────────── */
const para = (item) => (Array.isArray(item)
  ? `<ul class="bullets">${item.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`
  : `<p>${esc(item)}</p>`);

const docPage = (p, i) => {
  const name = fullName(p);
  const prev = products[i - 1];
  const next = products[i + 1];
  const cols = p.scoringCols || scoreCols;
  const numeric = !p.scoringCols;
  const sections = [
    ['what', 'What it does'],
    ['how', 'How it works'],
    ['scoring', 'Scoring model'],
    ['run', 'Run it'],
    ['access', 'Access it needs'],
    ['reads', 'What it reads'],
    ...p.extras.map(([t], n) => [`more-${n}`, t]),
    ['get', 'Get it'],
  ];
  const service = p.github ? 'GitHub' : 'Azure';
  const cred = p.github ? 'GitHub token' : 'Azure credential';

  return `${head(`${name} docs | RateMy`, p.tag, '../')}
${header('../', 'docs')}
<main id="main">
<div class="doc-hero on-dark">
  <div class="wrap doc-hero__in">
    <div class="doc-hero__copy">
      <p class="crumb"><a href="index.html">Docs</a> / ${esc(name)}</p>
      <h1 class="display">${nameHtml(p)}</h1>
      <p class="lede">${esc(p.tag)}</p>
      <div class="btn-row">
        ${p.repo
    ? `<a class="btn btn--light" href="${p.repo}">${icons.github}Get it on GitHub</a>`
    : `<span class="btn btn--muted">${icons.github}Not on GitHub yet</span>`}
        <a class="btn btn--outline-light" href="#run">Run it</a>
      </div>
    </div>
    <ol class="ladder" aria-hidden="true">
      ${bandRows.map(([g, r]) => `<li class="band--${g}"><span>${r}</span><b>${g.toUpperCase()}</b></li>`).join('')}
    </ol>
  </div>
</div>

<div class="wrap doc">
  <aside class="doc__side">
    <nav aria-label="On this page">
      <h2>On this page</h2>
      <ul>${sections.map(([id, t]) => `<li><a href="#${id}">${esc(t)}</a></li>`).join('')}</ul>
    </nav>
    <nav aria-label="All tools">
      <h2>All tools</h2>
      <ul>${products.map((q) => `<li><a href="${q.id}.html"${q.id === p.id ? ' aria-current="page"' : ''}>${esc(fullName(q))}</a></li>`).join('')}</ul>
    </nav>
  </aside>

  <article class="doc__body">
    <section>
      <h2 id="what">What it does</h2>
      ${p.intro.map((t) => `<p>${esc(t)}</p>`).join('\n      ')}
      ${p.flows.length ? `<h3>${esc(p.flowsTitle)}</h3>
      <div class="table-scroll"><table class="tbl"><thead><tr><th scope="col">${p.flowCols ? p.flowCols[0] : p.id === 'ratemyazuresubscriptions' ? 'Area' : 'Flow'}</th><th scope="col">${p.flowCols ? p.flowCols[1] : 'What it covers'}</th></tr></thead><tbody>
        ${p.flows.map(([a, b]) => `<tr><td>${esc(a)}</td><td>${esc(b)}</td></tr>`).join('\n        ')}
      </tbody></table></div>` : ''}
    </section>

    <section>
      <h2 id="how">How it works</h2>
      <p>${p.flows.length && !p.flowCols && p.id !== 'ratemyazuresubscriptions' ? 'Each flow is' : 'The flow is'} ${['no', 'one', 'two', 'three', 'four'][p.steps.length]} steps.</p>
      <ol class="steps">
        ${p.steps.map(([a, b]) => `<li><strong>${esc(a)}</strong>${esc(b)}</li>`).join('\n        ')}
      </ol>
    </section>

    <section>
      <h2 id="scoring">Scoring model</h2>
      <p>${numeric ? `Each ${p.unit ? p.unit : p.id === 'ratemyazuresql' ? 'database' : p.id === 'ratemygithubenterprise' ? 'organization' : 'resource'} earns up to 100 points${p.id === 'ratemyazuresql' ? ', 50 for security and 50 for backups' : ''}. ` : ''}${esc(p.scoringNote || '')} ${BANDS}</p>
      <div class="table-scroll"><table class="tbl"><thead><tr>${cols.map((c) => `<th scope="col">${c}</th>`).join('')}</tr></thead><tbody>
        ${p.scoring.map((r) => `<tr><td>${esc(r[0])}</td><td${numeric ? ' class="num"' : ''}>${esc(r[1])}</td><td>${esc(r[2])}</td></tr>`).join('\n        ')}
      </tbody></table></div>
      ${p.caps ? `<h3>Caps</h3>
      <p>Some gaps cannot be made up for elsewhere. When one of these is true, the grade cannot go above the letter shown.${p.capsNote ? ' ' + esc(p.capsNote) : ''}</p>
      <ul class="caps">
        ${p.caps.map(([g, t]) => `<li><span class="grade grade--sm grade--${g}" aria-label="At most ${g.toUpperCase()}">${g.toUpperCase()}</span><span>${esc(t)}</span></li>`).join('\n        ')}
      </ul>` : ''}
      <p>Every improvement is listed with the points it gains and the grade it would produce, so the biggest win is always visible.</p>
    </section>

    <section>
      <h2 id="run">Run it</h2>
      <p>You need: ${esc(p.prereq || AZ_PREREQ)}</p>
      ${codeBlock(p.run || azRun(p.dir))}
      <p>Open <code>http://localhost:${p.port}</code>, choose what to scan, and read the grades.</p>
      <p>No ${service} access? Click <strong>Try with sample data</strong> on the home page. ${p.sampleNote || 'The whole flow then runs on a realistic built-in estate that covers every grade band'}, without calling ${service}.</p>
      <div class="warn" style="margin-top:1.25rem">
        <strong>${esc(name)} has no login of its own.</strong>
        Every visitor to the app uses the same ${cred} it was started with. Run it on your own workstation, or put it behind authentication you control. If you host it with no sign-in in front, anyone who can reach the URL can read everything that ${p.github ? 'token' : 'identity'} can.
      </div>
    </section>

    <section>
      <h2 id="access">Access it needs</h2>
      <p>${esc(p.permsIntro || 'The credential the app runs with needs:')}</p>
      <ul class="bullets">${p.perms.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
      ${p.github ? '' : '<p>The app uses your Azure CLI sign-in by default. To run it somewhere without the Azure CLI, set <code>Azure:Credential</code> to <code>Default</code> in <code>appsettings.json</code>.</p>'}
    </section>

    <section>
      <h2 id="reads">What it reads</h2>
      <p>${esc(p.readsVia)}</p>
      <ul class="bullets">${p.reads.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
      <p>${esc(name)} never ${p.github ? 'changes a setting' : 'modifies a resource'}. ${esc(p.fixNote)}</p>
    </section>

    ${p.extras.map(([t, body], n) => `<section>
      <h2 id="more-${n}">${esc(t)}</h2>
      ${body.map(para).join('\n      ')}
    </section>`).join('\n\n    ')}

    <section class="getit on-dark">
      <h2 id="get">Get it</h2>
      ${p.repo
    ? `<p>${esc(name)} is free and open source under the MIT licence. Anyone can use it, copy it, change it and share it, including commercially.</p>
      ${codeBlock(`git clone ${p.repo}.git`)}
      <div class="btn-row"><a class="btn btn--light" href="${p.repo}">${icons.github}Open the repository</a><a class="btn btn--outline-light" href="${p.repo}/blob/main/LICENSE">Read the licence</a></div>`
    : `<p>${esc(name)} is free and open source under the MIT licence, the same as the other RateMy tools. Its repository is not on GitHub yet. Watch the profile below for when it lands.</p>
      <div class="btn-row"><a class="btn btn--light" href="${PROFILE}">${icons.github}See gsuttie on GitHub</a></div>`}
    </section>

    <nav class="pager" aria-label="More docs">
      ${prev ? `<a href="${prev.id}.html">Previous: ${esc(fullName(prev))}</a>` : '<a href="index.html">All docs</a>'}
      ${next ? `<a href="${next.id}.html">Next: ${esc(fullName(next))}</a>` : '<a href="index.html">All docs</a>'}
    </nav>
  </article>
</div>
</main>
${footer('../')}`;
};

const docsIndex = () => `${head('Docs | RateMy', 'What each RateMy tool does, how it scores, how to run it and where to get it.', '../')}
${header('../', 'docs')}
<main id="main">
<div class="doc-hero on-dark">
  <div class="wrap doc-hero__in">
    <div class="doc-hero__copy">
      <h1 class="display">Docs</h1>
      <p class="lede">What each tool does, how it scores, how to run it and where to get it. All nine work the same way: choose a scope, read the grades, act on the fixes.</p>
    </div>
    <ol class="ladder" aria-hidden="true">
      ${bandRows.map(([g, r]) => `<li class="band--${g}"><span>${r}</span><b>${g.toUpperCase()}</b></li>`).join('')}
    </ol>
  </div>
</div>
<div class="wrap section">
  <ul class="doclist">
    ${products.map((p) => `<li><a href="${p.id}.html"><span class="doclist__icon">${icons[p.icon]}</span><span class="doclist__name">${esc(fullName(p))}</span><p>${esc(p.tag)}</p></a></li>`).join('\n    ')}
  </ul>
</div>
</main>
${footer('../')}`;

/* ── Write ────────────────────────────────────────────────────────────── */
const favicon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="7" fill="#0B2472"/><rect x="5" y="6" width="10" height="4" rx="1" fill="#1E8E3E"/><rect x="5" y="11.300" width="13" height="4" rx="1" fill="#7CB342"/><rect x="5" y="16.600" width="16" height="4" rx="1" fill="#F4B400"/><rect x="5" y="21.900" width="22" height="4" rx="1" fill="#C5221F"/></svg>`;

mkdirSync(join(here, 'docs'), { recursive: true });
mkdirSync(join(here, 'assets'), { recursive: true });
writeFileSync(join(here, 'assets', 'favicon.svg'), favicon);
writeFileSync(join(here, 'index.html'), home());
writeFileSync(join(here, 'docs', 'index.html'), docsIndex());
products.forEach((p, i) => writeFileSync(join(here, 'docs', `${p.id}.html`), docPage(p, i)));
console.log(`Built index.html, docs/index.html and ${products.length} docs pages.`);
