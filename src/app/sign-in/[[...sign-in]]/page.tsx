import { SignIn } from "@clerk/nextjs";
import { clerkLight } from "@/lib/clerk-appearance";

export default function SignInPage() {
  return (
    <div className="theme-warm min-h-screen flex items-center justify-center bg-background">
      <SignIn appearance={clerkLight} />
    </div>
  );
}
