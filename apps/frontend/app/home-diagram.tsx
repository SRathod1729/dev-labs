// The URL shortener architecture a learner sketches in the first lab, drawn for the home page.
const nodes = [
  { id: 'client', label: 'Client', x: 8, y: 92 },
  { id: 'lb', label: 'Load balancer', x: 128, y: 92 },
  { id: 'api', label: 'Link service', x: 268, y: 92 },
  { id: 'cache', label: 'Cache', note: 'Redis', x: 408, y: 28 },
  { id: 'db', label: 'Database', note: 'Postgres', x: 408, y: 156 },
];
const width = 112;
const height = 48;
const edges = [['client', 'lb'], ['lb', 'api'], ['api', 'cache'], ['api', 'db']];

export function HomeDiagram() {
  const at = (id: string) => nodes.find(node => node.id === id)!;
  return <svg className="home-diagram" viewBox="0 0 528 232" role="img" aria-labelledby="home-diagram-title">
    <title id="home-diagram-title">URL shortener architecture: client, load balancer, link service, cache, and database</title>
    <defs>
      <marker id="home-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="8" markerHeight="8" orient="auto-start-reverse">
        <path d="M0 0L8 4L0 8z" className="home-diagram-arrowhead" />
      </marker>
    </defs>
    {edges.map(([from, to]) => {
      const a = at(from), b = at(to);
      const x1 = a.x + width, y1 = a.y + height / 2, x2 = b.x - 4, y2 = b.y + height / 2;
      const mid = (x1 + x2) / 2;
      return <path key={from + to} className="home-diagram-edge" markerEnd="url(#home-arrow)"
        d={y1 === y2 ? `M${x1} ${y1}H${x2}` : `M${x1} ${y1}H${mid - 8}Q${mid} ${y1} ${mid} ${y1 + Math.sign(y2 - y1) * 8}V${y2 - Math.sign(y2 - y1) * 8}Q${mid} ${y2} ${mid + 8} ${y2}H${x2}`} />;
    })}
    <text className="home-diagram-caption" x="198" y="80" textAnchor="middle">GET /abc123</text>
    <text className="home-diagram-caption" x="338" y="226" textAnchor="middle">301 redirect</text>
    {nodes.map(node => <g key={node.id} transform={`translate(${node.x} ${node.y})`}>
      <rect className={`home-diagram-node${node.id === 'api' ? ' home-diagram-focus' : ''}`} width={width} height={height} rx="4" />
      <text className="home-diagram-label" x={width / 2} y={node.note ? 21 : 29} textAnchor="middle">{node.label}</text>
      {node.note && <text className="home-diagram-note" x={width / 2} y="37" textAnchor="middle">{node.note}</text>}
    </g>)}
  </svg>;
}
