export function save(slug: string, message: string): void;
export function list(
  slug: string,
): { slug: string; received: string; message: string }[];
