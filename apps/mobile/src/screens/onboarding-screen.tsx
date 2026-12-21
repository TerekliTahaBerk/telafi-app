import { useState } from 'react';
import { getMe } from '@/data/session';
import { nextStep, type Step } from '@/lib/access';
import { BirthYearScreen } from './birth-year-screen';
import { ExamScreen } from './exam-screen';
import { GuardianScreen } from './guardian-screen';

const missing = (): Step => { const me = getMe(); return (me && nextStep(me)) ?? 'exam'; };

/** Kayıt adımları. Yarım kalan kayıt kaldığı yerden sürer; sınav da seçilince kök düzen defteri açar. */
export function OnboardingScreen() {
  const [step, setStep] = useState(missing);
  const next = () => setStep(missing());
  if (step === 'birth-year') return <BirthYearScreen onDone={next} />;
  if (step === 'guardian') return <GuardianScreen onDone={next} onBack={() => setStep('birth-year')} />;
  return <ExamScreen onBack={() => setStep(getMe()?.isMinor ? 'guardian' : 'birth-year')} />;
}
