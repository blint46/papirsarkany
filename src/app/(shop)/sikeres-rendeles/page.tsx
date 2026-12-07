import { Suspense } from "react";
import SuccessfulOrder from "~/components/successful-order";

export default function SuccessfulOrderPage() {
  return (
    <Suspense fallback={null}>
      <SuccessfulOrder />
    </Suspense>
  );
}
