import "./globals.css";
export const metadata = { title: "ScopeProof", description: "Turn a project request into a brief you can check." };
export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
