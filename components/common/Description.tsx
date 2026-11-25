// Render the poster's plain-text description: blank lines separate blocks,
// and a block whose lines all start with "- " or "* " becomes a real list.
export default function Description({ text }: { text: string }) {
  const blocks = text.split(/\n\s*\n/).map(b => b.trim()).filter(Boolean)
  return (
    <div className="prose">
      {blocks.map((block, i) => {
        const lines = block.split('\n').map(l => l.trim())
        const bullet = /^[-*•]\s+/
        const listStart = lines.findIndex(l => bullet.test(l))
        if (listStart === -1) return <p key={i}>{lines.join(' ')}</p>
        const lead = lines.slice(0, listStart)
        const items = lines.slice(listStart).filter(l => bullet.test(l)).map(l => l.replace(bullet, ''))
        return (
          <div key={i}>
            {lead.length > 0 && <p>{lead.join(' ')}</p>}
            <ul>{items.map((it, j) => <li key={j}>{it}</li>)}</ul>
          </div>
        )
      })}
    </div>
  )
}
