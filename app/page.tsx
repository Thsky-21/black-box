// Placeholder home page; replaced by the lobby (team name entry) in step 4.
export default function Home() {
  return (
    <main className="bb-main" style={{ textAlign: "center" }}>
      <p style={{ fontSize: 11, fontWeight: 600, letterSpacing: 2, textTransform: "uppercase", color: "var(--purple-light)" }}>
        Scaffold ready
      </p>
      <h1 style={{ fontSize: 30, fontWeight: 700, margin: "8px 0" }}>
        Black<span style={{ color: "var(--purple)" }}>Box</span>
      </h1>
      <p style={{ color: "var(--muted)", maxWidth: 600, margin: "0 auto", lineHeight: 1.6 }}>
        The lobby, checkpoints and leaderboard are coming next.
      </p>
    </main>
  );
}
