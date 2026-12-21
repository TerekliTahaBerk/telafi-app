import { Redirect } from 'expo-router';
import { useMe } from '@/data/session';
import { nextStep } from '@/lib/access';

/** Yarım kalan kayıt kaldığı adımdan sürer. */
export default function OnboardingStart() {
  const me = useMe();
  return <Redirect href={(me && nextStep(me)) ?? '/onboarding/birth-year'} />;
}
