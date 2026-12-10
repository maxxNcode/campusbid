import { useEffect, useState } from 'react'
import { fetchPendingAccounts, reviewAccount } from '../lib/accounts'
import { formatManilaDateTime } from '../lib/format'
import type { PendingAccount } from '../types/database'
import { CheckIcon, CircleNotchIcon, ShieldCheckIcon, UserCheckIcon, UsersIcon, XIcon } from '@phosphor-icons/react'

import { cn } from '@/lib/utils'
import { EmptyState, ErrorNotice, Loading, Outcome, PageHeader, StatusPill } from '../components/ui'
import { initials } from '../lib/initials'
import { Avatar, AvatarFallback } from '../components/ui/avatar'
import { Button } from '../components/ui/button'
import { useConfirm } from '../components/use-confirm'
import RejectReasonDialog from '../components/RejectReasonDialog'

type Decision = 'approved' | 'rejected'

export default function AdminApprovalsPage() {
  const [accounts, setAccounts] = useState<PendingAccount[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [actionMessage, setActionMessage] = useState('')
  const [actionError, setActionError] = useState('')
  const [busyAccountId, setBusyAccountId] = useState<string | null>(null)
  const [confirm, dialog] = useConfirm()
  const [rejecting, setRejecting] = useState<{ account: PendingAccount; resolve: (reason: string | null) => void } | null>(null)

  // Opens the reason dialog and waits for the admin's reason (null if they go back).
  function askReason(account: PendingAccount) {
    return new Promise<string | null>((resolve) => setRejecting({ account, resolve }))
  }

  useEffect(() => {
    let cancelled = false
    fetchPendingAccounts()
      .then((pendingAccounts) => {
        if (!cancelled) setAccounts(pendingAccounts)
      })
      .catch(() => {
        if (!cancelled) setLoadError('Could not load pending accounts. Check your connection and reload.')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  async function handleDecision(account: PendingAccount, decision: Decision) {
    const approve = decision === 'approved'
    let reason: string | undefined
    if (!approve) {
      const given = await askReason(account)
      if (!given) return
      reason = given
    }
    const ok = !approve || await confirm({
      title: approve ? `Approve ${account.full_name}?` : `Reject ${account.full_name}?`,
      body: (
        <p>
          {account.email}, {account.program}, year {account.year_level}.{' '}
          {approve
            ? 'They can buy and sell on CampusBid straight away.'
            : 'They cannot use CampusBid with this account.'}
        </p>
      ),
      confirmLabel: approve ? 'Approve' : 'Reject',
      danger: !approve,
    })
    if (!ok) return

    setBusyAccountId(account.id)
    setActionMessage('')
    setActionError('')
    let saved = ''
    let failed = ''
    try {
      await reviewAccount(account.id, decision, reason)
      saved = `${account.full_name} was ${decision === 'approved' ? 'approved' : 'rejected'}.`
    } catch (error) {
      failed =
        error instanceof Error && /already been reviewed/.test(error.message)
          ? `${account.full_name} was already reviewed by another admin.`
          : `Could not save the decision for ${account.full_name}. Try again.`
    }
    // Reload so a reviewed account disappears, including one reviewed elsewhere,
    // and only then show the message, so the list and the message agree.
    try {
      setAccounts(await fetchPendingAccounts())
    } catch {
      setLoadError('Could not reload pending accounts. Reload the page.')
    }
    setActionMessage(saved)
    setActionError(failed)
    setBusyAccountId(null)
  }

  const actions = (account: PendingAccount, full = false) => (
    <div className={cn('flex gap-2', full ? 'w-full' : 'justify-end')}>
      <Button
        type="button"
        size="sm"
        className={cn('rounded-full', full && 'h-10 flex-1')}
        disabled={busyAccountId !== null}
        onClick={() => handleDecision(account, 'approved')}
      >
        {busyAccountId === account.id ? <CircleNotchIcon className="animate-spin" aria-hidden="true" /> : <CheckIcon />}
        {busyAccountId === account.id ? 'Saving…' : 'Approve'}
        <span className="sr-only"> {account.full_name}</span>
      </Button>
      <Button
        type="button"
        size="sm"
        variant="outline"
        className={cn('rounded-full border-destructive/40 text-destructive hover:bg-destructive/5 hover:text-destructive', full && 'h-10 flex-1')}
        disabled={busyAccountId !== null}
        onClick={() => handleDecision(account, 'rejected')}
      >
        <XIcon />
        Reject<span className="sr-only"> {account.full_name}</span>
      </Button>
    </div>
  )

  const person = (account: PendingAccount) => (
    <div className="flex min-w-0 items-center gap-3">
      <Avatar className="size-10">
        <AvatarFallback className="bg-brand-soft text-sm font-semibold text-brand-ink">{initials(account.full_name)}</AvatarFallback>
      </Avatar>
      <div className="min-w-0">
        <p className="font-semibold break-words">{account.full_name}</p>
        <p className="text-sm break-all text-muted-foreground">{account.email}</p>
      </div>
    </div>
  )

  return (
    <section className="w-full">
      {dialog}
      {rejecting && (
        <RejectReasonDialog
          name={rejecting.account.full_name}
          details={`${rejecting.account.email}, ${rejecting.account.program}, year ${rejecting.account.year_level}.`}
          onClose={(reason) => {
            rejecting.resolve(reason)
            setRejecting(null)
          }}
        />
      )}
      <PageHeader title="Account approvals" icon={ShieldCheckIcon}>
        Approve an applicant only after confirming in person that they are a current UC Main Campus student and that
        the name and program below match. Do not collect or keep student ID photos or student numbers. Your name and
        the time are recorded with each decision.
      </PageHeader>

      {actionMessage && <Outcome outcome={{ ok: true, message: actionMessage }} />}
      {actionError && <ErrorNotice>{actionError}</ErrorNotice>}

      {loading && <Loading variant="list">Loading pending accounts…</Loading>}
      {loadError && <ErrorNotice>{loadError}</ErrorNotice>}
      {!loading && !loadError && accounts.length === 0 && (
        <EmptyState icon={UserCheckIcon} title="No accounts are waiting for approval.">
          New registrations show up here until an admin reviews them.
        </EmptyState>
      )}

      {accounts.length > 0 && (
        <div className="surface overflow-hidden rounded-2xl">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-cream/60 px-4 py-3 sm:px-5">
            <h2 className="flex items-center gap-2 font-semibold">
              <UsersIcon className="size-4 text-brand" aria-hidden="true" />
              Waiting for review
              <span className="rounded-full bg-spark-ink px-2 py-0.5 text-xs font-semibold text-white tabular-nums">{accounts.length}</span>
            </h2>
            <p className="text-sm text-muted-foreground">Oldest first</p>
          </div>

          <table className="hidden w-full text-sm md:table">
            <caption className="sr-only">Accounts waiting for approval, oldest first</caption>
            <thead>
              <tr className="border-b text-left text-xs font-medium text-muted-foreground">
                <th scope="col" className="px-5 py-2.5 font-medium">Applicant</th>
                <th scope="col" className="px-3 py-2.5 font-medium">Program and year</th>
                <th scope="col" className="px-3 py-2.5 font-medium">Registered</th>
                <th scope="col" className="px-3 py-2.5 font-medium">Status</th>
                <th scope="col" className="px-5 py-2.5 text-right font-medium">Decision</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {accounts.map((account) => (
                <tr key={account.id} className="align-middle transition-colors hover:bg-background">
                  <td className="max-w-[280px] px-5 py-4">{person(account)}</td>
                  <td className="px-3 py-4">
                    {account.program}
                    <span className="block text-muted-foreground">Year {account.year_level}</span>
                  </td>
                  <td className="px-3 py-4 whitespace-nowrap text-muted-foreground">{formatManilaDateTime(account.created_at)}</td>
                  <td className="px-3 py-4">
                    <StatusPill tone="amber">Pending</StatusPill>
                  </td>
                  <td className="px-5 py-4">{actions(account)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <ul className="divide-y md:hidden">
            {accounts.map((account) => (
              <li key={account.id} className="p-4">
                <div className="flex items-start justify-between gap-2">
                  {person(account)}
                  <StatusPill tone="amber" className="shrink-0">Pending</StatusPill>
                </div>
                <dl className="mt-3 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1 rounded-lg bg-background p-3 text-sm">
                  <dt className="text-muted-foreground">Program</dt>
                  <dd className="break-words">
                    {account.program}, year {account.year_level}
                  </dd>
                  <dt className="text-muted-foreground">Registered</dt>
                  <dd>{formatManilaDateTime(account.created_at)}</dd>
                </dl>
                <div className="mt-3">{actions(account, true)}</div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}
