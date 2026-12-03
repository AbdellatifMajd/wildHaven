import { redirect } from "next/navigation";

/** /admin has no overview page: Experiences is the landing page. */
export default function AdminIndexPage() {
  redirect("/admin/experiences");
}
