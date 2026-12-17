import OgretmenNeredeApp from '@/components/OgretmenNeredeApp';
import { getActiveProgram } from '@/lib/programStore';

export const dynamic = 'force-dynamic';

export default function HomePage() {
  const initialProgram = getActiveProgram();
  return <OgretmenNeredeApp initialProgram={initialProgram} />;
}
