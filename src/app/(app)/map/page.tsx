import type { Metadata } from "next";
import { SkillMapView } from "@/features/map/skill-map-view";

export const metadata: Metadata = { title: "Skill map" };

export default function MapPage() {
  return <SkillMapView />;
}
