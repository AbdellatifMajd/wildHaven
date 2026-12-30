"use client";

import { RoleGuard } from "@/components/auth/role-guard";
import { StoredPage, useStoredId } from "@/components/destinations/page-form/stored-page";
import { useGetBlogQuery } from "@/store/api/blogs-api";
import { GuideEditor } from "./guide-editor";

export function NewGuideView() {
  return (
    <RoleGuard permission="blogs.manage">
      <GuideEditor />
    </RoleGuard>
  );
}

export function EditGuideView() {
  const id = useStoredId();
  return (
    <RoleGuard permission="blogs.manage">
      <EditGuide id={id} />
    </RoleGuard>
  );
}

function EditGuide({ id }: { id: string }) {
  const query = useGetBlogQuery(id);
  return (
    <StoredPage query={query} list="/admin/blogs">
      {(guide) => <GuideEditor guide={guide} />}
    </StoredPage>
  );
}
