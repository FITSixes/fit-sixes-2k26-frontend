"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState, type FormEvent } from "react";
import AuthShell from "@/components/AuthShell";
import {
  AuthSubmitButton,
  FormAlert,
  FormField,
  extractErrorMessage,
  extractFieldErrors,
} from "@/components/ui/FormField";
import { apiFetch } from "@/lib/api";

function ResetPasswordContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token")?.trim() ?? "";

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    if (!token) {
      setFormError(
        "Reset token is missing. Please request a new password reset link.",
      );
      return;
    }

    const nextErrors: Record<string, string> = {};
    if (newPassword.length < 8) {
      nextErrors.newPassword = "Password must be at least 8 characters.";
    }
    if (confirmPassword !== newPassword) {
      nextErrors.confirmPassword = "Passwords do not match.";
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }

    setFieldErrors({});
    setSubmitting(true);

    try {
      await apiFetch<unknown>("/api/v1/auth/reset-password", {
        method: "POST",
        body: JSON.stringify({
          token,
          newPassword,
        }),
      });
      setCompleted(true);
    } catch (error) {
      setFieldErrors(extractFieldErrors(error));
      setFormError(
        extractErrorMessage(
          error,
          "Unable to reset password. Your reset link may have expired.",
        ),
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthShell
      title="Reset password"
      subtitle="Choose a new password for your FIT Sixes 2K26 account."
      badge="Password Recovery"
      footer={
        <Link
          href="/login"
          className="font-semibold text-sky underline decoration-sky/60 underline-offset-4 hover:text-white"
        >
          Back to sign in
        </Link>
      }
    >
      {!token ? (
        <div className="space-y-5">
          <FormAlert
            variant="error"
            title="Invalid reset link"
            message="No reset token was found in this URL. Please request a new password reset email."
          />
          <Link
            href="/forgot-password"
            className="inline-flex min-h-[46px] w-full items-center justify-center rounded-lg bg-azure px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-ocean"
          >
            Request a new reset link
          </Link>
        </div>
      ) : completed ? (
        <div className="space-y-5">
          <FormAlert
            variant="success"
            title="Password updated"
            message="Your password has been reset successfully. Sign in with your new password."
          />
          <Link
            href="/login"
            className="inline-flex min-h-[46px] w-full items-center justify-center rounded-lg bg-azure px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-ocean"
          >
            Sign in &rarr;
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          {formError ? <FormAlert variant="error" message={formError} /> : null}

          <FormField
            label="New password"
            name="newPassword"
            type="password"
            passwordToggle
            autoComplete="new-password"
            placeholder="Minimum 8 characters"
            required
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            error={fieldErrors.newPassword}
            hint="Use at least 8 characters with letters and numbers."
          />

          <FormField
            label="Confirm new password"
            name="confirmPassword"
            type="password"
            passwordToggle
            autoComplete="new-password"
            placeholder="Re-enter your new password"
            required
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            error={fieldErrors.confirmPassword}
          />

          <AuthSubmitButton
            loading={submitting}
            loadingLabel="Updating password..."
          >
            Reset password
          </AuthSubmitButton>
        </form>
      )}
    </AuthShell>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <AuthShell
          title="Reset password"
          subtitle="Loading reset form..."
          badge="Password Recovery"
        >
          <div className="space-y-4 py-4">
            <div className="h-11 animate-pulse rounded-lg bg-pale" />
            <div className="h-11 animate-pulse rounded-lg bg-pale" />
            <div className="h-12 animate-pulse rounded-lg bg-pale" />
          </div>
        </AuthShell>
      }
    >
      <ResetPasswordContent />
    </Suspense>
  );
}
