import { createFileRoute } from "@tanstack/react-router";
import { GameApp } from "@/components/shell";

export const Route = createFileRoute("/")({
  component: GameApp,
});
