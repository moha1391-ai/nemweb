import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/portal/")({
  component: () => (
    <div className="grid min-h-screen place-items-center bg-background p-6 text-center">
      <div>
        <h1 className="font-display text-3xl">NemWeb Kundeportal</h1>
        <p className="mt-2 text-muted-foreground">Login og oversigt kommer i næste fase.</p>
      </div>
    </div>
  ),
});
