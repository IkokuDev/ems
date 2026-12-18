import { Card } from "@ems/ui";
import { PageHeader } from "@/components/page-header";

/**
 * Shown when the signed-in role lacks a permission a whole screen depends on.
 *
 * Hiding navigation is not a guard: the API refuses the request regardless, so
 * this only replaces a failed request with an explanation.
 */
export function AccessNotice({ scope }: { scope: string }) {
  return (
    <div className="flex flex-col gap-8">
      <PageHeader eyebrow="Access" title="This area is not available for your role" />
      <Card className="text-sm text-slate-600">
        Your role in this organisation does not include access to {scope}. An owner or administrator
        can change your role in Settings.
      </Card>
    </div>
  );
}
