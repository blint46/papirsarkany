import Image from "next/image";
import useMedia from "use-media";
import { expect, test } from "vitest";

test("debug interop", async () => {
  const source = await fetch(import.meta.url).then((r) => r.text());
  console.log("=== TRANSFORMED TEST SOURCE ===");
  console.log(source.slice(0, 2000));
  console.log("=== RUNTIME VALUES ===");
  console.log("next/image:", typeof Image, Object.keys(Image ?? {}));
  console.log("use-media:", typeof useMedia, Object.keys(useMedia ?? {}));
  expect(true).toBe(true);
});
