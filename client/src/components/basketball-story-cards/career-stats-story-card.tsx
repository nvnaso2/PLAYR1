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

const CAREER_ORANGE = "#f97316";

export type CareerStatsStoryData = BasketballStoryIdentity & {
  totalGames?: MaybeNumber;
  totalPoints?: MaybeNumber;
  totalRebounds?: MaybeNumber;
  totalAssists?: MaybeNumber;
  totalSteals?: MaybeNumber;
  totalBlocks?: MaybeNumber;
  totalFgMade?: MaybeNumber;
  totalFgAttempted?: MaybeNumber;
  totalThreePtMade?: MaybeNumber;
  totalThreePtAttempted?: MaybeNumber;
  totalFtMade?: MaybeNumber;
  totalFtAttempted?: MaybeNumber;
  wins?: MaybeNumber;
  losses?: MaybeNumber;
  avgPoints?: MaybeNumber;
  avgRebounds?: MaybeNumber;
  avgAssists?: MaybeNumber;
  avgSteals?: MaybeNumber;
  avgBlocks?: MaybeNumber;
};

export function CareerStatsStoryCard({ data }: { data: CareerStatsStoryData }) {
  const C = STORY_COLORS;
  const recordAvailable = data.wins != null || data.losses != null;
  const careerRecord = `${formatStat(data.wins, 0)} W · ${formatStat(data.losses, 0)} L`;
  const careerRecordFontSize = fitStoryFontSize(careerRecord, 330, 31, 20, 0.56);
  const totalPoints = formatStat(data.totalPoints, 0);
  const pointsFontSize = fitStoryFontSize(totalPoints, 480, 88, 32, 0.6);
  const shooting = [
    { label: "Field goals", made: data.totalFgMade, attempted: data.totalFgAttempted },
    { label: "Three pointers", made: data.totalThreePtMade, attempted: data.totalThreePtAttempted },
    { label: "Free throws", made: data.totalFtMade, attempted: data.totalFtAttempted },
  ];
  const averages = [
    { label: "Points / game", value: data.avgPoints },
    { label: "Rebounds / game", value: data.avgRebounds },
    { label: "Assists / game", value: data.avgAssists },
    { label: "Steals / game", value: data.avgSteals },
    { label: "Blocks / game", value: data.avgBlocks },
  ];

  return (
    <StoryFrame type="CAREER">
      <StoryBrandHeader label="Career totals" tone="career" />
      <PlayerIdentity identity={data} />

      <section style={{
        position: "relative",
        zIndex: 1,
        flex: "1 1 292px",
        display: "grid",
        gridTemplateColumns: "minmax(0, 1.15fr) minmax(0, 0.85fr)",
        overflow: "hidden",
        border: "2px solid #171714",
        borderRadius: 4,
        background: "#ffffff",
      }}>
        <div style={{ minWidth: 0, padding: "31px 33px", borderLeft: `5px solid ${CAREER_ORANGE}`, display: "flex", flexDirection: "column", justifyContent: "center" }}>
          <div style={{
           color: CAREER_ORANGE,
             fontSize: 34,
            fontWeight: 900,
            letterSpacing: "0.2em",
            textTransform: "uppercase",
          }}>Career scoring</div>
          <div style={{
            marginTop: 13,
           color: CAREER_ORANGE,
            fontFamily: "'Arial Narrow', 'Franklin Gothic Medium', Impact, sans-serif",
             fontSize: pointsFontSize,
            lineHeight: 0.84,
            fontWeight: 950,
            letterSpacing: "-0.055em",
            whiteSpace: "nowrap",
          }}>{totalPoints}</div>
          <div style={{
            marginTop: 15,
           color: C.secondary,
             fontSize: 38,
            fontWeight: 850,
            letterSpacing: "0.16em",
            textTransform: "uppercase",
          }}>Total points</div>
        </div>
        <div style={{
          alignSelf: "stretch",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "27px 30px",
          borderLeft: "3px solid #171714",
          background: "#171714",
        }}>
           <div style={{ color: "#ffffff", fontSize: 31, fontWeight: 900, letterSpacing: "0.15em", textTransform: "uppercase" }}>Games played</div>
          <div style={{
            marginTop: 8,
             color: "#ffffff",
            fontFamily: "'Arial Narrow', 'Franklin Gothic Medium', Impact, sans-serif",
            fontSize: 66,
            lineHeight: 0.9,
            fontWeight: 950,
          }}>{formatStat(data.totalGames, 0)}</div>
          {recordAvailable && <div style={{
            marginTop: 24,
            paddingTop: 16,
             borderTop: "1px solid rgba(255,255,255,0.35)",
          }}>
              <div style={{ color: "rgba(255,255,255,0.72)", fontSize: 29, fontWeight: 900, letterSpacing: "0.15em", textTransform: "uppercase" }}>Record</div>
              <div style={{
                marginTop: 6,
                 color: "#ffffff",
                fontSize: careerRecordFontSize,
                fontWeight: 850,
                fontVariantNumeric: "tabular-nums",
                whiteSpace: "nowrap",
              }}>
                 {formatStat(data.wins, 0)} <span style={{ color: "rgba(255,255,255,0.72)", fontSize: Math.max(16, careerRecordFontSize * 0.83) }}>W</span>
                 <span style={{ color: "rgba(255,255,255,0.5)", margin: "0 7px" }}>·</span>
                 {formatStat(data.losses, 0)} <span style={{ color: "rgba(255,255,255,0.72)", fontSize: Math.max(16, careerRecordFontSize * 0.83) }}>L</span>
            </div>
          </div>}
        </div>
      </section>

      <section style={{
        position: "relative",
        zIndex: 1,
        flex: "1 1 236px",
        minHeight: 0,
        padding: "15px 10px 7px",
        borderTop: "3px solid #171714",
        display: "flex",
        flexDirection: "column",
      }}>
        <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 16, marginBottom: 8 }}>
          <span style={{ color: C.ink, fontSize: 35, fontWeight: 950, letterSpacing: "0.14em", textTransform: "uppercase" }}>Career totals</span>
          <span style={{ color: C.quiet, fontSize: 25, fontWeight: 800, letterSpacing: "0.12em", textTransform: "uppercase" }}>Accumulated</span>
        </div>
        <div style={{ flex: 1, display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gridTemplateRows: "repeat(2, minmax(0, 1fr))" }}>
          {[
            { label: "Rebounds", value: formatStat(data.totalRebounds, 0) },
            { label: "Assists", value: formatStat(data.totalAssists, 0) },
            { label: "Steals", value: formatStat(data.totalSteals, 0) },
            { label: "Blocks", value: formatStat(data.totalBlocks, 0) },
            { label: "Wins", value: formatStat(data.wins, 0) },
            { label: "Losses", value: formatStat(data.losses, 0) },
          ].map((item, index) => (
            <div key={item.label} style={{
              minWidth: 0,
              display: "flex",
              flexDirection: "column",
              justifyContent: "center",
              padding: "8px 18px",
              borderRight: index % 3 < 2 ? "1px solid rgba(23,23,20,0.35)" : "none",
              borderBottom: index < 3 ? "1px solid rgba(23,23,20,0.35)" : "none",
            }}>
              <span style={{ color: C.quiet, fontSize: 26, fontWeight: 850, letterSpacing: "0.12em", textTransform: "uppercase" }}>{item.label}</span>
              <span style={{
                marginTop: 5,
                color: C.ink,
                fontFamily: "'Arial Narrow', 'Franklin Gothic Medium', Impact, sans-serif",
                fontSize: 53,
                lineHeight: 0.9,
                fontWeight: 950,
                letterSpacing: "-0.03em",
              }}>{item.value}</span>
            </div>
          ))}
        </div>
      </section>

      <section style={{
        position: "relative",
        zIndex: 1,
        flex: "1 1 267px",
        minHeight: 0,
        padding: "20px 25px 22px",
        background: "#171714",
        color: "#ffffff",
        display: "flex",
        flexDirection: "column",
      }}>
        <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 16, paddingBottom: 14, borderBottom: "2px solid rgba(255,255,255,0.72)" }}>
          <span style={{ color: "#ffffff", fontSize: 35, fontWeight: 950, letterSpacing: "0.14em", textTransform: "uppercase" }}>Career averages</span>
          <span style={{ color: CAREER_ORANGE, fontSize: 25, fontWeight: 850, letterSpacing: "0.12em", textTransform: "uppercase" }}>Per game</span>
        </div>
        <div style={{ flex: 1, display: "grid", gridTemplateColumns: "repeat(5, minmax(0, 1fr))", alignItems: "center" }}>
          {averages.map((item, index) => (
            <div key={item.label} style={{
              minWidth: 0,
              padding: "5px 16px",
              borderRight: index < averages.length - 1 ? "1px solid rgba(255,255,255,0.28)" : "none",
            }}>
              <div style={{ color: "rgba(255,255,255,0.7)", fontSize: 24, lineHeight: 1.15, fontWeight: 850, letterSpacing: "0.09em", textTransform: "uppercase" }}>{item.label}</div>
              <div style={{
                marginTop: 8,
                color: index === 0 ? CAREER_ORANGE : "#ffffff",
                fontFamily: "'Arial Narrow', 'Franklin Gothic Medium', Impact, sans-serif",
                fontSize: String(formatStat(item.value)).length > 7 ? 40 : 52,
                lineHeight: 0.9,
                fontWeight: 950,
                letterSpacing: "-0.03em",
                whiteSpace: "nowrap",
              }}>{formatStat(item.value)}</div>
            </div>
          ))}
        </div>
      </section>

      <section style={{
        position: "relative",
        zIndex: 1,
        flex: "1 1 281px",
        minHeight: 0,
        padding: "16px 10px 4px",
        borderTop: "3px solid #171714",
        display: "flex",
        flexDirection: "column",
      }}>
        <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 16, marginBottom: 8 }}>
          <span style={{ color: C.ink, fontSize: 35, fontWeight: 950, letterSpacing: "0.14em", textTransform: "uppercase" }}>Shooting totals</span>
          <span style={{ color: C.quiet, fontSize: 25, fontWeight: 800, letterSpacing: "0.12em", textTransform: "uppercase" }}>Made / attempted</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
          {shooting.map((item, index) => (
            <div key={item.label} style={{
              flex: "1 1 0",
              minHeight: 0,
              display: "grid",
              gridTemplateColumns: "minmax(0, 1fr) max-content max-content",
              alignItems: "center",
              gap: 20,
              borderBottom: index < shooting.length - 1 ? "1px solid rgba(23,23,20,0.45)" : "none",
            }}>
              <span style={{ minWidth: 0, color: C.ink, fontSize: 35, fontWeight: 850 }}>{item.label}</span>
              <span style={{
                color: C.ink,
                fontSize: fitStoryFontSize(
                  item.made == null && item.attempted == null
                    ? "—"
                    : `${formatStat(item.made, 0)} / ${formatStat(item.attempted, 0)}`,
                  440,
                  34,
                  20,
                  0.58,
                ),
                fontWeight: 850,
                textAlign: "right",
                whiteSpace: "nowrap",
              }}>
                <MadeAttempt made={item.made} attempted={item.attempted} />
              </span>
              <span style={{ color: index === 0 ? CAREER_ORANGE : C.ink, fontSize: 36, fontWeight: 900, textAlign: "right", whiteSpace: "nowrap" }}>
                {formatPct(null, item.made, item.attempted)}
              </span>
            </div>
          ))}
        </div>
      </section>
    </StoryFrame>
  );
}

