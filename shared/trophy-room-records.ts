export type TrophyRecordScope = "game" | "season";
export type TrophyRecordFinish = "gold" | "silver" | "bronze" | "orange" | "ice";
export type TrophyShootingRate = "fg" | "threePt" | "ft" | "effectiveFg";
export type TrophyRecordCalculation =
  | "game-stat"
  | "game-rate"
  | "season-total"
  | "season-average"
  | "season-rate"
  | "season-games-played"
  | "season-wins"
  | "season-losses"
  | "season-win-rate";

export type TrophyRecordDefinition = {
  key: string;
  title: string;
  scope: TrophyRecordScope;
  unit: string;
  finish: TrophyRecordFinish;
  calculation: TrophyRecordCalculation;
  field?: string;
  rate?: TrophyShootingRate;
};

const trackedStats = [
  { key: "points", label: "Points", field: "points", unit: "PTS", finish: "gold" },
  { key: "rebounds", label: "Rebounds", field: "rebounds", unit: "REB", finish: "silver" },
  { key: "offensive_rebounds", label: "Offensive Rebounds", field: "offensiveRebounds", unit: "OREB", finish: "bronze" },
  { key: "defensive_rebounds", label: "Defensive Rebounds", field: "defensiveRebounds", unit: "DREB", finish: "silver" },
  { key: "assists", label: "Assists", field: "assists", unit: "AST", finish: "ice" },
  { key: "steals", label: "Steals", field: "steals", unit: "STL", finish: "bronze" },
  { key: "blocks", label: "Blocks", field: "blocks", unit: "BLK", finish: "orange" },
  { key: "turnovers", label: "Turnovers", field: "turnovers", unit: "TO", finish: "bronze" },
  { key: "fouls", label: "Fouls", field: "fouls", unit: "PF", finish: "silver" },
  { key: "minutes", label: "Minutes Played", field: "minutesPlayed", unit: "MIN", finish: "ice" },
  { key: "fg_made", label: "Field Goals Made", field: "fgMade", unit: "FGM", finish: "gold" },
  { key: "fg_attempts", label: "Field Goal Attempts", field: "fgAttempted", unit: "FGA", finish: "silver" },
  { key: "threes_made", label: "3s", field: "threePtMade", unit: "3PM", finish: "orange" },
  { key: "three_attempts", label: "3-Point Attempts", field: "threePtAttempted", unit: "3PA", finish: "ice" },
  { key: "free_throws_made", label: "Free Throws Made", field: "ftMade", unit: "FTM", finish: "gold" },
  { key: "free_throw_attempts", label: "Free Throw Attempts", field: "ftAttempted", unit: "FTA", finish: "silver" },
  { key: "team_score", label: "Team Points", field: "teamScore", unit: "PTS", finish: "orange" },
  { key: "opponent_score", label: "Opponent Points", field: "opponentScore", unit: "PTS", finish: "bronze" },
] as const;

const shootingRates: Array<{ key: string; label: string; rate: TrophyShootingRate; finish: TrophyRecordFinish }> = [
  { key: "fg_pct", label: "FG%", rate: "fg", finish: "orange" },
  { key: "three_pct", label: "3PT%", rate: "threePt", finish: "ice" },
  { key: "ft_pct", label: "FT%", rate: "ft", finish: "silver" },
  { key: "effective_fg_pct", label: "eFG%", rate: "effectiveFg", finish: "gold" },
];

const perGameStats = [
  ...trackedStats.filter((stat) => stat.key !== "team_score" && stat.key !== "opponent_score"),
  trackedStats.find((stat) => stat.key === "team_score")!,
  trackedStats.find((stat) => stat.key === "opponent_score")!,
];

export const TROPHY_RECORD_CATALOG: TrophyRecordDefinition[] = [
  ...trackedStats.map((stat) => ({
    key: `game.${stat.key}`,
    title: `Most ${stat.label} in a Game`,
    scope: "game" as const,
    unit: stat.unit,
    finish: stat.finish,
    calculation: "game-stat" as const,
    field: stat.field,
  })),
  ...shootingRates.map((stat) => ({
    key: `game.${stat.key}`,
    title: `Best ${stat.label} in a Game`,
    scope: "game" as const,
    unit: "%",
    finish: stat.finish,
    calculation: "game-rate" as const,
    rate: stat.rate,
  })),
  {
    key: "season.games_played",
    title: "Most Games Played in a Season",
    scope: "season",
    unit: "G",
    finish: "silver",
    calculation: "season-games-played",
  },
  {
    key: "season.wins",
    title: "Most Wins in a Season",
    scope: "season",
    unit: "W",
    finish: "gold",
    calculation: "season-wins",
  },
  {
    key: "season.losses",
    title: "Most Losses in a Season",
    scope: "season",
    unit: "L",
    finish: "bronze",
    calculation: "season-losses",
  },
  {
    key: "season.win_rate",
    title: "Best Win% in a Season",
    scope: "season",
    unit: "%",
    finish: "gold",
    calculation: "season-win-rate",
  },
  ...trackedStats.map((stat) => ({
    key: `season.total.${stat.key}`,
    title: `Most ${stat.label} in a Season`,
    scope: "season" as const,
    unit: stat.unit,
    finish: stat.finish,
    calculation: "season-total" as const,
    field: stat.field,
  })),
  ...perGameStats.map((stat) => ({
    key: `season.per_game.${stat.key}`,
    title: `Most ${stat.label} Per Game in a Season`,
    scope: "season" as const,
    unit: `${stat.unit}/G`,
    finish: stat.finish,
    calculation: "season-average" as const,
    field: stat.field,
  })),
  ...shootingRates.map((stat) => ({
    key: `season.${stat.key}`,
    title: `Best ${stat.label} in a Season`,
    scope: "season" as const,
    unit: "%",
    finish: stat.finish,
    calculation: "season-rate" as const,
    rate: stat.rate,
  })),
];

export const DEFAULT_TROPHY_RECORD_KEYS = [
  "game.points",
  "game.threes_made",
  "season.fg_pct",
] as const;

export const TROPHY_RECORD_KEY_SET = new Set(TROPHY_RECORD_CATALOG.map((record) => record.key));
