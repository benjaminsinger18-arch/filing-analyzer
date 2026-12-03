import { PIPELINE, STAGES } from '@/data/nuclear/pipeline'

/** One row per project: a four-step track lit up to the current stage, current step glowing. */
export function Pipeline() {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[720px] text-left">
        <thead className="text-xs text-(--muted)">
          <tr className="border-b border-(--line)">
            <th className="py-2 pr-4 font-medium">Project</th>
            {STAGES.map((s) => (
              <th key={s} className="py-2 font-medium">
                {s}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {PIPELINE.map((p) => {
            const at = STAGES.indexOf(p.stage)
            return (
              <tr key={p.project} className="border-b border-(--line) last:border-0">
                <td className="py-3 pr-4 align-top">
                  <div className="font-semibold">
                    {p.project}
                    {p.ticker && <span className="num ml-2 text-xs text-(--accent)">{p.ticker}</span>}
                  </div>
                  <div className="text-xs text-(--muted)">
                    {p.developer} · {p.design}
                  </div>
                  <div className="text-xs text-(--faint)">
                    {p.site} ·{' '}
                    <a className="underline underline-offset-2 hover:text-(--ink)" href={p.source} target="_blank" rel="noreferrer">
                      source
                    </a>
                  </div>
                </td>
                {STAGES.map((s, i) => {
                  const done = i < at
                  const current = i === at
                  return (
                    <td key={s} className="py-3 align-top">
                      <div className="flex items-center">
                        <span
                          className="size-3 shrink-0 rounded-full"
                          style={{
                            background: done || current ? 'var(--accent)' : 'transparent',
                            border: `1.5px solid ${done || current ? 'var(--accent)' : 'var(--line-strong)'}`,
                            boxShadow: current ? '0 0 12px 2px rgba(56,214,255,0.55)' : undefined,
                          }}
                          aria-hidden
                        />
                        {i < STAGES.length - 1 && <span className="h-px flex-1" style={{ background: done ? 'var(--accent)' : 'var(--line)' }} aria-hidden />}
                      </div>
                      {current && <div className="mt-1.5 pr-2 text-xs text-(--ink)">{p.when}</div>}
                      <span className="sr-only">{done ? 'done' : current ? `current stage, ${p.when}` : 'not yet'}</span>
                    </td>
                  )
                })}
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
