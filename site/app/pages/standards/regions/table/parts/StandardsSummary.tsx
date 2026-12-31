import { Typography } from "../../../../../components/ui/typography.tsx";

export interface StandardsSummaryProps {
  readonly met: number;
  readonly total: number;
  readonly source: string;
  readonly sourceHref: string;
}

export default function StandardsSummary({
  met,
  total,
  source,
  sourceHref,
}: StandardsSummaryProps) {
  return (
    <div className="flex flex-col gap-2">
      <Typography variant="h3" as="h2">
        The framework standards Rex 0.2 is held to
      </Typography>
      <Typography variant="lead" data-site-standards-count={`${met}/${total}`}>
        {met} of {total} standards met
      </Typography>
      <Typography variant="muted">
        Met means Rex meets the full requirement. Partial means it meets part of it. Read the{" "}
        <a href={sourceHref} rel="noopener" className="underline underline-offset-4">
          <code>{source}</code>
        </a>{" "}
        catalog.
      </Typography>
    </div>
  );
}
