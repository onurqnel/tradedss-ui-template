import { useInView } from "motion/react";
import { useRef, type ReactNode } from "react";

import { Contact } from "./contact";
import { Features } from "./features";
import { Hero } from "./hero";
import { Pricing } from "./pricing";

// A section below the features mounts once half in view, so its animations start when it is
// seen; until then it holds a window's height.
function OnceInView({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useInView(ref, { once: true, amount: 0.5 });
  return (
    <div ref={ref} className={seen ? undefined : "min-h-svh"}>
      {seen && children}
    </div>
  );
}

// The Home page: its sections in order. A mock section goes by deleting its line here.
export function Home() {
  return (
    <>
      <Hero />
      <Features />
      <OnceInView>
        <Pricing />
      </OnceInView>
      <OnceInView>
        <Contact />
      </OnceInView>
    </>
  );
}
