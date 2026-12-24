import type { Metadata } from "next";
import HandoversContent from "./_components/HandoversContent";

export const metadata: Metadata = { title: "Handovers" };

const HandoversPage = () => {
  return <HandoversContent />;
};

export default HandoversPage;
