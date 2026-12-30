"use client";

import { RoleGuard } from "@/components/auth/role-guard";
import { useGetDestinationQuery } from "@/store/api/destinations-api";
import { DestinationEditor } from "./destination-editor";
import { StoredPage, useStoredId } from "./page-form/stored-page";

export function NewDestinationView() {
  return (
    <RoleGuard permission="destinations.manage">
      <DestinationEditor />
    </RoleGuard>
  );
}

export function EditDestinationView() {
  const id = useStoredId();
  return (
    <RoleGuard permission="destinations.manage">
      <EditDestination id={id} />
    </RoleGuard>
  );
}

function EditDestination({ id }: { id: string }) {
  const query = useGetDestinationQuery(id);
  return (
    <StoredPage query={query} list="/admin/destinations">
      {(destination) => <DestinationEditor destination={destination} />}
    </StoredPage>
  );
}
