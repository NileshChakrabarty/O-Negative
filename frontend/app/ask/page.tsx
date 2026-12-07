import type { Metadata } from 'next';
import { AskScreen } from '@/components/screens/AskScreen';

export const metadata: Metadata = { title: 'Can they donate?' };

export default function Page() {
  return <AskScreen />;
}
