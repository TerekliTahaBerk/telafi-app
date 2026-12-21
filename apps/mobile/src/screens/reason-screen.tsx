import { REASONS } from '@telafi/shared';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { BackLink, Button } from '@/components/buttons';
import { ErrorText, Field } from '@/components/field';
import { ChoiceRow } from '@/components/rows';
import { Bleed, Screen } from '@/components/screen';
import { Head, Txt } from '@/components/txt';
import { api } from '@/data/api';
import { dropDraft, getDraft, setDraft } from '@/data/drafts';
import { putQuestions } from '@/data/notebook';
import { useAction } from '@/hooks/use-action';
import { useT } from '@/i18n';
import { toConfirm } from '@/lib/options';
import { C } from '@/theme';

export function ReasonScreen() {
  const router = useRouter();
  const { t } = useT();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [saved] = useState(() => getDraft(id));
  const [reason, setReason] = useState(saved?.reason ?? null);
  const [note, setNote] = useState(saved?.note ?? '');
  const [missing, setMissing] = useState(false);
  const { run, busy, error } = useAction();
  if (!saved) return <Redirect href="/" />;

  const back = () => { setDraft(id, { ...saved, reason, note }); router.back(); };
  const save = () => {
    if (!reason) return setMissing(true);
    void run(async () => {
      putQuestions([await api.confirm(id, toConfirm(saved.draft, reason, note))]);
      dropDraft(id);
      if (saved.wasActive) router.dismissTo({ pathname: '/question/[id]', params: { id } });
      else router.replace({ pathname: '/added/[id]', params: { id } });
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
      <Bleed style={styles.list}>
        <View accessibilityRole="radiogroup">
          {REASONS.map((r, i) => (
            <ChoiceRow key={r} index={i} height={88} selected={r === reason} onPress={() => { setReason(r); setMissing(false); }} label={`${t(`reason.${r}`)}. ${t(`reason.${r}.body`)}`}>
              <View style={styles.text}>
                <Txt size={19} weight={700}>{t(`reason.${r}`)}</Txt>
                <Txt size={15} color={C.muted}>{t(`reason.${r}.body`)}</Txt>
              </View>
            </ChoiceRow>
          ))}
        </View>
      </Bleed>
      <View style={styles.note}>
        <Field label={t('reason.note')} placeholder={t('reason.note.placeholder')} value={note} onChangeText={setNote} height={52} maxLength={500} returnKeyType="done" />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { marginTop: 4 },
  list: { marginTop: 24, borderTopWidth: 1, borderTopColor: C.pinkLine },
  text: { flex: 1, gap: 3 },
  note: { marginTop: 24 },
});
