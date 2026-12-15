import { SignUp } from "@clerk/nextjs";
import { clerkLight } from "@/lib/clerk-appearance";

export default function SignUpPage() {
  return (
    <div className="theme-warm min-h-screen flex items-center justify-center bg-background">
      <SignUp appearance={clerkLight} />
    </div>
  );
}
