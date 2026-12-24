import { signOut } from '@/data/session';
import { ExamScreen } from './exam-screen';

/** Kaydın tek adımı. Sınav seçilince kök düzen defteri açar. */
export const OnboardingScreen = () => <ExamScreen onBack={() => void signOut()} />;
