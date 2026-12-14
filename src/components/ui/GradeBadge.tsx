import { Badge, type Tone } from "./Badge";

export function GradeBadge({ letter }: { letter: string }) {
  const tone: Tone = letter.startsWith("A") ? "success" : letter.startsWith("B") ? "info" : letter.startsWith("C") ? "warning" : letter === "D" ? "warning" : "danger";
  return <Badge tone={tone}>{letter}</Badge>;
}

