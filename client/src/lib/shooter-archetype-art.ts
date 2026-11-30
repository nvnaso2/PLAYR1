import IFGS from "@/assets/shooter-archetypes/IFGS.webp";
import IFGP from "@/assets/shooter-archetypes/IFGP.webp";
import EFGS from "@/assets/shooter-archetypes/EFGS.webp";
import EFGP from "@/assets/shooter-archetypes/EFGP.webp";
import IFRS from "@/assets/shooter-archetypes/IFRS.webp";
import IFRP from "@/assets/shooter-archetypes/IFRP.webp";
import EFRS from "@/assets/shooter-archetypes/EFRS.webp";
import EFRP from "@/assets/shooter-archetypes/EFRP.webp";
import IMGS from "@/assets/shooter-archetypes/IMGS.webp";
import IMRS from "@/assets/shooter-archetypes/IMRS.webp";
import EMGS from "@/assets/shooter-archetypes/EMGS.webp";
import EMRS from "@/assets/shooter-archetypes/EMRS.webp";
import IMGP from "@/assets/shooter-archetypes/IMGP.webp";
import IMRP from "@/assets/shooter-archetypes/IMRP.webp";
import EMGP from "@/assets/shooter-archetypes/EMGP.webp";
import EMRP from "@/assets/shooter-archetypes/EMRP.webp";
import type { ShooterTypeCode } from "@shared/shooting-confidence";

const archetypeArt: Record<ShooterTypeCode, string> = {
  IFGS,
  IFGP,
  EFGS,
  EFGP,
  IFRS,
  IFRP,
  EFRS,
  EFRP,
  IMGS,
  IMRS,
  EMGS,
  EMRS,
  IMGP,
  IMRP,
  EMGP,
  EMRP,
};

export function getShooterArchetypeArt(typeCode: string): string {
  const baseCode = typeCode.replace(/[^A-Z]/gi, "").toUpperCase().slice(0, 4) as ShooterTypeCode;
  return archetypeArt[baseCode] ?? archetypeArt.IFGS;
}
