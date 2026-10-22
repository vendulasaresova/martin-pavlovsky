import { redirect } from "next/navigation";

// The Trénink tab used to live per assignment; it's one page now
// (/client/trenink, shaped by what the client paid for). Old links land there.
export default function ClientTrainingAssignmentRedirect() {
  redirect("/client/trenink");
}
