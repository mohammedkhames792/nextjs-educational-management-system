import { TeacherProfile } from "@/features/teachers/TeacherProfile";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <TeacherProfile teacherId={id} backHref="/teachers" />;
}

