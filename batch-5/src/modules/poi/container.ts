import { PoiIndex } from "./index";
import { POIS } from "../../data/poi/poi";

let cached: PoiIndex | null = null;
export function getPoiIndex(): PoiIndex { return (cached ??= new PoiIndex(POIS)); }
