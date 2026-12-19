import {
  formatPct,
  formatStat,
  PlayerIdentity,
  StoryBrandHeader,
  StoryFrame,
  MadeAttempt,
  type BasketballStoryIdentity,
  type MaybeNumber,
  STORY_COLORS,
} from "./shared";
import { fitStoryFontSize } from "./story-layout";

const STORY_ORANGE = "#f97316";

export type SeasonStatsStoryData = BasketballStoryIdentity & {
  seasonName?: string | null;
  seasonYear?: string | number | null;
  gamesPlayed?: MaybeNumber;
  wins?: MaybeNumber;
  losses?: MaybeNumber;
  record?: string | null;
  ppg?: MaybeNumber;
  rpg?: MaybeNumber;
  apg?: MaybeNumber;
  spg?: MaybeNumber;
  bpg?: MaybeNumber;
  fgPct?: MaybeNumber;
  threePct?: MaybeNumber;
  ftPct?: MaybeNumber;
  totalFgM?: MaybeNumber;
  totalFgA?: MaybeNumber;
  total3PM?: MaybeNumber;
  total3PA?: MaybeNumber;
  totalFtM?: MaybeNumber;
  totalFtA?: MaybeNumber;
  totalPts?: MaybeNumber;
  totalReb?: MaybeNumber;
  totalAst?: MaybeNumber;
  totalStl?: MaybeNumber;
  totalBlk?: MaybeNumber;
  topGame?: {
    points?: MaybeNumber;
    rebounds?: MaybeNumber;
    assists?: MaybeNumber;
    steals?: MaybeNumber;
    blocks?: MaybeNumber;
    date?: string | null;
    opponent?: string | null;
    result?: string | null;
  } | null;
};

