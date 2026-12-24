import { REASONS } from '@telafi/shared';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { BackLink, Button } from '@/components/buttons';
import { ErrorText, Field } from '@/components/field';
import { Choice } from '@/components/rows';
import { Screen } from '@/components/screen';
import { Head, Txt } from '@/components/txt';
import { api } from '@/data/api';
import { dropDraft, getDraft, setDraft } from '@/data/drafts';
import { putQuestions } from '@/data/notebook';
import { useAction } from '@/hooks/use-action';
import { useLeave } from '@/hooks/use-leave';
import { t } from '@/i18n';
import { toConfirm } from '@/lib/options';
import { C } from '@/theme';

export function ReasonScreen() {
  const router = useRouter();
  const { id, from } = useLocalSearchParams<{ id: string; from?: string }>();
  /** Soru ekranından yalnızca neden ve not için açıldı; önünde düzeltme ekranı yok. */
  const alone = from === 'question';
  const [saved] = useState(() => getDraft(id));
  const [reason, setReason] = useState(saved?.reason ?? null);
  const [note, setNote] = useState(saved?.note ?? '');
  const [missing, setMissing] = useState(false);
  const { run, busy, error } = useAction();
  const leave = useLeave(alone && !!saved && (reason !== saved.reason || note !== saved.note));
  useEffect(() => () => { if (alone) dropDraft(id); }, [alone, id]);
  if (!saved) return <Redirect href="/" />;

  const back = () => {
    if (alone) return leave();
    setDraft(id, { ...saved, reason, note });
    router.back();
  };
  const save = () => {
    if (!reason) return setMissing(true);
    void run(async () => {
      const input = toConfirm(saved.draft, reason, note);
      const q = await (saved.fresh ? api.write(id, input) : api.confirm(id, input));
      putQuestions([q]);
      dropDraft(id);
      // Düzeltme nereden açıldıysa oraya dönülür: soru ekranı ya da tekrar turu.
      if (saved.wasActive) return router.dismiss(alone ? 1 : 2);
      // Elle yazma ekranı altta kalmasın; geri dönülünce aynı soru yeniden yazılıyor gibi görünürdü.
      if (saved.fresh) router.dismiss(1);
      router.replace({ pathname: '/added/[id]', params: { id: q.id } });
    }, (code) => {
      if (code !== 'quota_questions') return false;
      router.push('/limit');
      return true;
    });
  };

  return (
    <Screen footer={<><ErrorText text={missing ? t('reason.problem') : error} /><Button label={t(saved.wasActive ? 'reason.save' : 'reason.add')} onPress={save} busy={busy} /></>}>
      <BackLink onPress={back} />
      <Head style={styles.title}>{t('reason.title')}</Head>
      <View style={styles.list} accessibilityRole="radiogroup">
        {REASONS.map((r) => (
          <Choice key={r} height={78} selected={r === reason} onPress={() => { setReason(r); setMissing(false); }} label={`${t(`reason.${r}`)}. ${t(`reason.${r}.body`)}`}>
            <View style={styles.text}>
              <Txt size={18} weight={700}>{t(`reason.${r}`)}</Txt>
              <Txt size={15} color={C.soft}>{t(`reason.${r}.body`)}</Txt>
            </View>
          </Choice>
        ))}
      </View>
      <View style={styles.note}>
        <Field label={t('reason.note')} placeholder={t('reason.note.placeholder')} value={note} onChangeText={setNote} maxLength={500} returnKeyType="done" />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { marginTop: 4 },
  list: { marginTop: 26, gap: 8 },
  text: { flex: 1, gap: 3 },
  note: { marginTop: 24 },
});
