import {
  Activity, Archive, Box, Boxes, CalendarClock, Cloud, Container, Database, FileStack, GitBranch,
  Globe, HardDrive, KeyRound, Layers, ListOrdered, LockKeyhole, Monitor, Network, ScanLine,
  Search, Server, Smartphone, SquareDashed, Timer, UserRound, Waypoints, Workflow, Zap,
} from 'lucide-static';
import {
  siApachecassandra, siApachekafka, siCloudflare, siDocker, siElasticsearch,
  siGithubactions, siGrafana, siKubernetes, siMongodb, siMysql, siNginx,
  siOpentelemetry, siPostgresql, siPrometheus, siRabbitmq, siRedis, siSqlite,
  siVault, type SimpleIcon,
} from 'simple-icons';

export const technologies = [
  [siPostgresql, 'Data & storage', 'PostgreSQL', 'Relational database · SQL', 'postgres rdbms'],
  [siMysql, 'Data & storage', 'MySQL', 'Relational database · SQL', 'mysql rdbms'],
  [siSqlite, 'Data & storage', 'SQLite', 'Embedded relational database', 'sqlite sql'],
  [siMongodb, 'Data & storage', 'MongoDB', 'Document database', 'mongo nosql'],
  [siApachecassandra, 'Data & storage', 'Apache Cassandra', 'Distributed wide-column database', 'cassandra nosql'],
  [siRedis, 'Data & storage', 'Redis', 'In-memory cache and data store', 'redis cache key-value'],
  [siElasticsearch, 'Data & storage', 'Elasticsearch', 'Search and analytics engine', 'elastic search index'],
  [siApachekafka, 'Messaging & data flow', 'Apache Kafka', 'Distributed event streaming', 'kafka queue event log'],
  [siRabbitmq, 'Messaging & data flow', 'RabbitMQ', 'Message broker and queues', 'rabbit mq broker'],
  [siNginx, 'Edge & networking', 'NGINX', 'Web server and reverse proxy', 'nginx load balancer'],
  [siCloudflare, 'Edge & networking', 'Cloudflare', 'CDN, DNS, and edge security', 'cloudflare cdn waf'],
  [siDocker, 'Compute & services', 'Docker', 'Application containers', 'docker container'],
  [siKubernetes, 'Compute & services', 'Kubernetes', 'Container orchestration', 'k8s cluster'],
  [siPrometheus, 'Security & operations', 'Prometheus', 'Metrics collection and monitoring', 'prometheus metrics'],
  [siGrafana, 'Security & operations', 'Grafana', 'Observability dashboards', 'grafana monitoring'],
  [siOpentelemetry, 'Security & operations', 'OpenTelemetry', 'Tracing, metrics, and logs', 'otel tracing'],
  [siVault, 'Security & operations', 'HashiCorp Vault', 'Secrets management', 'vault secrets'],
  [siGithubactions, 'Security & operations', 'GitHub Actions', 'CI/CD workflows', 'github actions pipeline deployment'],
] as const satisfies readonly (readonly [SimpleIcon, string, string, string, string])[];

const symbols: Record<string, string> = {
  User: UserRound, 'Web client': Monitor, 'Mobile client': Smartphone, 'Desktop client': Monitor,
  'IoT device': Box, 'Webhook consumer': Waypoints,
  DNS: Globe, CDN: Cloud, 'Load balancer': Network, 'API gateway': Waypoints, 'Reverse proxy': Waypoints,
  'Rate limiter': Timer, 'Firewall / WAF': LockKeyhole, 'Service mesh': Boxes,
  Worker: Workflow, Scheduler: CalendarClock, 'Serverless function': Zap, Container,
  'Container orchestrator': Boxes, 'Virtual machine': Monitor, 'Service registry': ListOrdered,
  'Relational database': Database, 'Document database': FileStack, 'Key-value store': KeyRound,
  'Object storage': Archive, 'File storage': HardDrive, Cache: Layers, 'Search index': Search,
  'Vector index': ScanLine, 'Database replica': Database, 'Backup storage': Archive,
  'Event stream': Activity, 'Message queue': ListOrdered, 'Dead-letter queue': ListOrdered,
  'Event bus': Waypoints, 'Pub/sub topic': Waypoints, 'Stream processor': Workflow, 'Change data capture': GitBranch,
  'Identity provider': UserRound, 'Authorization service': LockKeyhole, 'Secrets manager': KeyRound,
  'Key management': KeyRound, 'Metrics collector': Activity, 'Log collector': FileStack, 'Trace collector': GitBranch,
  'Deployment pipeline': Workflow,
};

const categorySymbols: Record<string, string> = {
  'Clients & external systems': Monitor, 'Edge & networking': Network, 'Compute & services': Server,
  'Data & storage': Database, 'Messaging & data flow': Workflow,
  'Security & operations': Activity, 'Boundaries & deployment': SquareDashed,
};

function svgUrl(svg: string) {
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}

export function symbolUrl(name: string, group: string, color: string, boundary: boolean) {
  const svg = boundary ? SquareDashed : symbols[name] ?? categorySymbols[group] ?? Box;
  return svgUrl(svg.replace('currentColor', color));
}

export function logoUrl(brand: SimpleIcon) {
  return svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#${brand.hex}" d="${brand.path}"/></svg>`);
}
