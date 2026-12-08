import { logoUrl, symbolUrl, technologies } from './component-icons';

const groups = [
  {
    name: 'Clients & external systems', color: '#244c83',
    items: [
      ['User', 'A person interacting with the system.', 'actor person'],
      ['Web client', 'A browser or single-page application.', 'browser frontend'],
      ['Mobile client', 'An iOS or Android application.', 'app phone frontend'],
      ['Desktop client', 'An installed desktop application.', 'app computer'],
      ['IoT device', 'A connected sensor or device.', 'hardware telemetry'],
      ['External system', 'A third-party system or integration.', 'third party provider'],
      ['Webhook consumer', 'An external endpoint receiving events.', 'callback integration'],
    ],
  },
  {
    name: 'Edge & networking', color: '#175966',
    items: [
      ['DNS', 'Resolves host names to network endpoints.', 'domain name resolution'],
      ['CDN', 'Serves cached content close to users.', 'content delivery network edge'],
      ['Load balancer', 'Distributes traffic across healthy targets.', 'lb traffic reverse proxy'],
      ['API gateway', 'Routes, authenticates, or throttles API requests.', 'entrypoint edge'],
      ['Reverse proxy', 'Forwards incoming requests to upstream services.', 'nginx gateway'],
      ['Ingress controller', 'Routes external traffic into a cluster.', 'kubernetes ingress'],
      ['Rate limiter', 'Caps request volume per caller or route.', 'throttling quota'],
      ['Firewall / WAF', 'Filters network or HTTP traffic.', 'web application firewall security'],
      ['Private network', 'An isolated network boundary.', 'vpc vnet subnet zone'],
      ['Service mesh', 'Manages communication between services.', 'sidecar networking'],
    ],
  },
  {
    name: 'Compute & services', color: '#413786',
    items: [
      ['Application service', 'A deployable unit that handles business logic.', 'app server microservice backend'],
      ['Web server', 'Serves web pages and static assets.', 'http server'],
      ['Backend for frontend', 'Adapts backend APIs to a particular client.', 'bff frontend'],
      ['Worker', 'Processes background jobs independently.', 'consumer async processor'],
      ['Scheduler', 'Starts work on a schedule.', 'cron timer batch'],
      ['Serverless function', 'Runs application code in response to a trigger.', 'faas lambda'],
      ['Container', 'Runs a packaged application workload.', 'docker compute'],
      ['Container orchestrator', 'Schedules and manages container workloads.', 'kubernetes k8s cluster'],
      ['Virtual machine', 'Runs a workload on a virtual host.', 'vm instance compute'],
      ['Service registry', 'Tracks discoverable service instances.', 'service discovery'],
      ['Workflow orchestrator', 'Coordinates the steps of a long-running process.', 'saga orchestration state machine'],
      ['Feature flag service', 'Controls feature rollout at runtime.', 'toggle experiment'],
    ],
  },
  {
    name: 'Data & storage', color: '#166044',
    items: [
      ['Relational database', 'Stores structured data with relational queries and transactions.', 'sql postgres mysql rdbms'],
      ['Document database', 'Stores records as flexible documents.', 'nosql mongodb'],
      ['Key-value store', 'Retrieves values by key.', 'nosql map'],
      ['Wide-column store', 'Stores distributed records organized by column families.', 'cassandra bigtable'],
      ['Graph database', 'Stores entities and their relationships.', 'nodes edges neo4j'],
      ['Time-series database', 'Stores time-indexed measurements or events.', 'metrics influxdb'],
      ['Object storage', 'Stores blobs such as files, media, and backups.', 'bucket s3 blob files'],
      ['File storage', 'Provides a shared file system.', 'nas nfs filesystem'],
      ['Cache', 'Keeps frequently accessed data close to callers.', 'redis memcached cache-aside'],
      ['Search index', 'Supports full-text search and filtering.', 'elasticsearch opensearch'],
      ['Vector index', 'Finds similar records by embedding distance.', 'embedding semantic search vector database'],
      ['Database replica', 'Copies data for reads or failover.', 'read replica replication secondary'],
      ['Database shard', 'Holds a partition of the application dataset.', 'partition horizontal sharding'],
      ['Data warehouse', 'Stores curated data for analytical queries.', 'olap analytics'],
      ['Data lake', 'Stores data in raw or lightly processed form.', 'lakehouse analytics'],
      ['Backup storage', 'Stores copies for recovery.', 'restore snapshot disaster recovery'],
    ],
  },
  {
    name: 'Messaging & data flow', color: '#805219',
    items: [
      ['Message queue', 'Buffers work for asynchronous consumers.', 'mq sqs task queue'],
      ['Pub/sub topic', 'Distributes events to independent subscribers.', 'fanout notification topic'],
      ['Message broker', 'Routes or delivers messages between producers and consumers.', 'rabbitmq messaging'],
      ['Event stream', 'Stores an ordered log of events for replay.', 'kafka event log streaming'],
      ['Dead-letter queue', 'Holds messages that could not be processed.', 'dlq retry failed jobs'],
      ['Event bus', 'Routes domain events to interested consumers.', 'eventbridge routing'],
      ['Stream processor', 'Transforms or aggregates events as they arrive.', 'flink realtime streaming'],
      ['Batch / ETL job', 'Extracts, transforms, or loads data on a batch schedule.', 'etl elt pipeline analytics'],
      ['Change data capture', 'Publishes changes from a database log or table.', 'cdc replication outbox'],
    ],
  },
  {
    name: 'Security & operations', color: '#795041',
    items: [
      ['Identity provider', 'Authenticates users and issues credentials or tokens.', 'idp auth oauth oidc sso'],
      ['Authorization service', 'Decides if a caller can perform an action.', 'iam rbac permissions policy'],
      ['Secrets manager', 'Stores and distributes application credentials.', 'vault secrets password'],
      ['Key management', 'Manages encryption keys and their lifecycle.', 'kms encryption'],
      ['Metrics collector', 'Collects numeric measurements and counters.', 'monitoring prometheus observability'],
      ['Log collector', 'Collects and routes application logs.', 'logging observability'],
      ['Trace collector', 'Collects traces across service boundaries.', 'opentelemetry distributed tracing'],
      ['Alerting', 'Routes notifications when operational conditions are met.', 'pager incident monitoring'],
      ['Health check', 'Reports whether a workload should receive traffic.', 'liveness readiness probe'],
      ['Deployment pipeline', 'Builds and deploys application changes.', 'ci cd release devops'],
    ],
  },
  {
    name: 'Boundaries & deployment', color: '#505d70',
    items: [
      ['System boundary', 'Shows which elements belong to one system.', 'c4 scope context trust boundary'],
      ['Availability zone', 'Groups workloads within one failure domain.', 'az datacenter failover'],
      ['Region', 'Groups workloads within a geographic deployment area.', 'multi region location'],
      ['Cluster', 'Groups workloads that run together.', 'nodes fleet kubernetes'],
      ['Environment', 'Groups infrastructure for development, staging, or production.', 'deployment dev staging prod'],
    ],
  },
];

export type ArchitectureComponent = {
  name: string;
  description: string;
  keywords: string;
  color: string;
  boundary: boolean;
  icon: string;
  branded: boolean;
};

export const componentGroups = groups.map(group => ({
  name: group.name,
  components: [
    ...group.items.map(([name, description, keywords]): ArchitectureComponent => {
      const boundary = group.name === 'Boundaries & deployment' || name === 'Private network';
      return { name, description, keywords, color: group.color, boundary,
        icon: symbolUrl(name, group.name, group.color, boundary), branded: false };
    }),
    ...technologies.filter(([, category]) => category === group.name).map(([brand, , name, description, keywords]): ArchitectureComponent => ({
      name, description, keywords, color: group.color, boundary: false, icon: logoUrl(brand), branded: true,
    })),
  ],
}));
