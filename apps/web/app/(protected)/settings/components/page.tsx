import { notFound } from "next/navigation";
import { Preview } from "./preview";

export default function ComponentPreview() {
  if (process.env.NODE_ENV !== "development" && process.env.CIPHERLAB_COMPONENT_PREVIEW !== "true") notFound();
  return <Preview />;
}
