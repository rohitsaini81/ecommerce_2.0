import { Suspense } from "react";
import { LoginForm } from "@/components/LoginForm";

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-[#0b0b0c] text-white/60 flex items-center justify-center font-brand-mono text-sm">
          Loading studio portal...
        </main>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
