const STORYBOOK_SERVER =
  import.meta.env.STORYBOOK_SERVER || "http://localhost:3000";

export default async function renderComponentHtml(
  template: string,
  macro: string,
): Promise<string> {
  const response = await fetch(`${STORYBOOK_SERVER}/storybook-render`, {
    method: "POST",
    headers: { "Content-Type": "text/plain;charset=UTF-8" },
    body: JSON.stringify({ template, macro }),
  });

  if (!response.ok) {
    throw new Error(`Server error: ${await response.text()}`);
  }

  return response.text();
}
