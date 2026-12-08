import { FlaskConical } from 'lucide-react';
import Link from 'next/link';

export function BrandLink() {
  return <Link className="brand" href="/" aria-label="Dev Labs home">
    <FlaskConical size={18} aria-hidden />
    <span>Dev Labs</span>
  </Link>;
}
