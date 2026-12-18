import Link from "next/link";
import { Card } from "@ems/ui";
import { webEnv } from "@/lib/env";
import { AcceptInvitationForm } from "./accept-form";

export const metadata = {
  title: "Accept invitation — Estate Developer–Client Platform",
};

/**
 * Public invitation landing page.
 *
 * The token travels in the query string; nothing is trusted until the API
 * validates it, so an invalid or expired link only produces an error message.
 */
export default async function AcceptInvitationPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;

  if (webEnv.NEXT_PUBLIC_APP_MODE === "presentation" || !token) {
    return (
      <div className="flex min-h-screen items-center justify-center px-4 py-12">
        <div className="w-full max-w-md">
          <Card className="flex flex-col gap-4">
            <h1 className="text-xl font-semibold tracking-tight text-slate-900">Invitation link</h1>
            <p className="text-sm text-slate-600">
              {webEnv.NEXT_PUBLIC_APP_MODE === "presentation"
                ? "This build runs on fictional demo data, so there are no organisations to join."
                : "This page needs a complete invitation link. Ask an administrator for a new one."}
            </p>
            <Link href="/" className="text-sm font-medium text-brand-700 hover:underline">
              Back to the platform home
            </Link>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        <div className="mb-6 flex items-center gap-3">
          <span
            aria-hidden="true"
            className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-600 text-sm font-bold text-white"
          >
            RE
          </span>
          <span className="text-sm font-semibold text-slate-900">
            Estate Developer–Client Platform
          </span>
        </div>

        <Card className="flex flex-col gap-6">
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-slate-900">
              Accept your invitation
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Confirm your password to join the organisation you were invited to.
            </p>
          </div>

          <AcceptInvitationForm token={token} />
        </Card>

        <p className="mt-4 text-center text-xs text-slate-500">
          Already a member?{" "}
          <Link href="/sign-in" className="font-medium text-brand-700 hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
