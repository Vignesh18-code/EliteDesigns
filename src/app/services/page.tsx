import { redirect } from "next/navigation";
import { CONCEPTS, servicePath } from "@/lib/services-3d/config";

export default function ServicesIndex() {
  redirect(servicePath(CONCEPTS[0]));
}
