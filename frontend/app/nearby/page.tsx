import type { Metadata } from 'next';
import { NearbyScreen } from '@/components/screens/NearbyScreen';

export const metadata: Metadata = { title: 'Nearby banks and donors' };

export default function Page() {
  return <NearbyScreen />;
}
