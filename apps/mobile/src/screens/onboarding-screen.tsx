import { useState } from 'react';
import { BackLink, Button } from '@/components/buttons';
import { GuardianWait } from '@/components/guardian-wait';
import { Screen } from '@/components/screen';
import { getMe } from '@/data/session';
import { t } from '@/i18n';
import { nextStep, type Step } from '@/lib/access';
import { BirthYearScreen } from './birth-year-screen';
import { ExamScreen } from './exam-screen';
import { GuardianScreen } from './guardian-screen';

const missing = (): Step => { const me = getMe(); return (me && nextStep(me)) ?? 'exam'; };

/** Kayıt adımları. Yarım kalan kayıt kaldığı yerden sürer; sınav da seçilince kök düzen defteri açar. */
export function OnboardingScreen() {
  const [step, setStep] = useState<Step | 'guardian-wait'>(missing);
  const next = () => setStep(missing());
  if (step === 'birth-year') return <BirthYearScreen onDone={next} />;
  if (step === 'guardian') return <GuardianScreen onDone={() => setStep('guardian-wait')} onBack={() => setStep('birth-year')} />;
  if (step === 'guardian-wait')
    return (
      <Screen footer={<Button label={t('exam.choose')} onPress={next} />}>
        <BackLink label={t('guardian.change')} onPress={() => setStep('guardian')} />
        <GuardianWait email={getMe()?.guardian.email ?? ''} />
      </Screen>
    );
  return <ExamScreen onBack={() => setStep(getMe()?.isMinor ? 'guardian' : 'birth-year')} />;
}
