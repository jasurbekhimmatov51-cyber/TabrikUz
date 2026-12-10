import Home from "@/components/home";
import { localizedMetadata } from "@/lib/seo";

export const metadata = localizedMetadata("uz");

export default function Page() {
  return <Home locale="uz" />;
}
