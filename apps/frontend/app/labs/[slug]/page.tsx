import { auth } from '@clerk/nextjs/server';
import { clerkConfigured } from '../../../auth-config';
import { notFound } from 'next/navigation';
import { labs } from '@dev-labs/shared/labs';
import Workspace from './workspace';

export default async function LabPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const lab = labs.find(item => item.slug === slug);
  if (!lab) notFound();
  const user = clerkConfigured() ? (await auth()).userId : null;
  return <Workspace key={`${slug}:${user ?? 'guest'}`} lab={lab} signedIn={Boolean(user)} />;
}
