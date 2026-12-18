import type { Meta } from "@storybook/html-vite";

import { createExampleStory, renderLoadedHtml } from "../helpers";

const meta = {
  title: "Components/Checkboxes",
  render: renderLoadedHtml,
} satisfies Meta;

export default meta;

const docs = `
{{ checkboxes({
    "idPrefix": "checkbox",
    "name": "checkbox",
    "hint": {
        "text": "This is the hint text"
    },
    "items": [
        {
        "value": "option1",
        "text": "Option 1"
        },
        {
        "value": "option2",
        "text": "Option 2"
        },
        {
        "value": "option3",
        "text": "Option 3"
        }
    ]
}) }}
`;

export const Checkboxes = createExampleStory(
  "components/checkboxes.jinja",
  "checkboxes_examples",
  docs,
);
