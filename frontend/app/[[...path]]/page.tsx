import App from "../screen";
import { notFound } from "next/navigation";
export default async function Page({
  params,
}: {
  params: Promise<{ path?: string[] }>;
}) {
  const path = (await params).path?.join("/") || "";
  if (
    !/^(|login|signup|settings|home|library|history|admin|learn\/\d+)$/.test(
      path,
    )
  )
    notFound();
  return <App key={path} path={path} />;
}
