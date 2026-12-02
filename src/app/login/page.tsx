"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState, type FormEvent } from "react";
import AuthShell from "@/components/AuthShell";
import {
  AuthSubmitButton,
  FormAlert,
  FormField,
  extractErrorMessage,
  extractFieldErrors,
} from "@/components/ui/FormField";
import { apiFetch } from "@/lib/api";
import { unwrapAuthUser, useAuth, type AuthUserPayload } from "@/lib/auth";
import type { User } from "@/lib/types";

function getSafeNextPath(nextParam: string | null): string | null {
  if (!nextParam) return null;
  const trimmed = nextParam.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.includes("\\")) {
    return null;
  }
  try {
    const parsed = new URL(trimmed, "http://localhost");
    if (parsed.origin !== "http://localhost") {
      return null;
    }
    const normalized = `${parsed.pathname}${parsed.search}${parsed.hash}`;
    if (normalized === "/login" || normalized.startsWith("/login?")) {
      return null;
    }
    return normalized;
  } catch {
    return null;
  }
}

function getDefaultDestination(user: User): string {
  if (user.role === "ADMIN" || user.role === "REVIEWER") {
    return "/admin";
  }
  return "/dashboard";
}

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, loading: authLoading, setUser } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const safeNext = getSafeNextPath(searchParams.get("next"));

  useEffect(() => {
    if (!authLoading && user) {
      router.replace(safeNext ?? getDefaultDestination(user));
    }
  }, [authLoading, user, safeNext, router]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const nextErrors: Record<string, string> = {};
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      nextErrors.email = "Email address is required.";
    }
    if (!password) {
      nextErrors.password = "Password is required.";
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }

    setFieldErrors({});
    setSubmitting(true);

    try {
      const loginPayload = await apiFetch<AuthUserPayload>(
        "/api/v1/auth/login",
        {
          method: "POST",
          body: JSON.stringify({
            email: trimmedEmail,
            password,
          }),
        },
      );
      const signedInUser = unwrapAuthUser(loginPayload);
      setUser(signedInUser);
      router.replace(safeNext ?? getDefaultDestination(signedInUser));
    } catch (error) {
      const mapped = extractFieldErrors(error);
      setFieldErrors(mapped);
      setFormError(
        extractErrorMessage(
          error,
          "Unable to sign in. Check your credentials and try again.",
        ),
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in to manage your FIT Sixes 2K26 squad, payment slip, and tournament updates."
      badge="Captain & Staff Login"
      footer={
        <p>
          <Link
            href="/signup"
            className="font-semibold text-sky underline decoration-sky/60 underline-offset-4 hover:text-white"
          >
            Create an account
          </Link>
        </p>
      }
    >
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

        <FormField
          label="Password"
          name="password"
          type="password"
          passwordToggle
          autoComplete="current-password"
          placeholder="Enter your password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={fieldErrors.password}
          labelRight={
            <Link
              href="/forgot-password"
              className="text-azure hover:text-ocean hover:underline"
            >
              Forgot password?
            </Link>
          }
        />

        <AuthSubmitButton loading={submitting} loadingLabel="Signing in...">
          Sign in
        </AuthSubmitButton>
      </form>
    </AuthShell>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <AuthShell
          title="Welcome back"
          subtitle="Loading sign-in form..."
          badge="Captain & Staff Login"
        >
          <div className="space-y-4 py-4">
            <div className="h-11 animate-pulse rounded-lg bg-pale" />
            <div className="h-11 animate-pulse rounded-lg bg-pale" />
            <div className="h-12 animate-pulse rounded-lg bg-pale" />
          </div>
        </AuthShell>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
