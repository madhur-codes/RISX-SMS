import { Suspense } from "react";
import { DashboardClient } from "@/components/dashboard/DashboardClient";

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center">
          <div className="risx-card p-6 text-sm font-semibold">Loading RISX-SMS Dashboard...</div>
        </div>
      }
    >
      <DashboardClient />
    </Suspense>
  );
}
