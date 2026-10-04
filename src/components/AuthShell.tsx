import Logo from "@/components/Logo";
import { cardClass, pageClass } from "@/styles/ui";

// The frame for sign in, sign up, password reset and the small one-message
// screens around them. The logo sits in the page's top bar — where it is on
// every other page — instead of inside the card, and the card is flat:
// a hairline border on paper, no drop shadow.
export default function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <div className={`${pageClass} flex flex-col`}>
      <header className="px-5 sm:px-8 h-16 flex items-center">
        <Logo />
      </header>
      <main className="flex-1 flex items-start sm:items-center justify-center px-4 pt-4 pb-12">
        <div className={`${cardClass} w-full max-w-md p-7 sm:p-10`}>{children}</div>
      </main>
    </div>
  );
}

/** Centred spinner + message, for the in-between states (signing in,
 *  verifying a link). Used inside AuthShell or on its own. */
export function AuthStatus({ icon, title, children }: { icon: React.ReactNode; title: string; children?: React.ReactNode }) {
  return (
    <div className="text-center" role="status">
      <div className="w-14 h-14 rounded-full bg-paper border border-line flex items-center justify-center mx-auto mb-5 text-ink">
        {icon}
      </div>
      <h1 className="font-bricolage text-xl font-bold text-ink mb-2">{title}</h1>
      {children}
    </div>
  );
}
