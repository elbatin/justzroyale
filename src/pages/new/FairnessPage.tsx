/**
 * Fairness paneli: server seed commitment, client seed, nonce ve
 * son turun seed reveal'ı.
 *
 * Doğrulama akışı: sha256(serverSeed) === commitment ve
 * HMAC-SHA256(serverSeed, clientSeed + ':' + nonce) tüm sonuçları üretir.
 */

import { useEffect, useState } from 'react'
import { sha256Hex } from '../../core/fair/rng'
import { Button, Panel, Tag } from '../../ui/components'
import { useUi } from '../../ui/context'
import { PageHeader } from '../../ui/Layout'
import { CheckIcon, ShieldIcon } from '../../ui/icons'

type VerifyState = 'idle' | 'checking' | 'match' | 'mismatch'

const VERIFY_LABEL: Record<VerifyState, string> = {
  idle: 'No revealed seed yet',
  checking: 'Checking commitment…',
  match: 'Commitment matches revealed seed',
  mismatch: 'MISMATCH — do not trust this round',
}

export function FairnessPage() {
  const {
    serverSeed,
    serverSeedHash,
    clientSeed,
    nonce,
    lastReveal,
    setClientSeed,
    revealAndRotate,
  } = useUi()

  const [draftSeed, setDraftSeed] = useState(clientSeed)
  const [verifyState, setVerifyState] = useState<VerifyState>('idle')

  useEffect(() => {
    setDraftSeed(clientSeed)
  }, [clientSeed])

  // Son reveal'ın commitment'a uyduğunu canlı doğrula.
  useEffect(() => {
    if (!lastReveal) {
      setVerifyState('idle')
      return
    }
    let cancelled = false
    setVerifyState('checking')
    void sha256Hex(lastReveal.serverSeed).then((hash) => {
      if (cancelled) return
      setVerifyState(hash === lastReveal.serverSeedHash ? 'match' : 'mismatch')
    })
    return () => {
      cancelled = true
    }
  }, [lastReveal])

  const seedChanged = draftSeed.trim() !== clientSeed && draftSeed.trim().length > 0

  return (
    <div className="u-enter">
      <PageHeader
        title="Fairness"
        eyebrow="Provably fair · HMAC-SHA256"
        actions={<Tag tone="accent">Verifiable</Tag>}
      />

      <div className="fair-grid">
        <Panel>
          <div className="seed-block">
            <span className="seed-label">Server seed commitment</span>
            <span className="seed-value">{serverSeedHash}</span>
            <p className="u-small u-muted" style={{ margin: 0 }}>
              Published before you play. The server seed itself stays hidden
              until you reveal it.
            </p>
          </div>

          <hr className="hairline" style={{ margin: '20px 0' }} />

          <div className="seed-block">
            <label className="seed-label" htmlFor="client-seed">
              Client seed
            </label>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <input
                id="client-seed"
                className="bet-input"
                style={{ flex: '1 1 220px', width: 'auto' }}
                value={draftSeed}
                onChange={(event) => setDraftSeed(event.target.value)}
                spellCheck={false}
                autoComplete="off"
              />
              <Button
                variant="outline"
                disabled={!seedChanged}
                onClick={() => setClientSeed(draftSeed)}
              >
                Save
              </Button>
            </div>
            <p className="u-small u-muted" style={{ margin: 0 }}>
              Yours to choose. It takes effect on the next round.
            </p>
          </div>

          <hr className="hairline" style={{ margin: '20px 0' }} />

          <div className="bet-line">
            <span>Next nonce</span>
            <strong>{nonce}</strong>
          </div>
          <div className="bet-line" style={{ marginTop: 8 }}>
            <span>Current commitment</span>
            <strong style={{ fontFamily: 'var(--font-mono)', fontSize: 12 }}>
              {serverSeedHash.slice(0, 16)}…
            </strong>
          </div>

          <div style={{ marginTop: 18 }}>
            <Button
              variant="outline"
              onClick={() =>
                void revealAndRotate({
                  game: 'Manual reveal',
                  serverSeed,
                  serverSeedHash,
                  clientSeed,
                  outcome: 'seed revealed by player',
                })
              }
            >
              Reveal & rotate seed
            </Button>
          </div>
        </Panel>

        <Panel>
          <h2 className="side-title" style={{ marginBottom: 14 }}>
            Last revealed round
          </h2>
          {lastReveal ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="verify-line">
                <ShieldIcon />
                <span className={verifyState === 'match' ? 'ok' : 'bad'}>
                  {VERIFY_LABEL[verifyState]}
                </span>
                {verifyState === 'match' ? <CheckIcon /> : null}
              </div>
              <div className="seed-block">
                <span className="seed-label">Game · outcome</span>
                <span>
                  {lastReveal.game} · {lastReveal.outcome}
                </span>
              </div>
              <div className="seed-block">
                <span className="seed-label">Server seed (revealed)</span>
                <span className="seed-value">{lastReveal.serverSeed}</span>
              </div>
              <div className="seed-block">
                <span className="seed-label">Commitment</span>
                <span className="seed-value">{lastReveal.serverSeedHash}</span>
              </div>
              <div className="seed-block">
                <span className="seed-label">Client seed · nonce</span>
                <span className="seed-value">
                  {lastReveal.clientSeed} · nonce {lastReveal.nonce}
                </span>
              </div>
            </div>
          ) : (
            <p className="u-muted u-small" style={{ margin: 0 }}>
              Nothing revealed yet. Reveal the current seed to inspect it.
            </p>
          )}
        </Panel>
      </div>

      <Panel className="fair-note" style={{ marginTop: 16 }}>
        <h2 className="side-title">How to verify</h2>
        <p style={{ margin: '8px 0 0' }}>
          Every random draw is HMAC-SHA256 of the server seed over the message{' '}
          <code>clientSeed:nonce</code>. The digest is read as big-endian
          uint32 values; integers use rejection sampling so there is no modulo
          bias. Check the commitment with <code>sha256(serverSeed)</code> and
          replay the round with the revealed seed. If the hash above does not
          match, the round is invalid.
        </p>
      </Panel>
    </div>
  )
}
