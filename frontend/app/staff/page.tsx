'use client';
import { Dashboard } from '@/components/dashboard';
import { Guard } from '@/components/ui';

export default function StaffPage() {
  return <Guard role="staff">{(me) => <Dashboard me={me} staff />}</Guard>;
}
