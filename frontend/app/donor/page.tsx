import type { Metadata } from 'next';
import { DonorScreen } from '@/components/screens/DonorScreen';

export const metadata: Metadata = { title: 'Your availability' };

export default function Page() {
  return <DonorScreen />;
}
