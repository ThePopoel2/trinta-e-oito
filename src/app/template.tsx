/** Remounts per navigation, giving every page a quick state-change reveal. */
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="page-enter">{children}</div>;
}
