'use client';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { Dashboard } from '@/components/dashboard';
import { useSession } from '@/components/session';
import { Guard, Skeleton } from '@/components/ui';

export default function Home() {
  const { state } = useSession();
  const router = useRouter();
  const isStaff = state.kind === 'ready' && state.me.role === 'staff';
  useEffect(() => { if (isStaff) router.replace('/staff'); }, [isStaff, router]);
  return <Guard>{(me) => (me.role === 'staff' ? <Skeleton /> : <Dashboard me={me} staff={false} />)}</Guard>;
}
