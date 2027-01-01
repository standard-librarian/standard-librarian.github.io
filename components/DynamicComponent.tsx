import dynamic from "next/dynamic";
import { getWidgetById } from "@/lib/widget-queries";
import type { WidgetDef } from "@/types/widget";

const DynamicComponentClient = dynamic(
  () => import("@/components/DynamicComponentClient").then((m) => m.DynamicComponentClient),
  { ssr: false }
);

export async function DynamicComponent({ id }: { id: string }) {
  const comp = await getWidgetById(id);
  if (!comp || comp.status !== "approved") return null;

  const definition = JSON.parse(comp.definition) as WidgetDef;
  return <DynamicComponentClient definition={definition} />;
}
