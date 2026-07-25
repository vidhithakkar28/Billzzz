import { SignupForm } from "@/components/auth/signup-form";
import { AuthShell } from "@/components/auth/auth-shell";

export default function SignupPage() {
  return (
    <AuthShell title="Create your account" description="Start raising GST-compliant invoices in minutes.">
      <SignupForm />
    </AuthShell>
  );
}
