import { LogoutButton } from "@/components/LogoutButton";
import { SESSION_COOKIE, verifySessionCookie } from "@/lib/auth";
import { cookies } from "next/headers";
import Link from "next/link";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const cookieStore = await cookies();
  const username = await verifySessionCookie(cookieStore.get(SESSION_COOKIE)?.value);

  return (
    <div className="flex min-h-screen flex-col bg-zinc-50 dark:bg-zinc-950">
      <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-zinc-200 bg-white/95 px-4 py-3 backdrop-blur-md dark:border-zinc-800 dark:bg-zinc-900/95 md:px-8">
        <Link href="/dashboard" className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
          InternOri
        </Link>
        <div className="flex items-center gap-3">
          {username ? (
            <p className="hidden text-sm text-zinc-500 sm:block">
              Sesión:{" "}
              <span className="font-medium text-zinc-800 dark:text-zinc-200">{username}</span>
            </p>
          ) : null}
          <LogoutButton />
        </div>
      </header>
      <main className="flex-1 overflow-y-auto p-4 pb-8 md:p-8">{children}</main>
    </div>
  );
}
