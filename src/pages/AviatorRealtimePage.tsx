import { useEffect } from "react";
import AviatorPage from "./AviatorPageImpl";

export default function AviatorRealtimePage() {
  useEffect(() => {
    document.title = "Aviator - JustzRoyale";
  }, []);
  return <AviatorPage />;
}
