import type { Metadata } from "next";
import { cookies } from "next/headers";
import { AdminSubmissionsClient } from "@/components/AdminSubmissionsClient";
import {
  ADMIN_SESSION_COOKIE_NAME,
  isAdminAuthConfigured,
  verifyAdminSessionToken,
} from "@/lib/admin-auth";

export const metadata: Metadata = {
  title: "Admin Moderation Queue — CarCompare India",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function AdminSubmissionsPage() {
  const isStatic = process.env.STATIC_EXPORT === "1";

  if (isStatic) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-12">
        <div className="rounded-3xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">
            Admin Moderation Requires Server Hosting
          </h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Admin authentication and database writes are disabled on static GitHub Pages builds.
          </p>
        </div>
      </main>
    );
  }

  const cookieStore = await cookies();
  const sessionToken = cookieStore.get(ADMIN_SESSION_COOKIE_NAME)?.value;
  const session = verifyAdminSessionToken(sessionToken);

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <AdminSubmissionsClient
        isAuthConfigured={isAdminAuthConfigured()}
        initialAuthenticated={session !== null}
        initialUsername={session?.username ?? null}
      />
    </main>
  );
}
