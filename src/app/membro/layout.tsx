import { redirect } from 'next/navigation'
import { createServerSupabaseClient, createServiceRoleClient } from '@/lib/supabase/server'
import { MemberBottomNav } from '@/components/BottomNav'
import { AppHeader } from '@/components/AppHeader'
import Link from 'next/link'

export default async function MemberLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  const serviceClient = await createServiceRoleClient()

  // Check if user is a ministry leader
  const { data: leaderMinistries } = await serviceClient
    .from('ministries')
    .select('id, name, slug')
    .eq('leader_user_id', user.id)

  const isLeader = leaderMinistries && leaderMinistries.length > 0

  // Check if user is a worship member (in the main 'members' table)
  const { data: worshipMember } = await serviceClient
    .from('members')
    .select('id')
    .ilike('email', user.email || '')
    .single()

  const isWorshipMember = !!worshipMember

  // Check if user has permission to view all schedules (from app_settings)
  const { data: personRoles } = await serviceClient
    .from('member_person_roles')
    .select('role_id, person_roles(name)')
    .eq('member_email', user.email?.toLowerCase() || '')

  const userRoles = (personRoles || []).map((pr: any) => pr.person_roles?.name).filter(Boolean)

  // Get allowed roles from settings
  const { data: setting } = await serviceClient
    .from('app_settings')
    .select('value')
    .eq('key', 'roles_can_view_all_schedules')
    .single()

  const allowedRoles: string[] = setting?.value && Array.isArray(setting.value) ? setting.value : ['Pastor', 'Ministro']
  const canViewAllSchedules = userRoles.some((r: string) => allowedRoles.includes(r))

  // Staff roles: Pastor, Ministro, Secretaria - can view all schedules, ministries, reports, config (read-only)
  const staffRoles = ['Pastor', 'Ministro', 'Secretaria']
  const isStaff = userRoles.some((r: string) => staffRoles.includes(r))

  return (
    <div className="min-h-screen pb-safe">
      <AppHeader />
      {isLeader && (
        <div className="px-5 pt-3">
          <Link
            href="/lider"
            className="flex items-center justify-center gap-2 w-full py-2.5 rounded-xl bg-[#5EE6C0]/10 border border-[#5EE6C0]/30 text-[#5EE6C0] text-sm font-medium hover:bg-[#5EE6C0]/20 transition-colors"
          >
            ⚙️ Gerenciar Ministério
          </Link>
        </div>
      )}
      <main className="px-5 py-5">
        {children}
      </main>
      <MemberBottomNav showMusicas={isWorshipMember} showAllSchedules={canViewAllSchedules} isStaff={isStaff} isWorshipMember={isWorshipMember} />
    </div>
  )
}
