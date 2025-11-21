import { QuebonJoinForm } from "@/components/auth/quebon-join-form";

export default function QuebonJoinPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/50">
      <div className="w-full max-w-md p-8">
        <QuebonJoinForm />
      </div>
    </div>
  );
}

