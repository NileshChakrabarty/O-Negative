import type { Metadata } from 'next';
import { ActivityScreen } from '@/components/screens/ActivityScreen';

export const metadata: Metadata = { title: 'Alert log' };

export default function Page() {
  return <ActivityScreen />;
}
