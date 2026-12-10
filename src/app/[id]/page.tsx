import type { Metadata } from 'next';
import SecretPage from '@/components/SecretPage';

// Secret links must never be indexed or cached.
export const metadata: Metadata = { robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

export default async function SecretLinkPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <SecretPage id={id} />;
}
