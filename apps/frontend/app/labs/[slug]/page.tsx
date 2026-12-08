import { auth } from '@clerk/nextjs/server';
import { clerkConfigured } from '../../../auth-config';
import { notFound } from 'next/navigation';
import { getCatalog } from '@dev-labs/shared/content';
import Workspace from './workspace';

export default async function LabPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const lab = getCatalog().findLab(slug);
  if (!lab) notFound();
  const user = clerkConfigured() ? (await auth()).userId : null;
  return <Workspace key={`${slug}:${user ?? 'guest'}`} lab={lab} />;
}
