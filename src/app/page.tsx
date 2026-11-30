import type { Metadata } from "next";
import HomeClient from "./HomeClient";

// The homepage's canonical lives here rather than in the root layout: layout
// metadata is inherited by every page under it, so canonical "/" there would
// tell Google that each freelancer profile is a copy of the homepage.
// page.tsx can't export metadata while it is a client component, hence this
// thin server wrapper around HomeClient.
export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

export default function HomePage() {
  return <HomeClient />;
}
