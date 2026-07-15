import { useEffect, useState } from "react";

function normalize(hash: string): string {
  const clean = hash.replace(/^#/, "");
  return clean === "" ? "/dashboard" : clean;
}

export function useHashRoute(): [string, (path: string) => void] {
  const [route, setRoute] = useState<string>(() =>
    normalize(window.location.hash)
  );

  useEffect(() => {
    const onHashChange = () => setRoute(normalize(window.location.hash));
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  const navigate = (path: string) => {
    window.location.hash = path;
  };

  return [route, navigate];
}
