import { Suspense } from "react";
import WebhookDeliveriesTable from "@/components/dashboard/WebhookDeliveriesTable";

export default function WebhooksPage() {
  return (
    <Suspense>
      <WebhookDeliveriesTable />
    </Suspense>
  );
}
