import { redirect } from "next/navigation";

// The Direct Entry form now lives in the right-hand panel of the login page.
export default function DirectEntryPage() {
  redirect("/login?form=direct");
}
