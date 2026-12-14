import { Suspense } from "react";
import { AttendancePage } from "@/features/attendance/AttendancePage";

export default function Page() {
  return (
    <Suspense fallback={null}>
      <AttendancePage />
    </Suspense>
  );
}

