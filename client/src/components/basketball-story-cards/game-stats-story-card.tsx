import {
  formatDate,
  formatPct,
  formatStat,
  PlayerIdentity,
  StoryBrandHeader,
  StoryFrame,
  MadeAttempt,
  type BasketballStoryIdentity,
  type MaybeNumber,
  STORY_COLORS,
  resultTone,
} from "./shared";

const STORY_ORANGE = "#f97316";

export type GameStatsStoryData = BasketballStoryIdentity & {
  opponent?: string | null;
  teamScore?: MaybeNumber;
  opponentScore?: MaybeNumber;
  gameDate?: string | null;
  result?: string | null;
  points?: MaybeNumber;
  rebounds?: MaybeNumber;
  assists?: MaybeNumber;
  steals?: MaybeNumber;
  blocks?: MaybeNumber;
  fgMade?: MaybeNumber;
  fgAttempted?: MaybeNumber;
  threePtMade?: MaybeNumber;
  threePtAttempted?: MaybeNumber;
  ftMade?: MaybeNumber;
  ftAttempted?: MaybeNumber;
};

export function GameStatsStoryCard({ data }: { data: GameStatsStoryData }) {
  const C = STORY_COLORS;
  const hasScore = data.teamScore != null || data.opponentScore != null;
  const shots = [
    { label: "Field goals", tag: "FG", made: data.fgMade, attempted: data.fgAttempted },
    { label: "Three pointers", tag: "3PT", made: data.threePtMade, attempted: data.threePtAttempted },
    { label: "Free throws", tag: "FT", made: data.ftMade, attempted: data.ftAttempted },
  ];

  return (
    <StoryFrame type="GAME">
      <StoryBrandHeader label="Game day" tone="game" />
      <PlayerIdentity identity={data} />

      <section style={{
        position: "relative",
        zIndex: 1,
        flex: "1 1 260px",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        padding: "24px 30px",
        background: "#171714",
        color: "#ffffff",
      }}>
        <div style={{ color: "rgba(255,255,255,0.78)", fontSize: 34, fontWeight: 850, letterSpacing: "0.12em", textTransform: "uppercase" }}>
          {data.opponent?.trim() ? `vs ${data.opponent.trim()}` : "Opponent not recorded"}
        </div>
        {hasScore ? <div style={{ display: "flex", alignItems: "center", justifyContent: "flex-start", gap: 30, marginTop: 16 }}>
          <div style={{ textAlign: "left" }}>
            <div style={{
              color: STORY_ORANGE,
              fontFamily: "'Arial Narrow', 'Franklin Gothic Medium', Impact, sans-serif",
              fontSize: 91,
              lineHeight: 0.85,
              fontWeight: 950,
              letterSpacing: "-0.04em",
            }}>{formatStat(data.teamScore, 0)}</div>
            <div style={{ marginTop: 8, color: "rgba(255,255,255,0.68)", fontSize: 26, fontWeight: 900, letterSpacing: "0.15em", textTransform: "uppercase" }}>Your team</div>
          </div>
          <div style={{ color: "rgba(255,255,255,0.45)", fontSize: 31, fontWeight: 500 }}>—</div>
          <div style={{ textAlign: "left" }}>
            <div style={{
              color: "#ffffff",
              fontFamily: "'Arial Narrow', 'Franklin Gothic Medium', Impact, sans-serif",
              fontSize: 91,
              lineHeight: 0.85,
              fontWeight: 950,
              letterSpacing: "-0.04em",
            }}>{formatStat(data.opponentScore, 0)}</div>
            <div style={{ marginTop: 8, color: "rgba(255,255,255,0.68)", fontSize: 26, fontWeight: 900, letterSpacing: "0.15em", textTransform: "uppercase" }}>Opponent</div>
          </div>
        </div> : <div style={{
          marginTop: 18,
          color: "rgba(255,255,255,0.68)",
          fontSize: 32,
          fontWeight: 800,
          letterSpacing: "0.13em",
          textTransform: "uppercase",
        }}>Score not recorded</div>}
        <div style={{ display: "flex", alignItems: "center", gap: 15, marginTop: 17, paddingTop: 13, borderTop: "1px solid rgba(255,255,255,0.34)" }}>
          {data.result?.trim() && <span style={{
            color: resultTone(data.result),
            fontSize: 26,
            fontWeight: 950,
            letterSpacing: "0.14em",
            textTransform: "uppercase",
          }}>{data.result.trim()}</span>}
          <span style={{ color: "rgba(255,255,255,0.7)", fontSize: 28, fontWeight: 750 }}>{formatDate(data.gameDate)}</span>
        </div>
      </section>

      <section style={{
        position: "relative",
        zIndex: 1,
        flex: "1 1 302px",
        display: "grid",
        gridTemplateColumns: "0.85fr 1.15fr",
        borderTop: "3px solid #171714",
        borderBottom: "1px solid rgba(23,23,20,0.35)",
        background: "#ffffff",
      }}>
        <div style={{ padding: "20px 24px", display: "flex", flexDirection: "column", justifyContent: "center" }}>
          <div style={{ color: C.ink, fontSize: 30, fontWeight: 950, letterSpacing: "0.2em", textTransform: "uppercase" }}>Points</div>
          <div style={{
            marginTop: 10,
            color: STORY_ORANGE,
            fontFamily: "'Arial Narrow', 'Franklin Gothic Medium', Impact, sans-serif",
            fontSize: 142,
            lineHeight: 0.78,
            fontWeight: 950,
            letterSpacing: "-0.06em",
          }}>{formatStat(data.points, 0)}</div>
        </div>
        <div style={{
          display: "grid",
          gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
          gridTemplateRows: "repeat(2, minmax(0, 1fr))",
          alignContent: "center",
          padding: "14px 18px",
          borderLeft: "2px solid #171714",
        }}>
          {[
            { label: "Rebounds", value: data.rebounds },
            { label: "Assists", value: data.assists },
            { label: "Steals", value: data.steals },
            { label: "Blocks", value: data.blocks },
          ].map((item, index) => <div key={item.label} style={{
            minWidth: 0,
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            padding: "11px 16px",
            borderRight: index % 2 === 0 ? "1px solid rgba(23,23,20,0.32)" : "none",
            borderBottom: index < 2 ? "1px solid rgba(23,23,20,0.32)" : "none",
          }}>
            <span style={{ color: C.quiet, fontSize: 25, fontWeight: 850, letterSpacing: "0.1em", textTransform: "uppercase" }}>{item.label}</span>
            <span style={{ marginTop: 5, color: C.ink, fontFamily: "'Arial Narrow', 'Franklin Gothic Medium', Impact, sans-serif", fontSize: 55, lineHeight: 0.9, fontWeight: 950 }}>{formatStat(item.value, 0)}</span>
          </div>)}
        </div>
      </section>

      <section style={{ position: "relative", zIndex: 1, flex: "1 1 272px", minHeight: 0, padding: "16px 12px 5px", borderTop: "3px solid #171714", display: "flex", flexDirection: "column" }}>
        <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 16, marginBottom: 6 }}>
          <span style={{ color: C.ink, fontSize: 34, fontWeight: 950, letterSpacing: "0.14em", textTransform: "uppercase" }}>Shooting performance</span>
          <span style={{ color: C.quiet, fontSize: 24, fontWeight: 850, letterSpacing: "0.1em", textTransform: "uppercase" }}>Made / attempted</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
          {shots.map((shot, index) => (
            <div key={shot.label} style={{
              flex: "1 1 0",
              display: "grid",
              gridTemplateColumns: "76px minmax(0, 1fr) 125px 125px",
              alignItems: "center",
              gap: 13,
              borderBottom: index < shots.length - 1 ? "1px solid rgba(23,23,20,0.35)" : "none",
            }}>
               <span style={{ color: STORY_ORANGE, fontSize: 31, fontWeight: 950, letterSpacing: "0.08em" }}>{shot.tag}</span>
               <span style={{ color: C.secondary, fontSize: 33, fontWeight: 750 }}>{shot.label}</span>
               <span style={{ color: C.ink, fontSize: 34, fontWeight: 850, textAlign: "right" }}>
                <MadeAttempt made={shot.made} attempted={shot.attempted} />
              </span>
               <span style={{ color: index === 0 ? STORY_ORANGE : C.ink, fontSize: 35, fontWeight: 900, textAlign: "right" }}>
                {formatPct(null, shot.made, shot.attempted)}
              </span>
            </div>
          ))}
        </div>
      </section>

    </StoryFrame>
  );
}

