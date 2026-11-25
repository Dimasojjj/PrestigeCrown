
"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { createSupabaseAuthBrowser } from "@/lib/supabase/auth-browser";

export default function AccountGuard({
  children,
}: {
  children: ReactNode;
}) {
  const router = useRouter();
  const [checking, setChecking] = useState(true);
  const [authorized, setAuthorized] = useState(false);

  useEffect(() => {
    let active = true;

    async function verifySession() {
      try {
        const supabase = createSupabaseAuthBrowser();

        const {
          data: { user },
          error,
        } = await supabase.auth.getUser();

        if (!active) return;

        if (error || !user) {
          router.replace("/account/login");
          return;
        }

        setAuthorized(true);
      } catch {
        if (active) {
          router.replace("/account/login");
        }
      } finally {
        if (active) {
          setChecking(false);
        }
      }
    }

    verifySession();

    return () => {
      active = false;
    };
  }, [router]);

  if (checking || !authorized) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#151719]">
        <p className="text-xs tracking-[0.3em] text-[#D7B76A]">
          VERIFYING CUSTOMER ACCESS...
        </p>
      </main>
    );
  }

  return <>{children}</>;
}
