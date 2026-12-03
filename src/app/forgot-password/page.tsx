"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import AuthShell from "@/components/AuthShell";
import {
  AuthSubmitButton,
  FormAlert,
  FormField,
  extractErrorMessage,
  extractFieldErrors,
} from "@/components/ui/FormField";
import { apiFetch } from "@/lib/api";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setFieldErrors({ email: "Email address is required." });
      return;
    }

    setFieldErrors({});
    setSubmitting(true);

    try {
      await apiFetch<unknown>("/api/v1/auth/forgot-password", {
        method: "POST",
        body: JSON.stringify({ email: trimmedEmail }),
      });
      setSubmitted(true);
    } catch (error) {
      setFieldErrors(extractFieldErrors(error));
      setFormError(
        extractErrorMessage(
          error,
          "Unable to process your request right now. Please try again.",
        ),
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthShell
      title="Forgot password"
      subtitle="Enter your account email and we will send you a password reset link."
      badge="Password Recovery"
      footer={
        <p>
          Remembered your password?{" "}
          <Link
            href="/login"
            className="font-semibold text-sky underline decoration-sky/60 underline-offset-4 hover:text-white"
          >
            Back to sign in
          </Link>
        </p>
      }
    >
      {submitted ? (
        <div className="space-y-5">
          <FormAlert
            variant="success"
            title="Check your email"
            message="If an account exists for that email address, we have sent password reset instructions. Please check your inbox and spam folder. The link expires in 1 hour."
          />
          <div className="flex flex-col gap-3 sm:flex-row">
            <Link
              href="/login"
              className="inline-flex min-h-[46px] flex-1 items-center justify-center rounded-lg bg-azure px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-ocean"
            >
              Return to sign in
            </Link>
            <button
              type="button"
              onClick={() => {
                setSubmitted(false);
                setFormError(null);
              }}
              className="inline-flex min-h-[46px] flex-1 items-center justify-center rounded-lg border border-azure/30 bg-white px-4 py-2.5 text-sm font-semibold text-text transition-colors hover:bg-pale"
            >
              Try another email
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          {formError ? <FormAlert variant="error" message={formError} /> : null}

          <FormField
            label="Email address"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="captain@example.com"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            error={fieldErrors.email}
          />

          <AuthSubmitButton loading={submitting} loadingLabel="Sending link...">
            Send reset link
          </AuthSubmitButton>
        </form>
      )}
    </AuthShell>
  );
}
