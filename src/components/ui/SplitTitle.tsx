/**
 * Two-part heading: the statement in heavy sans, the second thought in italic
 * serif. When the first part closes with punctuation the second gets its own line.
 */
export function SplitTitle({ parts }: { parts: string[] }) {
  const ownLine = /[.,?!]$/.test(parts[0]);
  return (
    <>
      {parts[0]} <em className={ownLine ? "block" : undefined}>{parts[1]}</em>
    </>
  );
}
