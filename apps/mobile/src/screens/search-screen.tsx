import { findTopic } from '@telafi/shared';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet } from 'react-native';
import { BackLink } from '@/components/buttons';
import { Rows } from '@/components/card';
import { Field } from '@/components/field';
import { QuestionRow } from '@/components/question-row';
import { Screen } from '@/components/screen';
import { Txt } from '@/components/txt';
import { useNotebook } from '@/data/notebook';
import { t } from '@/i18n';
import { searchQuestions } from '@/lib/notebook';
import { C } from '@/theme';

/** Daha uzun bir listeye bakmaktansa bir sözcük daha yazmak hızlıdır. */
const SHOWN = 40;

export function SearchScreen() {
  const router = useRouter();
  const { questions } = useNotebook();
  const [query, setQuery] = useState('');
  const found = useMemo(() => searchQuestions(questions, query), [questions, query]);
  const q = query.trim();
  return (
    <Screen>
      <BackLink onPress={() => router.back()} />
      <Field
        label={t('search.title')} placeholder={t('search.placeholder')} value={query} onChangeText={setQuery} autoFocus height={52}
        autoCorrect={false} autoCapitalize="none" clearButtonMode="while-editing" returnKeyType="search"
      />
      {q && !found.length ? <Txt color={C.soft} accessibilityLiveRegion="polite" style={styles.note}>{t('search.empty', { q })}</Txt> : null}
      {found.length > 0 && (
        <Rows style={styles.list}>
          {found.slice(0, SHOWN).map((x) => (
            <QuestionRow key={x.id} question={x} detail={findTopic(x.topicId)?.topic.name ?? ''} onPress={() => router.push({ pathname: '/question/[id]', params: { id: x.id, from: 'search' } })} />
          ))}
        </Rows>
      )}
      {found.length > SHOWN && <Txt color={C.soft} style={styles.note}>{t('search.more', { n: found.length - SHOWN })}</Txt>}
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { marginTop: 16 },
  note: { marginTop: 16, marginHorizontal: 4 },
});
