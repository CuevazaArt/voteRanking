import { notFound } from "next/navigation";
import ForumThread from "@/components/ForumThread";

export const metadata = { title: "Hilo del foro" };

export default async function HiloPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const number = Number(id);
  if (!Number.isSafeInteger(number) || number < 1) notFound();
  return <ForumThread id={number} />;
}
