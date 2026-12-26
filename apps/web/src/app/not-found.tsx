import { NotFoundView } from '@/components/not-found-view';
import { StandaloneFrame } from '@/components/status-message';
import { getT } from '@/lib/i18n/locale';

export default async function NotFound() {
  const { t } = await getT();
  return (
    <StandaloneFrame homeLabel={t.shell.toHome}>
      <NotFoundView home="/" />
    </StandaloneFrame>
  );
}
