import { useRouter } from 'expo-router';
import { GuardianScreen } from '@/screens/guardian-screen';

export default function ChangeGuardian() {
  const router = useRouter();
  return <GuardianScreen onDone={router.back} onBack={router.back} />;
}
