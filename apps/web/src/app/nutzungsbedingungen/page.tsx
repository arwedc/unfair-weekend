import type { Metadata } from 'next';
import { LEGAL_TITLES } from '@repo/shared/legal';
import { LegalDocumentPage } from '@/components/legal/legal-document';
import { getLocale } from '@/lib/i18n/locale';

export async function generateMetadata(): Promise<Metadata> {
  return { title: LEGAL_TITLES[await getLocale()].nutzungsbedingungen };
}

export default function NutzungsbedingungenPage() {
  return <LegalDocumentPage page="nutzungsbedingungen" />;
}
