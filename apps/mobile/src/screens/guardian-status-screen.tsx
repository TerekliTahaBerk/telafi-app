import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { BackLink } from '@/components/buttons';
import { ErrorText } from '@/components/field';
import { Screen } from '@/components/screen';
import { StateView } from '@/components/state-view';
import { Txt } from '@/components/txt';
import { api } from '@/data/api';
import { runQueue } from '@/data/queue';
import { setMe, useMe } from '@/data/session';
import { useAction } from '@/hooks/use-action';
import { useCapture } from '@/hooks/use-capture';
import { type Key, useT } from '@/i18n';
import { C } from '@/theme';

const CHECK_EVERY = 8000;

export function GuardianStatusScreen() {
  const router = useRouter();
  const { t } = useT();
  const me = useMe();
  const { run, busy, error } = useAction();
  const [said, setSaid] = useState<Key | null>(null);
  const capture = useCapture('dismissTo');
  const status = me?.guardian.status;
  const email = me?.guardian.email ?? '';

  // Veli onayı bu ekran açıkken verirse kendiliğinden görünür.
  useFocusEffect(useCallback(() => {
    if (status !== 'pending') return;
    const id = setInterval(() => void api.me().then(setMe, () => {}), CHECK_EVERY);
    return () => clearInterval(id);
  }, [status]));

  const check = () => void run(async () => {
    const next = await api.me();
    setMe(next);
    setSaid(next.guardian.status === 'approved' ? null : 'guardian.still');
    if (next.guardian.status === 'approved') void runQueue(true);
  });
  const resend = () => void run(async () => {
    setMe(await api.guardian(email));
    setSaid('guardian.resent');
  });
  const change = { label: t(email ? 'guardian.change' : 'guardian.send'), onPress: () => router.push('/guardian') };

  return (
    <Screen>
      <BackLink onPress={() => router.back()} />
      {status === 'approved' || status === 'not_needed' ? <StateView tone="filled" title={t('guardian.ok.title')} body={t('guardian.ok.body')} main={{ label: t('tab.camera'), onPress: capture }} />
        : status === 'pending' ? (
          <StateView tone="faint" title={t('guardian.wait.title')} body={t('guardian.wait.body', { email })} main={{ label: t('guardian.check'), onPress: check, busy }} others={[{ label: t('guardian.resend'), onPress: resend, busy }, change]}>
            {said && <Txt size={15} weight={600} color={C.ink} accessibilityLiveRegion="polite">{t(said)}</Txt>}
            <ErrorText text={error} />
          </StateView>
        ) : (
          <StateView
            title={t(status === 'revoked' ? 'guardian.revoked.title' : 'guardian.missing.title')} body={t(status === 'revoked' ? 'guardian.revoked.body' : 'guardian.missing.body')}
            main={{ label: t('guardian.send'), onPress: () => router.push('/guardian') }}
          />
        )}
    </Screen>
  );
}
