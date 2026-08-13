export default function MatchBadge({ score }: { score: number }) {
  const color =
    score >= 80
      ? "bg-success/15 text-success"
      : score >= 60
        ? "bg-accent/15 text-accent"
        : score >= 40
          ? "bg-warning/15 text-warning"
          : "bg-danger/15 text-danger";

  return (
    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${color}`}>
      {score}%
    </span>
  );
}
