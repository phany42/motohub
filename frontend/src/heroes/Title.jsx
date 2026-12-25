// A headline whose letters start narrow and open out to full width, one after another, like an
// engine picking up. Changing `rev` runs a pulse through them. Lines are fixed, so the words
// never wrap differently halfway through.
export function Title({ lines, rev = 0 }) {
  let at = 0;
  return (
    <h1 className="wide-title" data-rev={rev ? (rev % 2 ? "a" : "b") : undefined}>
      <span className="hidden-text">{lines.join(" ")}</span>
      {lines.map((line) => (
        <span key={line} className="wide-line" aria-hidden="true">
          {[...line].map((letter, index) => <span key={index} style={{ "--i": at++ }}>{letter === " " ? "\u00a0" : letter}</span>)}
        </span>
      ))}
    </h1>
  );
}
