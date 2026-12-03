"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import AuthShell from "@/components/AuthShell";
import { FormAlert, extractErrorMessage } from "@/components/ui/FormField";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/lib/auth";

type VerifyState = "idle" | "verifying" | "success" | "error";

function VerifyEmailContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token")?.trim() ?? "";

  const { user, refreshAuth } = useAuth();

  const [verifyState, setVerifyState] = useState<VerifyState>(
    token ? "verifying" : "idle",
  );
  const [verifyMessage, setVerifyMessage] = useState<string>("");

  const [resending, setResending] = useState(false);
  const [resendFeedback, setResendFeedback] = useState<{
    variant: "success" | "error";
    message: string;
  } | null>(null);

  const verifyPromisesRef = useRef<Map<string, Promise<void>>>(new Map());

  useEffect(() => {
    if (!token) {
      setVerifyState("idle");
      return;
    }

    let active = true;
    setVerifyState("verifying");
    setVerifyMessage("");

    let verifyPromise = verifyPromisesRef.current.get(token);
    if (!verifyPromise) {
      verifyPromise = apiFetch<unknown>("/api/v1/auth/verify-email", {
        method: "POST",
        body: JSON.stringify({ token }),
      }).then(() => undefined);
      verifyPromisesRef.current.set(token, verifyPromise);
    }

    void verifyPromise
      .then(async () => {
        if (!active) return;
        setVerifyState("success");
        setVerifyMessage(
          "Your email address has been verified. You can now submit your team registration.",
        );
        await refreshAuth();
      })
      .catch((error: unknown) => {
        if (!active) return;
        setVerifyState("error");
        setVerifyMessage(
          extractErrorMessage(
            error,
            "This verification link is invalid or has expired.",
          ),
        );
      });

    return () => {
      active = false;
    };
  }, [token, refreshAuth]);

  async function handleResend() {
    setResending(true);
    setResendFeedback(null);
    try {
      await apiFetch<unknown>("/api/v1/auth/resend-verification", {
        method: "POST",
      });
      setResendFeedback({
        variant: "success",
        message: user?.email
          ? `A new verification email has been sent to ${user.email}. Please check your inbox and spam folder.`
          : "A new verification email has been sent. Please check your inbox and spam folder.",
      });
    } catch (error) {
      setResendFeedback({
        variant: "error",
        message: extractErrorMessage(
          error,
          "Could not resend the verification email right now. Please try again shortly.",
        ),
      });
    } finally {
      setResending(false);
    }
  }

  return (
    <AuthShell
      title="Email verification"
      subtitle="Confirm your email address to unlock team submission."
      badge="Account Security"
      footer={
        <Link
          href="/login"
          className="font-semibold text-sky underline decoration-sky/60 underline-offset-4 hover:text-white"
        >
          Go to sign in
        </Link>
      }
    >
      <div className="space-y-5">
        {verifyState === "verifying" ? (
          <FormAlert
            variant="info"
            title="Verifying your email..."
            message="Please wait while we confirm your verification link."
          />
        ) : null}

        {verifyState === "success" ? (
          <FormAlert
            variant="success"
            title="Email verified"
            message={verifyMessage}
          />
        ) : null}

        {verifyState === "error" ? (
          <FormAlert
            variant="error"
            title="Verification failed"
            message={verifyMessage}
          />
        ) : null}

        {verifyState === "idle" ? (
          user?.emailVerifiedAt ? (
            <FormAlert
              variant="success"
              title="Already verified"
              message={`Your email (${user.email}) is already verified.`}
            />
          ) : (
            <FormAlert
              variant="info"
              title="Check your inbox"
              message="Open the verification link sent to your email address (check your inbox and spam folder) to verify your account."
            />
          )
        ) : null}

        {resendFeedback ? (
          <FormAlert
            variant={resendFeedback.variant}
            message={resendFeedback.message}
          />
        ) : null}

        {user && !user.emailVerifiedAt && verifyState !== "success" ? (
          <button
            type="button"
            onClick={handleResend}
            disabled={resending}
            className="inline-flex min-h-[46px] w-full items-center justify-center rounded-lg border border-azure bg-pale px-4 py-2.5 text-sm font-bold text-azure transition-colors hover:bg-azure hover:text-white disabled:cursor-not-allowed disabled:opacity-60"
          >
            {resending
              ? "Sending verification email..."
              : "Resend verification email"}
          </button>
        ) : null}

        <div className="flex flex-col gap-3 sm:flex-row">
          <Link
            href={user ? "/dashboard" : "/login"}
            className="inline-flex min-h-[46px] flex-1 items-center justify-center rounded-lg bg-azure px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-ocean"
          >
            {user ? "Go to Dashboard" : "Sign in to continue"}
          </Link>
          {!user ? (
            <Link
              href="/signup"
              className="inline-flex min-h-[46px] flex-1 items-center justify-center rounded-lg border border-azure/30 bg-white px-4 py-2.5 text-sm font-semibold text-text transition-colors hover:bg-pale"
            >
              Create account
            </Link>
          ) : null}
        </div>
      </div>
    </AuthShell>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense
      fallback={
        <AuthShell
          title="Email verification"
          subtitle="Checking your verification token..."
          badge="Account Security"
        >
          <div className="h-24 animate-pulse rounded-lg bg-pale" />
        </AuthShell>
      }
    >
      <VerifyEmailContent />
    </Suspense>
  );
}
