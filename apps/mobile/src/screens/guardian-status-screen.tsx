import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { BackLink, Button, LinkButton } from '@/components/buttons';
import { ErrorText } from '@/components/field';
import { GuardianWait } from '@/components/guardian-wait';
import { Screen } from '@/components/screen';
import { StateView } from '@/components/state-view';
import { Txt } from '@/components/txt';
import { api } from '@/data/api';
import { setMe, useMe } from '@/data/session';
import { useAction } from '@/hooks/use-action';
import { useCapture } from '@/hooks/use-capture';
import { type Key, t } from '@/i18n';

const CHECK_EVERY = 8000;

export function GuardianStatusScreen() {
  const router = useRouter();
  const me = useMe();
  const { run, busy, error } = useAction();
  const [said, setSaid] = useState<Key | null>(null);
  const capture = useCapture('dismissTo');
  const status = me?.guardian.status;
  const email = me?.guardian.email ?? '';

  // Veli bu ekran açıkken onay verirse kendiliğinden görünür; geri aldığı onayı da aynı bağlantıdan yeniden verebilir.
  useFocusEffect(useCallback(() => {
    if (status !== 'pending' && status !== 'revoked') return;
    const id = setInterval(() => void api.me().then(setMe, () => {}), CHECK_EVERY);
    return () => clearInterval(id);
  }, [status]));

  const check = () => void run(async () => {
    const next = await api.me();
    setMe(next);
    setSaid(next.guardian.status === 'approved' ? null : 'guardian.still');
  });
  const resend = () => void run(async () => {
    setMe(await api.guardian(email));
    setSaid('guardian.resent');
  });

  if (status === 'pending' && email)
    return (
      <Screen footer={<>
        {said && <Txt size={15} weight={600} center accessibilityLiveRegion="polite">{t(said)}</Txt>}
        <ErrorText text={error} />
        <Button label={t('guardian.check')} onPress={check} busy={busy} />
        <LinkButton label={t('guardian.resend')} onPress={resend} disabled={busy} />
        <LinkButton label={t('guardian.change')} onPress={() => router.push('/guardian')} disabled={busy} />
      </>}>
        <BackLink onPress={() => router.back()} />
        <GuardianWait email={email} />
      </Screen>
    );
  return (
    <Screen>
      <BackLink onPress={() => router.back()} />
      {status === 'approved' || status === 'not_needed' ? <StateView tone="filled" title={t('guardian.ok.title')} body={t('guardian.ok.body')} main={{ label: t('tab.camera'), onPress: capture }} /> : (
        <StateView
          title={t(status === 'revoked' ? 'guardian.revoked.title' : 'guardian.missing.title')} body={t(status === 'revoked' ? 'guardian.revoked.body' : 'guardian.missing.body')}
          main={{ label: t('guardian.send'), onPress: () => router.push('/guardian') }}
        />
      )}
    </Screen>
  );
}
