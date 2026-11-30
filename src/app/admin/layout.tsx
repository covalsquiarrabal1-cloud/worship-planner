import { redirect } from 'next/navigation'
import { createServerSupabaseClient, createServiceRoleClient } from '@/lib/supabase/server'
import { AdminBottomNav } from '@/components/BottomNav'
import { AppHeader } from '@/components/AppHeader'

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  // Use service role to bypass RLS when checking admin role
  const serviceClient = await createServiceRoleClient()
  const { data: profile } = await serviceClient
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single()

  if (profile?.role !== 'admin') redirect('/membro')

  return (
    <div style={{ width: '100%', maxWidth: '100vw', position: 'relative' }}>
      <AppHeader />
      <main className="px-5 sm:px-8 py-6 max-w-5xl mx-auto">
        {children}
        {/* Spacer for bottom nav */}
        <div style={{ height: '80px' }} aria-hidden="true" />
      </main>
      <AdminBottomNav />
    </div>
  )
}
