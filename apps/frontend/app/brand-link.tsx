import Link from 'next/link';

export function BrandLink() {
  return <Link className="brand" href="/" aria-label="Dev Labs home">
    <i aria-hidden>dl</i>
    <span>Dev Labs</span>
  </Link>;
}