export function SeasonStatsStoryCard({ data }: { data: SeasonStatsStoryData }) {
  const C = STORY_COLORS;
  const seasonHeading = [data.seasonName?.trim(), data.seasonYear != null ? String(data.seasonYear).trim() : null]
    .filter(Boolean)
    .join(" · ") || "SEASON NOT RECORDED";
  const seasonTotals = [
    { label: "Points", value: data.totalPts },
    { label: "Rebounds", value: data.totalReb },
    { label: "Assists", value: data.totalAst },
    { label: "Steals", value: data.totalStl },
    { label: "Blocks", value: data.totalBlk },
  ];
  const shooting = [
    { label: "FG%", pct: data.fgPct, made: data.totalFgM, attempted: data.totalFgA },
    { label: "3PT%", pct: data.threePct, made: data.total3PM, attempted: data.total3PA },
    { label: "FT%", pct: data.ftPct, made: data.totalFtM, attempted: data.totalFtA },
  ];
  const record = data.record?.trim() || (
    data.wins != null || data.losses != null
      ? `${formatStat(data.wins, 0)}–${formatStat(data.losses, 0)}`
      : "—"
  );

  return (
    <StoryFrame type="SEASON">
      <StoryBrandHeader label="Season in review" tone="season" />
      <PlayerIdentity identity={data} />

      <section style={{
        position: "relative",
        zIndex: 1,
        flex: "1.15 1 280px",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: "17px 20px 0",
        borderTop: "3px solid #171714",
      }}>
        <div>
          <div style={{ color: STORY_ORANGE, fontSize: 29, fontWeight: 900, letterSpacing: "0.19em", textTransform: "uppercase" }}>Selected season</div>
          <div style={{
            marginTop: 12,
            fontFamily: "'Arial Narrow', 'Franklin Gothic Medium', Impact, sans-serif",
            color: C.ink,
            fontSize: seasonHeading.length > 27 ? 50 : 66,
            lineHeight: 0.95,
            fontWeight: 950,
            letterSpacing: "-0.035em",
            textTransform: "uppercase",
            overflowWrap: "anywhere",
          }}>{seasonHeading}</div>
        </div>

        <div style={{
          display: "grid",
          gridTemplateColumns: "1fr 0.72fr",
          alignItems: "center",
          margin: "16px -20px 0",
          padding: "20px 24px",
          background: "#171714",
          color: "#ffffff",
        }}>
          <div style={{ paddingRight: 20 }}>
            <div style={{ color: "rgba(255,255,255,0.7)", fontSize: 25, fontWeight: 900, letterSpacing: "0.15em", textTransform: "uppercase" }}>Team record</div>
            <div style={{
              marginTop: 5,
              color: "#ffffff",
              fontFamily: "'Arial Narrow', 'Franklin Gothic Medium', Impact, sans-serif",
              fontSize: fitStoryFontSize(record, 460, 42, 24, 0.58),
              lineHeight: 0.98,
              fontWeight: 950,
              whiteSpace: "nowrap",
            }}>{record}</div>
          </div>
          <div style={{ textAlign: "right", borderLeft: "1px solid rgba(255,255,255,0.35)", paddingLeft: 20 }}>
            <div style={{ color: "rgba(255,255,255,0.7)", fontSize: 24, fontWeight: 900, letterSpacing: "0.13em", textTransform: "uppercase" }}>Games played</div>
            <div style={{
              marginTop: 5,
              color: STORY_ORANGE,
              fontFamily: "'Arial Narrow', 'Franklin Gothic Medium', Impact, sans-serif",
              fontSize: 49,
              lineHeight: 0.98,
              fontWeight: 950,
            }}>{formatStat(data.gamesPlayed, 0)}</div>
          </div>
        </div>
      </section>

      <section style={{ position: "relative", zIndex: 1, flex: "1 1 210px", minHeight: 0, padding: "15px 12px 8px", borderTop: "3px solid #171714", display: "flex", flexDirection: "column" }}>
        <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 16, marginBottom: 8 }}>
          <span style={{ color: C.ink, fontSize: 34, fontWeight: 950, letterSpacing: "0.14em", textTransform: "uppercase" }}>Per-game averages</span>
          <span style={{ color: C.quiet, fontSize: 24, fontWeight: 850, letterSpacing: "0.1em", textTransform: "uppercase" }}>Average line</span>
        </div>
        <div style={{ flex: 1, display: "grid", gridTemplateColumns: "repeat(5, minmax(0, 1fr))", alignItems: "center" }}>
          {[
            { label: "PPG", value: data.ppg },
            { label: "RPG", value: data.rpg },
            { label: "APG", value: data.apg },
            { label: "SPG", value: data.spg },
            { label: "BPG", value: data.bpg },
          ].map((item, index) => <div key={item.label} style={{ minWidth: 0, padding: "7px 15px", borderRight: index < 4 ? "1px solid rgba(23,23,20,0.32)" : "none" }}>
            <div style={{ color: C.quiet, fontSize: 25, fontWeight: 900, letterSpacing: "0.1em" }}>{item.label}</div>
            <div style={{ marginTop: 7, color: index === 0 ? STORY_ORANGE : C.ink, fontFamily: "'Arial Narrow', 'Franklin Gothic Medium', Impact, sans-serif", fontSize: 51, lineHeight: 0.9, fontWeight: 950, whiteSpace: "nowrap" }}>{formatStat(item.value)}</div>
          </div>)}
        </div>
      </section>

      <section style={{ position: "relative", zIndex: 1, flex: "1 1 195px", minHeight: 0, padding: "15px 12px 8px", borderTop: "3px solid #171714", display: "flex", flexDirection: "column" }}>
        <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 16, marginBottom: 8 }}>
          <span style={{ color: C.ink, fontSize: 34, fontWeight: 950, letterSpacing: "0.14em", textTransform: "uppercase" }}>Season totals</span>
          <span style={{ color: STORY_ORANGE, fontSize: 24, fontWeight: 850, letterSpacing: "0.1em", textTransform: "uppercase" }}>Full season</span>
        </div>
        <div style={{ flex: 1, display: "grid", gridTemplateColumns: "repeat(5, minmax(0, 1fr))", alignItems: "center", borderBottom: "1px solid rgba(23,23,20,0.32)" }}>
          {seasonTotals.map((item, index) => <div key={item.label} style={{ minWidth: 0, padding: "7px 15px", borderRight: index < seasonTotals.length - 1 ? "1px solid rgba(23,23,20,0.32)" : "none" }}>
            <div style={{ color: C.quiet, fontSize: 24, fontWeight: 850, letterSpacing: "0.08em", textTransform: "uppercase" }}>{item.label}</div>
            <div style={{ marginTop: 7, color: index === 0 ? STORY_ORANGE : C.ink, fontFamily: "'Arial Narrow', 'Franklin Gothic Medium', Impact, sans-serif", fontSize: 48, lineHeight: 0.9, fontWeight: 950, whiteSpace: "nowrap" }}>{formatStat(item.value, 0)}</div>
          </div>)}
        </div>
      </section>

      <section style={{ position: "relative", zIndex: 1, flex: "1 1 257px", minHeight: 0, padding: "15px 12px 5px", borderTop: "3px solid #171714", display: "flex", flexDirection: "column" }}>
        <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 16, marginBottom: 6 }}>
          <span style={{ color: C.ink, fontSize: 34, fontWeight: 950, letterSpacing: "0.14em", textTransform: "uppercase" }}>Shooting splits</span>
          <span style={{ color: C.quiet, fontSize: 24, fontWeight: 850, letterSpacing: "0.1em", textTransform: "uppercase" }}>Made / attempted</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
        {shooting.map((item, index) => (
          <div key={item.label} style={{
              flex: "1 1 0",
            display: "grid",
            gridTemplateColumns: "82px minmax(0, 1fr) 130px",
            alignItems: "center",
            gap: 12,
              borderBottom: index < shooting.length - 1 ? "1px solid rgba(23,23,20,0.35)" : "none",
          }}>
            <span style={{ color: C.ink, fontSize: 32, fontWeight: 950 }}>{item.label}</span>
            <div style={{ minWidth: 0, display: "flex", flexDirection: "column", justifyContent: "center", gap: 8 }}>
              <span style={{ color: C.secondary, fontSize: 30, fontWeight: 750 }}>
                <MadeAttempt made={item.made} attempted={item.attempted} />
              </span>
              <div style={{ width: "100%", height: 5, background: "rgba(23,23,20,0.14)", overflow: "hidden" }}>
                {item.pct != null && <div style={{ width: `${Math.max(0, Math.min(100, Number(item.pct)))}%`, height: "100%", background: STORY_ORANGE }} />}
              </div>
            </div>
            <div style={{ textAlign: "right" }}>
              <div style={{ color: C.ink, fontSize: 38, fontWeight: 900 }}>{formatPct(item.pct, item.made, item.attempted)}</div>
            </div>
          </div>
        ))}
        </div>
      </section>

      {data.topGame && <section style={{ position: "relative", zIndex: 1, flex: "1 1 194px", minHeight: 0, padding: "20px 26px", background: "#171714", color: "#ffffff", display: "flex", flexDirection: "column", justifyContent: "center" }}>
        <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 16, paddingBottom: 12, borderBottom: "1px solid rgba(255,255,255,0.4)" }}>
          <span style={{ color: "#ffffff", fontSize: 31, fontWeight: 950, letterSpacing: "0.15em", textTransform: "uppercase" }}>Top game</span>
          <span style={{ color: "rgba(255,255,255,0.7)", fontSize: 25, fontWeight: 750 }}>{data.topGame.date || ""}</span>
        </div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 20, paddingTop: 14 }}>
          <div style={{ minWidth: 0 }}>
            <div style={{ color: "#ffffff", fontSize: 41, lineHeight: 1.1, fontWeight: 900 }}>
              {data.topGame.opponent?.trim() ? `vs ${data.topGame.opponent.trim()}` : "Opponent not recorded"}
            </div>
            {data.topGame.result && <div style={{
              marginTop: 7,
              color: STORY_ORANGE,
              fontSize: 29,
              fontWeight: 900,
              letterSpacing: "0.14em",
              textTransform: "uppercase",
            }}>{data.topGame.result}</div>}
          </div>
          <div style={{ display: "flex", gap: 24, flexShrink: 0 }}>
            {[
              { label: "PTS", value: data.topGame.points },
              { label: "REB", value: data.topGame.rebounds },
              { label: "AST", value: data.topGame.assists },
            ].map((item) => <div key={item.label} style={{ textAlign: "center" }}>
              <div style={{ color: "#ffffff", fontFamily: "'Arial Narrow', Impact, sans-serif", fontSize: 43, lineHeight: 1, fontWeight: 950 }}>{formatStat(item.value, 0)}</div>
              <div style={{ marginTop: 5, color: "rgba(255,255,255,0.68)", fontSize: 25, fontWeight: 900, letterSpacing: "0.1em" }}>{item.label}</div>
            </div>)}
          </div>
        </div>
      </section>}
    </StoryFrame>
  );
}

