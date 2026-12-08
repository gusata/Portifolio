import KeystaticApp from "./keystatic";

export const metadata = { title: "Editor", robots: { index: false, follow: false } };

export default function Layout() {
  return (
    <html lang="pt-BR">
      <body>
        <KeystaticApp />
      </body>
    </html>
  );
}
