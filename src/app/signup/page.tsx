"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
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
import { unwrapAuthUser, useAuth, type AuthUserPayload } from "@/lib/auth";
import type { OrganizationType } from "@/lib/types";

export default function SignupPage() {
  const router = useRouter();
  const { setUser } = useAuth();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [organizationType, setOrganizationType] =
    useState<OrganizationType>("INDUSTRY");
  const [organizationName, setOrganizationName] = useState("");
  const [password, setPassword] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [createdEmail, setCreatedEmail] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const nextErrors: Record<string, string> = {};
    if (!fullName.trim()) {
      nextErrors.fullName = "Full name is required.";
    }
    if (!email.trim()) {
      nextErrors.email = "Email address is required.";
    }
    if (!phone.trim()) {
      nextErrors.phone = "Phone number is required.";
    }
    if (!organizationName.trim()) {
      nextErrors.organizationName = "Organization name is required.";
    }
    if (password.length < 8) {
      nextErrors.password = "Password must be at least 8 characters.";
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }

    setFieldErrors({});
    setSubmitting(true);

    try {
      const signupPayload = await apiFetch<AuthUserPayload>(
        "/api/v1/auth/signup",
        {
          method: "POST",
          body: JSON.stringify({
            fullName: fullName.trim(),
            email: email.trim(),
            phone: phone.trim(),
            organizationType,
            organizationName: organizationName.trim(),
            password,
          }),
        },
      );
      const createdUser = unwrapAuthUser(signupPayload);

      // Signup creates the account without issuing session cookies; sign in
      // automatically so /dashboard can load teams and resend verification.
      try {
        const loginPayload = await apiFetch<AuthUserPayload>(
          "/api/v1/auth/login",
          {
            method: "POST",
            body: JSON.stringify({
              email: createdUser.email,
              password,
            }),
          },
        );
        const signedInUser = unwrapAuthUser(loginPayload);
        setUser(signedInUser);
        setCreatedEmail(signedInUser.email);
        router.replace("/dashboard?verify=pending");
      } catch {
        setCreatedEmail(createdUser.email);
      }
    } catch (error) {
      setFieldErrors(extractFieldErrors(error));
      setFormError(
        extractErrorMessage(
          error,
          "Unable to create your account. Please review the form and try again.",
        ),
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthShell
      title="Create account"
      subtitle="Register as a team captain to enter squads and track payment verification."
      badge="Captain Sign Up"
      maxWidth="lg"
      footer={
        <p>
          Already registered?{" "}
          <Link
            href="/login"
            className="font-semibold text-sky underline decoration-sky/60 underline-offset-4 hover:text-white"
          >
            Sign in instead
          </Link>
        </p>
      }
    >
      {createdEmail ? (
        <div className="space-y-4">
          <FormAlert
            variant="success"
            title="Account created — verify your email"
            message={`We sent a verification link to ${createdEmail} (please check your inbox and spam folder). You can start drafting your squad now, and please verify your email before submitting your team registration.`}
          />
          <Link
            href="/dashboard"
            className="inline-flex min-h-[48px] w-full items-center justify-center rounded-lg bg-azure px-5 py-2.5 text-base font-bold text-white transition-colors hover:bg-ocean"
          >
            Continue to Dashboard &rarr;
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {formError ? <FormAlert variant="error" message={formError} /> : null}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField
              label="Full name"
              name="fullName"
              type="text"
              autoComplete="name"
              placeholder="Kasun Perera"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              error={fieldErrors.fullName}
            />

            <FormField
              label="Phone number"
              name="phone"
              type="tel"
              autoComplete="tel"
              placeholder="+94 77 123 4567"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              error={fieldErrors.phone}
            />
          </div>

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
            hint="We will send a verification link to this address (check your spam folder if you don't see it)."
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField
              as="select"
              label="Organization type"
              name="organizationType"
              required
              value={organizationType}
              onChange={(e) =>
                setOrganizationType(e.target.value as OrganizationType)
              }
              error={fieldErrors.organizationType}
            >
              <option value="INDUSTRY">Industry / Corporate</option>
              <option value="UNIVERSITY">University</option>
            </FormField>

            <FormField
              label={
                organizationType === "UNIVERSITY"
                  ? "University / Faculty"
                  : "Company / Organization"
              }
              name="organizationName"
              type="text"
              autoComplete="organization"
              placeholder={
                organizationType === "UNIVERSITY"
                  ? "University of Moratuwa"
                  : "WSO2 / Sysco LABS"
              }
              required
              value={organizationName}
              onChange={(e) => setOrganizationName(e.target.value)}
              error={fieldErrors.organizationName}
            />
          </div>

          <FormField
            label="Password"
            name="password"
            type="password"
            passwordToggle
            autoComplete="new-password"
            placeholder="Minimum 8 characters"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={fieldErrors.password}
            hint="Use at least 8 characters with letters and numbers."
          />

          <div className="pt-1">
            <AuthSubmitButton
              loading={submitting}
              loadingLabel="Creating account..."
            >
              Create captain account
            </AuthSubmitButton>
          </div>
        </form>
      )}
    </AuthShell>
  );
}
