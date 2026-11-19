import type { DrillDiagramData, DrillDiagramElement } from "@shared/schema";
import courtAsset from "@/assets/drill-diagram/court.png";
import startAsset from "@/assets/drill-diagram/start-marker.png";
import screenAsset from "@/assets/drill-diagram/screen-marker.png";
import coneAsset from "@/assets/drill-diagram/cone-marker.png";
import ballHandlingBallAsset from "@/assets/drill-diagram/ball-handling-ball.png";
import ballHandlingPlayerAsset from "@/assets/drill-diagram/ball-handling-player.png";
import ballHandlingSidePlayerAsset from "@/assets/drill-diagram/ball-handling-player-side.png";

const COURT_WIDTH = 388;
const COURT_HEIGHT = 334;
const COURT_VIEW_WIDTH = 462;
const COURT_VIEW_HEIGHT = 398;
const COURT_OFFSET_X = 37;
const COURT_OFFSET_Y = 32;

function DiagramMarker({ element }: { element: DrillDiagramElement }) {
  const x = element.x * 3.88;
  const y = element.y * 3.34;

  if (element.type === "arrow") {
    const startX = (element.startX ?? element.x - 5) * 3.88;
    const startY = (element.startY ?? element.y - 5) * 3.34;
    const controlX = (element.controlX ?? element.x) * 3.88;
    const controlY = (element.controlY ?? element.y - 2) * 3.34;
    const endX = (element.endX ?? element.x + 5) * 3.88;
    const endY = (element.endY ?? element.y + 6) * 3.34;
    const angle = Math.atan2(endY - controlY, endX - controlX);
    const size = 8;
    const left = angle + Math.PI * 0.82;
    const right = angle - Math.PI * 0.82;
    const head = `M ${endX + Math.cos(left) * size} ${endY + Math.sin(left) * size} L ${endX} ${endY} L ${endX + Math.cos(right) * size} ${endY + Math.sin(right) * size}`;
    return (
      <>
        <path d={`M ${startX} ${startY} Q ${controlX} ${controlY} ${endX} ${endY}`} fill="none" stroke="#111" strokeWidth="3.5" strokeDasharray="8 6" strokeLinecap="round" />
        <path d={head} fill="none" stroke="#111" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
      </>
    );
  }

  if (element.type === "shot") {
    return (
      <g transform={`translate(${x} ${y}) rotate(${element.angle ?? 0}) scale(${element.scale ?? 1})`}>
        <circle r="17" fill="#f27670" />
        <circle r="13.5" fill="#171717" />
        <text x="0" y="4" textAnchor="middle" fontSize="13" fontWeight="800" fill="#fff">{element.shots ?? 10}</text>
      </g>
    );
  }

  const asset = element.type === "start" ? startAsset : element.type === "screen" ? screenAsset : coneAsset;
  const dimensions = element.type === "start"
    ? { width: 36, height: 36 }
    : element.type === "screen"
      ? { width: 33, height: 31 }
      : { width: 30, height: 38 };

  return (
    <g transform={`translate(${x} ${y}) rotate(${element.angle ?? 0}) scale(${element.scale ?? 1})`}>
      <image href={asset} x={-dimensions.width / 2} y={-dimensions.height / 2} width={dimensions.width} height={dimensions.height} preserveAspectRatio="xMidYMid meet" />
    </g>
  );
}

