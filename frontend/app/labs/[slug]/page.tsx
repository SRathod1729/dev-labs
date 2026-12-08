import { notFound } from 'next/navigation';
import { labs } from '../../../../shared/labs';
import Workspace from './workspace';

export default async function LabPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const lab = labs.find(item => item.slug === slug);
  if (!lab) notFound();
  return <Workspace lab={lab} />;
}
