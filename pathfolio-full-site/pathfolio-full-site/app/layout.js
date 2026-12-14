import "./globals.css";
import Nav from "../components/Nav";

export const metadata = {
  title: "Pathfolio",
  description: "Your portfolio and your next job, in one place.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <Nav />
        <main className="wrap">{children}</main>
      </body>
    </html>
  );
}
