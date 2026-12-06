import { useEffect, useState } from 'react'
import { fetchPendingAccounts, reviewAccount } from '../lib/accounts'
import { formatManilaDateTime } from '../lib/format'
import type { PendingAccount } from '../types/database'
import { CheckIcon, ClockIcon, XIcon } from 'lucide-react'
import { EmptyState, ErrorNotice, Loading, Outcome, PageHeader } from '../components/ui'
import { initials } from '../lib/initials'
import { Avatar, AvatarFallback } from '../components/ui/avatar'
import { Badge } from '../components/ui/badge'
import { Button } from '../components/ui/button'
import { useConfirm } from '../components/use-confirm'

type Decision = 'approved' | 'rejected'

export default function AdminApprovalsPage() {
  const [accounts, setAccounts] = useState<PendingAccount[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [actionMessage, setActionMessage] = useState('')
  const [actionError, setActionError] = useState('')
  const [busyAccountId, setBusyAccountId] = useState<string | null>(null)
  const [confirm, dialog] = useConfirm()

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
    const ok = await confirm({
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
      await reviewAccount(account.id, decision)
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

  return (
    <section className="mx-auto max-w-4xl">
      {dialog}
      <PageHeader title="Account approvals">
        Approve an applicant only after confirming in person that they are a current UC Main Campus student and that
        the name and program below match. Do not collect or keep student ID photos or student numbers. Your name and
        the time are recorded with each decision.
      </PageHeader>

      {actionMessage && <Outcome outcome={{ ok: true, message: actionMessage }} />}
      {actionError && <ErrorNotice>{actionError}</ErrorNotice>}

      {loading && <Loading>Loading pending accounts…</Loading>}
      {loadError && <ErrorNotice>{loadError}</ErrorNotice>}
      {!loading && !loadError && accounts.length === 0 && (
        <EmptyState title="No accounts are waiting for approval.">New registrations show up here until an admin reviews them.</EmptyState>
      )}

      {accounts.length > 0 && (
        <>
          <p className="mb-3 text-sm text-muted-foreground">
            {accounts.length} {accounts.length === 1 ? 'account is' : 'accounts are'} waiting, oldest first.
          </p>
          <ul className="grid gap-4">
            {accounts.map((account) => (
              <li key={account.id} className="rounded-xl border bg-card p-4 shadow-sm sm:p-5">
                <div className="flex flex-wrap items-start gap-3">
                  <Avatar className="size-10">
                    <AvatarFallback className="bg-secondary text-sm font-medium">{initials(account.full_name)}</AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1">
                    <h2 className="font-semibold break-words">{account.full_name}</h2>
                    <p className="text-sm break-all text-muted-foreground">{account.email}</p>
                  </div>
                  <Badge variant="outline" className="border-amber-300 bg-amber-50 text-amber-900">
                    <ClockIcon /> Pending
                  </Badge>
                </div>
                <dl className="mt-3 grid gap-x-6 gap-y-1 text-sm sm:grid-cols-[auto_minmax(0,1fr)]">
                  <dt className="text-muted-foreground">Program and year</dt>
                  <dd>
                    {account.program}, year {account.year_level}
                  </dd>
                  <dt className="text-muted-foreground">Registered</dt>
                  <dd>{formatManilaDateTime(account.created_at)}</dd>
                </dl>
                <div className="mt-4 flex flex-wrap gap-2 border-t pt-4">
                  <Button type="button" disabled={busyAccountId !== null} onClick={() => handleDecision(account, 'approved')}>
                    <CheckIcon />
                    {busyAccountId === account.id ? 'Saving…' : 'Approve'}
                    <span className="sr-only"> {account.full_name}</span>
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    className="border-destructive/40 text-destructive hover:bg-destructive/5 hover:text-destructive"
                    disabled={busyAccountId !== null}
                    onClick={() => handleDecision(account, 'rejected')}
                  >
                    <XIcon />
                    Reject<span className="sr-only"> {account.full_name}</span>
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  )
}
