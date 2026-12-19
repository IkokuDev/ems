import Link from "next/link";
import { redirect } from "next/navigation";
import { Card } from "@ems/ui";
import { webEnv } from "@/lib/env";
import { webServerEnv } from "@/lib/server-env";
import { DemoSignIn } from "./demo-sign-in";
import { SignInForm } from "./sign-in-form";

export const metadata = {
  title: "Sign in — Estate Developer–Client Platform",
};

export default function SignInPage() {
  // The presentation build has no accounts: it renders fictional demo data.
  if (webEnv.NEXT_PUBLIC_APP_MODE === "presentation") {
    redirect("/dashboard");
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
            <h1 className="text-xl font-semibold tracking-tight text-slate-900">Sign in</h1>
            <p className="mt-1 text-sm text-slate-600">
              Use the account your organisation set up for you.
            </p>
          </div>

          <SignInForm />

          {webServerEnv.DEMO_LOGIN ? (
            <div className="border-t border-slate-200 pt-6">
              <DemoSignIn />
            </div>
          ) : null}
        </Card>

        <p className="mt-4 text-center text-xs text-slate-500">
          Invited to an organisation?{" "}
          <Link href="/" className="font-medium text-brand-700 hover:underline">
            Open your invitation link
          </Link>{" "}
          to activate your account.
        </p>
      </div>
    </div>
  );
}
