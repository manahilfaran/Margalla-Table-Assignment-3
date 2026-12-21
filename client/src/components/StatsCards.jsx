// Overview numbers from GET /api/dishes/summary
export default function StatsCards({ summary, loading }) {
  const show = (n) => (loading || !summary ? '–' : n);
  const cards = [
    { label: 'Dishes on menu', value: show(summary?.total), warn: false },
    { label: 'Need review (over 30 days)', value: show(summary?.needsReview), warn: summary?.needsReview > 0 },
    { label: 'With cross-contact notes', value: show(summary?.withNotes), warn: false },
    { label: 'Allergen-free dishes', value: show(summary?.allergenFree), warn: false },
  ];
  return (
    <section id="overview" aria-labelledby="ov-h">
      <h2 id="ov-h" className="sr">Overview</h2>
      <div className="stats">
        {cards.map((c) => (
          <article key={c.label} className={`stat${c.warn ? ' warn' : ''}`}>
            <p className="num">{c.value}</p>
            <p>{c.label}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
