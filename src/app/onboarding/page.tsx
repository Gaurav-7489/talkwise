import { requireViewer } from "@/lib/server/viewer";
import { ProfileEditor } from "@/components/profile-form";
import { Logo } from "@/components/ui";
export default async function Page() {
  await requireViewer();
  return (
    <main id="main" className="onboarding-page">
      <Logo />
      <div className="onboarding-intro">
        <span className="eyebrow">Your learning journey starts here</span>
        <h1>Let’s get to know you.</h1>
        <p>Tell us what you’d like to learn and what you can share.</p>
      </div>
      <ProfileEditor onboarding />
    </main>
  );
}
