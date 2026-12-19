import type { Meta } from "@storybook/html-vite";

import { createExampleStory, renderLoadedHtml } from "../helpers";

const meta = {
  title: "Components/Contents",
  render: renderLoadedHtml,
} satisfies Meta;

export default meta;

const docs = `
  {% call contents(title="On this page") %}
    <ul>
      <li>
        <a href="#section-what">What Find Case Law does</a>
      </li>
      <li>
        <a href="#section-pages">Pages in this section</a>
      </li>
    </ul>
  {% endcall %}
`;

export const Contents = createExampleStory(
  "components/contents.jinja",
  "contents_examples",
  docs,
);
