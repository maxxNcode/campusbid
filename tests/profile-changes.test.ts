// Rejection reasons, reapplying after a rejection and editing My account,
// against the real database. Every user created here is deleted in afterAll.

import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import {
  anonClient,
  createTestApplicant,
  deleteTestUser,
  serviceClient,
  signedInClient,
  supabaseConfigured,
  type CampusBidClient,
} from './supabase-clients.ts'

describe.skipIf(!supabaseConfigured)('rejection reasons, reapplying and profile edits', () => {
  let service: CampusBidClient
  const createdUserIds: string[] = []
  let adminUser: { client: CampusBidClient; userId: string }
  let buyer: CampusBidClient
  let rejected: { client: CampusBidClient; userId: string }
  let pending: { client: CampusBidClient; userId: string }
  let member: { client: CampusBidClient; userId: string }

  const reason = 'The name does not match your student ID'

  beforeAll(async () => {
    service = serviceClient()
    adminUser = await signedInClient('admin@example.test')
    buyer = (await signedInClient('buyer@example.test')).client
    rejected = await createTestApplicant(service)
    pending = await createTestApplicant(service)
    member = await createTestApplicant(service)
    createdUserIds.push(rejected.userId, pending.userId, member.userId)
    const { error } = await service
      .from('profiles')
      .update({ approval_status: 'approved', reviewed_at: new Date().toISOString() })
      .eq('id', member.userId)
    if (error) throw error
  })

  afterAll(async () => {
    for (const userId of createdUserIds) await deleteTestUser(service, userId)
  })

  async function readProfile(userId: string) {
    const { data, error } = await service.from('profiles').select('*').eq('id', userId).single()
    if (error) throw error
    return data
  }

  describe('reject with a reason', () => {
    it('refuses a rejection without a reason', async () => {
      const { error } = await adminUser.client.rpc('review_account', {
        target_profile_id: rejected.userId,
        decision: 'rejected',
      })
      expect(error?.message).toMatch(/needs a reason/)
      expect((await readProfile(rejected.userId)).approval_status).toBe('pending')
    })

    it('refuses a blank reason', async () => {
      const { error } = await adminUser.client.rpc('review_account', {
        target_profile_id: rejected.userId,
        decision: 'rejected',
        reason: '   ',
      })
      expect(error?.message).toMatch(/needs a reason/)
    })

    it('stores the reason with the rejection', async () => {
      const { error } = await adminUser.client.rpc('review_account', {
        target_profile_id: rejected.userId,
        decision: 'rejected',
        reason: `  ${reason}  `,
      })
      expect(error).toBeNull()
      const profile = await readProfile(rejected.userId)
      expect(profile.approval_status).toBe('rejected')
      expect(profile.rejection_reason).toBe(reason)
      expect(profile.reviewed_by).toBe(adminUser.userId)
    })

    it('shows the reason to the rejected applicant', async () => {
      const { data, error } = await rejected.client.from('profiles').select('rejection_reason').eq('id', rejected.userId).single()
      expect(error).toBeNull()
      expect(data?.rejection_reason).toBe(reason)
    })

    it('shows the reason to an admin', async () => {
      const { data } = await adminUser.client.from('profiles').select('rejection_reason').eq('id', rejected.userId).single()
      expect(data?.rejection_reason).toBe(reason)
    })

    it('hides the reason from other members and visitors', async () => {
      const asMember = await buyer.from('profiles').select('rejection_reason').eq('id', rejected.userId)
      const asPending = await pending.client.from('profiles').select('rejection_reason').eq('id', rejected.userId)
      const asVisitor = await anonClient().from('profiles').select('rejection_reason').eq('id', rejected.userId)
      expect(asMember.data ?? []).toEqual([])
      expect(asPending.data ?? []).toEqual([])
      expect(asVisitor.data ?? []).toEqual([])
    })

    it('does not let the applicant clear the reason or approve themselves directly', async () => {
      const cleared = await rejected.client.from('profiles').update({ rejection_reason: null }).eq('id', rejected.userId)
      const approved = await rejected.client.from('profiles').update({ approval_status: 'approved' }).eq('id', rejected.userId)
      expect(cleared.error).not.toBeNull()
      expect(approved.error).not.toBeNull()
      const profile = await readProfile(rejected.userId)
      expect(profile.rejection_reason).toBe(reason)
      expect(profile.approval_status).toBe('rejected')
    })
  })

  describe('reapply after a rejection', () => {
    it('refuses a reapply from a pending applicant', async () => {
      const { error } = await pending.client.rpc('reapply_account', {
        new_full_name: 'Test Applicant',
        new_program: 'BS Accountancy',
        new_year_level: 3,
      })
      expect(error?.message).toMatch(/Only a rejected account/)
      expect((await readProfile(pending.userId)).program).toBe('BS Civil Engineering')
    })

    it('refuses a reapply from an approved member', async () => {
      const { error } = await member.client.rpc('reapply_account', {
        new_full_name: 'Test Applicant',
        new_program: 'BS Accountancy',
        new_year_level: 3,
      })
      expect(error?.message).toMatch(/Only a rejected account/)
      expect((await readProfile(member.userId)).approval_status).toBe('approved')
    })

    it('refuses a reapply from an anonymous visitor', async () => {
      const { error } = await anonClient().rpc('reapply_account', {
        new_full_name: 'Anyone',
        new_program: 'BS Accountancy',
        new_year_level: 3,
      })
      expect(error).not.toBeNull()
    })

    it('puts the rejected applicant back to pending with corrected details and no old review', async () => {
      const { error } = await rejected.client.rpc('reapply_account', {
        new_full_name: ' Test Applicant Corrected ',
        new_program: 'BS Accountancy',
        new_year_level: 3,
      })
      expect(error).toBeNull()
      const profile = await readProfile(rejected.userId)
      expect(profile).toMatchObject({
        approval_status: 'pending',
        full_name: 'Test Applicant Corrected',
        program: 'BS Accountancy',
        year_level: 3,
        reviewed_by: null,
        reviewed_at: null,
        rejection_reason: null,
        is_admin: false,
      })
    })

    it('shows the reapplied account in the admin pending list', async () => {
      const { data, error } = await adminUser.client.rpc('pending_accounts')
      expect(error).toBeNull()
      expect(data?.some((account) => account.id === rejected.userId)).toBe(true)
    })

    it('refuses a second reapply while pending', async () => {
      const { error } = await rejected.client.rpc('reapply_account', {
        new_full_name: 'Test Applicant',
        new_program: 'BS Accountancy',
        new_year_level: 3,
      })
      expect(error?.message).toMatch(/Only a rejected account/)
    })

    it('stores no reason when the admin approves', async () => {
      const { error } = await adminUser.client.rpc('review_account', {
        target_profile_id: rejected.userId,
        decision: 'approved',
        reason: 'ignored on approval',
      })
      expect(error).toBeNull()
      const profile = await readProfile(rejected.userId)
      expect(profile.approval_status).toBe('approved')
      expect(profile.rejection_reason).toBeNull()
    })
  })

  describe('edit my profile', () => {
    it('lets an approved member change program and year only', async () => {
      const { error } = await member.client.rpc('update_my_profile', {
        new_program: 'BS Accountancy',
        new_year_level: 4,
      })
      expect(error).toBeNull()
      expect(await readProfile(member.userId)).toMatchObject({
        program: 'BS Accountancy',
        year_level: 4,
        full_name: 'Test Applicant',
        approval_status: 'approved',
        is_admin: false,
      })
    })

    it('refuses an out-of-range year level', async () => {
      const { error } = await member.client.rpc('update_my_profile', { new_program: 'BS Accountancy', new_year_level: 9 })
      expect(error).not.toBeNull()
      expect((await readProfile(member.userId)).year_level).toBe(4)
    })

    it('refuses the edit for a pending applicant', async () => {
      const { error } = await pending.client.rpc('update_my_profile', { new_program: 'BS Accountancy', new_year_level: 1 })
      expect(error?.message).toMatch(/Only an approved member/)
      expect((await readProfile(pending.userId)).program).toBe('BS Civil Engineering')
    })

    it('refuses direct updates of name, admin flag and status', async () => {
      for (const change of [{ full_name: 'Renamed' }, { is_admin: true }, { approval_status: 'pending' as const }]) {
        const { error } = await member.client.from('profiles').update(change).eq('id', member.userId)
        expect(error).not.toBeNull()
      }
      expect(await readProfile(member.userId)).toMatchObject({ full_name: 'Test Applicant', is_admin: false, approval_status: 'approved' })
    })
  })
})