function BallHandlingDiagramMarker({ element }: { element: DrillDiagramElement }) {
  const y = element.y * 0.75;
  if (element.type === "arrow" || element.type === "tennis-arrow") {
    const startX = element.startX ?? element.x - 8;
    const startY = (element.startY ?? element.y - 9) * 0.75;
    const controlX = element.controlX ?? element.x;
    const controlY = (element.controlY ?? element.y + 2) * 0.75;
    const endX = element.endX ?? element.x + 8;
    const endY = (element.endY ?? element.y - 7) * 0.75;
    const angle = Math.atan2(endY - controlY, endX - controlX);
    const size = 2;
    const left = angle + Math.PI * 0.8;
    const right = angle - Math.PI * 0.8;
    const head = `M${endX + Math.cos(left) * size} ${endY + Math.sin(left) * size} L${endX} ${endY} L${endX + Math.cos(right) * size} ${endY + Math.sin(right) * size}`;
    const color = element.type === "tennis-arrow" ? "#b8e83f" : "#f47721";
    const path = element.type === "tennis-arrow"
      ? `M${startX} ${startY} Q${controlX} ${controlY} ${endX} ${endY}`
      : `M${startX} ${startY} L${controlX} ${controlY} L${endX} ${endY}`;
    return (
      <>
        <path d={path} fill="none" stroke={color} strokeWidth=".75" strokeDasharray={element.type === "tennis-arrow" ? "1.2 1.4" : "2 1.5"} strokeLinecap="round" strokeLinejoin="round" />
        <path d={head} fill="none" stroke={color} strokeWidth=".75" strokeLinecap="round" strokeLinejoin="round" />
      </>
    );
  }
  if (element.type === "tennis-ball") {
    return <g transform={`translate(${element.x} ${y})`}><circle r="3.5" fill="#c9ee45" stroke="#24251f" strokeWidth=".45" /><path d="M-2.4-2.7C-.4-1.1-.4 1.1-2.4 2.7M2.4-2.7C.4-1.1.4 1.1 2.4 2.7" fill="none" stroke="white" strokeWidth=".55" /></g>;
  }
  if (element.type === "height") {
    const x1 = element.startX ?? element.x;
    const y1 = (element.startY ?? element.y - 12) * 0.75;
    const x2 = element.endX ?? element.x;
    const y2 = (element.endY ?? element.y + 12) * 0.75;
    return <path d={`M${x1} ${y1}h-2 M${x1} ${y1}h4 M${x1} ${y1}L${x2} ${y2} M${x2} ${y2}h-2 M${x2} ${y2}h4`} fill="none" stroke="#f47721" strokeWidth=".65" strokeLinecap="round" />;
  }
  return (
    <g transform={`translate(${element.x} ${y})`}>
      <image href={ballHandlingBallAsset} x="-4.5" y="-4.3" width="9" height="8.6" preserveAspectRatio="xMidYMid meet" />
    </g>
  );
}

export function DrillDiagramPreview({ diagramData, className = "" }: { diagramData?: DrillDiagramData | null; className?: string }) {
  if (diagramData?.mode === "ball-handling") {
    const sideView = diagramData.playerView === "side";
    return (
      <svg viewBox="0 0 100 75" preserveAspectRatio="xMidYMid meet" role="img" aria-label={sideView ? "Side-view ball-handling drill diagram" : "Ball-handling drill diagram"} className={`block h-full w-full bg-white ${className}`}>
        <rect width="100" height="75" fill="#fff" />
        <image href={sideView ? ballHandlingSidePlayerAsset : ballHandlingPlayerAsset} x={sideView ? "28" : "8"} y="4" width={sideView ? "44" : "84"} height="67" preserveAspectRatio="xMidYMid meet" />
        {diagramData.elements.map((element) => <BallHandlingDiagramMarker key={element.id} element={element} />)}
      </svg>
    );
  }
  return (
    <svg viewBox={`0 0 ${COURT_VIEW_WIDTH} ${COURT_VIEW_HEIGHT}`} preserveAspectRatio="xMidYMid meet" role="img" aria-label="Basketball drill court diagram" className={`block h-full w-full ${className}`}>
      <g transform={`translate(${COURT_OFFSET_X} ${COURT_OFFSET_Y})`}>
        <image href={courtAsset} x="0" y="0" width={COURT_WIDTH} height={COURT_HEIGHT} preserveAspectRatio="xMidYMid meet" />
        {diagramData?.elements?.map((element) => <DiagramMarker key={element.id} element={element} />)}
      </g>
    </svg>
  );
}
