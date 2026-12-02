"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { LoadingState } from "@/components/admin/AdminUi";
import { CmsAnnouncementsTab } from "@/components/admin/CmsAnnouncementsTab";
import { CmsAuditLogsTab } from "@/components/admin/CmsAuditLogsTab";
import { CmsMediaTab } from "@/components/admin/CmsMediaTab";
import { CmsPartnersTab } from "@/components/admin/CmsPartnersTab";
import { CmsStatsTab } from "@/components/admin/CmsStatsTab";
import { CmsUsersTab } from "@/components/admin/CmsUsersTab";
import { CmsWinnersTab } from "@/components/admin/CmsWinnersTab";

type CmsTabKey =
  | "winners"
  | "partners"
  | "media"
  | "stats"
  | "announcements"
  | "users"
  | "audit-logs";

interface TabDef {
  key: CmsTabKey;
  label: string;
  adminOnly?: boolean;
}

const TABS: TabDef[] = [
  { key: "winners", label: "Winners", adminOnly: true },
  { key: "partners", label: "Partners", adminOnly: true },
  { key: "media", label: "Gallery & PhotoRing", adminOnly: true },
  { key: "stats", label: "Stats", adminOnly: true },
  { key: "announcements", label: "Announcements" },
  { key: "users", label: "Users & Roles", adminOnly: true },
  { key: "audit-logs", label: "Audit Logs", adminOnly: true },
];

function AdminCmsContent() {
  const { user } = useAuth();
  const isAdmin = user?.role === "ADMIN";
  const searchParams = useSearchParams();
  const router = useRouter();

  const availableTabs = TABS.filter((tab) => !tab.adminOnly || isAdmin);
  const queryTab = searchParams.get("tab") as CmsTabKey | null;
  const fallbackTab: CmsTabKey = isAdmin ? "winners" : "announcements";
  const validQueryTab =
    queryTab && availableTabs.some((t) => t.key === queryTab)
      ? queryTab
      : null;

  const [selectedTab, setSelectedTab] = useState<CmsTabKey>(
    validQueryTab ?? fallbackTab,
  );

  const activeTab = availableTabs.some((t) => t.key === selectedTab)
    ? selectedTab
    : fallbackTab;

  const handleSelectTab = (key: CmsTabKey) => {
    setSelectedTab(key);
    router.replace(`/admin/cms?tab=${key}`, { scroll: false });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="big text-4xl text-text sm:text-5xl">
          CMS &amp; Operations
        </h1>
        <p className="mt-1 text-sm text-slate">
          {isAdmin
            ? "Manage landing page content, R2 media uploads, announcements, user roles, and immutable audit logs."
            : "Create and publish tournament announcements for captains and the public site."}
        </p>
      </div>

      <div
        role="tablist"
        aria-label="CMS sections"
        className="flex flex-wrap gap-2 rounded-2xl border border-azure/15 bg-white p-2 shadow-xs"
      >
        {availableTabs.map((tab) => {
          const active = tab.key === activeTab;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => handleSelectTab(tab.key)}
              className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
                active
                  ? "bg-azure text-white shadow-xs"
                  : "text-text hover:bg-pale"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {activeTab === "winners" && isAdmin && <CmsWinnersTab />}
      {activeTab === "partners" && isAdmin && <CmsPartnersTab />}
      {activeTab === "media" && isAdmin && <CmsMediaTab />}
      {activeTab === "stats" && isAdmin && <CmsStatsTab />}
      {activeTab === "announcements" && <CmsAnnouncementsTab />}
      {activeTab === "users" && isAdmin && <CmsUsersTab />}
      {activeTab === "audit-logs" && isAdmin && <CmsAuditLogsTab />}
    </div>
  );
}

export default function AdminCmsPage() {
  return (
    <Suspense fallback={<LoadingState label="Loading CMS..." />}>
      <AdminCmsContent />
    </Suspense>
  );
}
