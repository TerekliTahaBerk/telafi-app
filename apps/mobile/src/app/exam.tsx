import { useRouter } from 'expo-router';
import { ExamScreen } from '@/screens/exam-screen';

export default function ChangeExam() {
  const router = useRouter();
  return <ExamScreen onDone={router.back} onBack={router.back} />;
}
