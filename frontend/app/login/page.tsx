'use client';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { useSession } from '@/components/session';
import { Frame, Guard, LoginCard, Skeleton, useTitle } from '@/components/ui';

export default function LoginPage() {
  useTitle('Log in');
  const { state } = useSession();
  const router = useRouter();
  useEffect(() => { if (state.kind === 'ready') router.replace(state.me.role === 'staff' ? '/staff' : '/'); }, [state, router]);
  if (state.kind === 'loading' || state.kind === 'ready') return <Frame><Skeleton /></Frame>;
  if (state.kind === 'anon') return <Frame><LoginCard /></Frame>;
  return <Guard>{() => null}</Guard>;
}
