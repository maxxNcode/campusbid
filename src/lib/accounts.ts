import { supabase } from './supabase'
import { demo, demoMode } from './demo'
import type { PendingAccount, Profile } from '../types/database'

export type RegistrationDetails = {
  fullName: string
  email: string
  password: string
  program: string
  yearLevel: number
}

export async function registerAccount(details: RegistrationDetails) {
  if (demoMode) return demo.register(details)
  // Only descriptive fields go in the metadata. The database creates the
  // profile as pending and ignores any approval or admin values sent here.
  const { data, error } = await supabase.auth.signUp({
    email: details.email,
    password: details.password,
    options: {
      data: {
        full_name: details.fullName,
        program: details.program,
        year_level: details.yearLevel,
      },
    },
  })
  if (error) throw error
  return data
}

export async function signIn(email: string, password: string) {
  if (demoMode) return demo.signIn(email)
  const { error } = await supabase.auth.signInWithPassword({ email, password })
  if (error) throw error
}

export async function signOut() {
  if (demoMode) return demo.signOut()
  const { error } = await supabase.auth.signOut()
  if (error) throw error
}

export async function fetchProfile(userId: string): Promise<Profile | null> {
  if (demoMode) return demo.fetchProfile(userId)
  const { data, error } = await supabase.from('profiles').select('*').eq('id', userId).maybeSingle()
  if (error) throw error
  return data
}

export async function fetchPendingAccounts(): Promise<PendingAccount[]> {
  if (demoMode) return demo.fetchPendingAccounts()
  const { data, error } = await supabase.rpc('pending_accounts')
  if (error) throw error
  return data
}

// The database checks that the caller is an approved admin and records the
// reviewer and time; the browser cannot set those values itself. A rejection
// needs a reason (3 to 500 characters), which the applicant then sees.
export async function reviewAccount(profileId: string, decision: 'approved' | 'rejected', reason?: string) {
  if (demoMode) return demo.reviewAccount(profileId, decision)
  const { error } = await supabase.rpc('review_account', {
    target_profile_id: profileId,
    decision,
    ...(reason ? { reason } : {}),
  })
  if (error) throw error
}

export type ProfileDetails = { fullName: string; program: string; yearLevel: number }

// A rejected applicant corrects their details and goes back to pending. The
// database allows only rejected -> pending, on the caller's own row.
export async function reapplyAccount(details: ProfileDetails) {
  if (demoMode) throw new Error('Reapplying is not available in the offline demo.')
  const { error } = await supabase.rpc('reapply_account', {
    new_full_name: details.fullName,
    new_program: details.program,
    new_year_level: details.yearLevel,
  })
  if (error) throw error
}

// An approved member changes their program and year level. The name stays as
// an admin approved it (see docs/known-issues.md).
export async function updateMyProfile(program: string, yearLevel: number) {
  if (demoMode) throw new Error('Editing your profile is not available in the offline demo.')
  const { error } = await supabase.rpc('update_my_profile', {
    new_program: program,
    new_year_level: yearLevel,
  })
  if (error) throw error
}

// Sends Supabase's password reset email. Supabase answers the same way whether
// or not the address has an account, so the page cannot be used to find members.
export async function requestPasswordReset(email: string) {
  if (demoMode) throw new Error('Password reset is not available in the offline demo.')
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${window.location.origin}/reset-password`,
  })
  if (error) throw error
}

// Called on /reset-password, after the recovery link has signed the user in.
export async function setNewPassword(password: string) {
  if (demoMode) throw new Error('Password reset is not available in the offline demo.')
  const { error } = await supabase.auth.updateUser({ password })
  if (error) throw error
}
