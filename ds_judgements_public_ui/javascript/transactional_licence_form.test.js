import { beforeEach, describe, expect, it, jest } from "@jest/globals";

import {
    goToFirstErrorField,
    setupPreviousButton,
    setupTogglableFields,
} from "./transactional_licence_form";

const LICENCE_HOLDER_NAME_SELECTOR = "#div_id_contact-licence_holder_lastname";
const LICENCE_HOLDER_EMAIL_SELECTOR = "#div_id_contact-licence_holder_email";
const ALTERNATIVE_CONTACT_SELECTOR =
    "#div_id_contact-alternative_contact input";
const PREVIOUS_BUTTON_SELECTOR = "#transactional-licence-form-previous-button";

function setUpTogglableFieldsFixture(checkedValue) {
    document.body.innerHTML = `
    <div id="div_id_contact-licence_holder_lastname"></div>
    <div id="div_id_contact-licence_holder_email"></div>
    <div id="div_id_contact-alternative_contact">
      <input type="radio" value="Yes" name="contact-alternative_contact"
        ${checkedValue === "Yes" ? "checked" : ""} />
      <input type="radio" value="No" name="contact-alternative_contact"
        ${checkedValue === "No" ? "checked" : ""} />
    </div>
  `;
}

function setUpPreviousButtonFixture() {
    document.body.innerHTML = `
    <form id="transactional-licence-form-form">
      <button
        id="transactional-licence-form-previous-button"
        type="button"
        name="wizard_goto_step"
        value="previous-page"
      >
        Previous
      </button>
    </form>
  `;

    const form = document.querySelector("form");
    form.requestSubmit = jest.fn();
    return form;
}

describe("setupTogglableFields", () => {
    it("shows the licence holder fields when 'Yes' is initially selected", () => {
        setUpTogglableFieldsFixture("Yes");

        setupTogglableFields();

        expect(
            getComputedStyle(
                document.querySelector(LICENCE_HOLDER_NAME_SELECTOR),
            ).display,
        ).toBe("block");
        expect(
            getComputedStyle(
                document.querySelector(LICENCE_HOLDER_EMAIL_SELECTOR),
            ).display,
        ).toBe("block");
    });

    it("hides the licence holder fields when 'No' is initially selected", () => {
        setUpTogglableFieldsFixture("No");

        setupTogglableFields();

        expect(
            getComputedStyle(
                document.querySelector(LICENCE_HOLDER_NAME_SELECTOR),
            ).display,
        ).toBe("none");
        expect(
            getComputedStyle(
                document.querySelector(LICENCE_HOLDER_EMAIL_SELECTOR),
            ).display,
        ).toBe("none");
    });

    it("updates the fields when the selected option changes", () => {
        setUpTogglableFieldsFixture("No");
        setupTogglableFields();
        const yesRadio = document.querySelector(
            `${ALTERNATIVE_CONTACT_SELECTOR}[value='Yes']`,
        );

        yesRadio.checked = true;
        yesRadio.dispatchEvent(new Event("change"));

        expect(
            getComputedStyle(
                document.querySelector(LICENCE_HOLDER_NAME_SELECTOR),
            ).display,
        ).toBe("block");
        expect(
            getComputedStyle(
                document.querySelector(LICENCE_HOLDER_EMAIL_SELECTOR),
            ).display,
        ).toBe("block");
    });

    it("identifies the fields controlled by each option", () => {
        setUpTogglableFieldsFixture();

        setupTogglableFields();

        document
            .querySelectorAll(ALTERNATIVE_CONTACT_SELECTOR)
            .forEach((control) => {
                expect(control.getAttribute("aria-controls")).toBe(
                    "div_id_contact-licence_holder_lastname div_id_contact-licence_holder_email",
                );
            });
    });

    it("does nothing when the form fields are absent", () => {
        document.body.innerHTML = "";

        expect(() => setupTogglableFields()).not.toThrow();
    });

    it("only sets up fields within the supplied root", () => {
        setUpTogglableFieldsFixture("No");
        const documentNameField = document.querySelector(
            LICENCE_HOLDER_NAME_SELECTOR,
        );
        const root = document.createElement("div");
        root.innerHTML = document.body.innerHTML;
        root.querySelector("input[value='Yes']").checked = true;
        root.querySelector("input[value='No']").checked = false;

        setupTogglableFields(root);

        expect(
            getComputedStyle(root.querySelector(LICENCE_HOLDER_NAME_SELECTOR))
                .display,
        ).toBe("block");
        expect(documentNameField.style.display).toBe("");
    });
});

describe("setupPreviousButton", () => {
    it("shows the previous button", () => {
        setUpPreviousButtonFixture();

        setupPreviousButton();

        expect(
            document.querySelector(PREVIOUS_BUTTON_SELECTOR).style.display,
        ).toBe("inline");
    });

    it("includes the previous step when submitting the form", () => {
        const form = setUpPreviousButtonFixture();

        setupPreviousButton();
        document.querySelector(PREVIOUS_BUTTON_SELECTOR).click();

        expect(form.requestSubmit).toHaveBeenCalledTimes(1);
        expect(new FormData(form).get("wizard_goto_step")).toBe(
            "previous-page",
        );
    });

    it("does nothing when the button is absent", () => {
        document.body.innerHTML =
            '<form id="transactional-licence-form-form"></form>';

        expect(() => setupPreviousButton()).not.toThrow();
    });

    it("does nothing when the button has no associated form", () => {
        document.body.innerHTML = `
      <button id="transactional-licence-form-previous-button" type="button">
        Previous
      </button>
    `;

        expect(() => setupPreviousButton()).not.toThrow();
    });
});

describe("goToFirstErrorField", () => {
    beforeEach(() => {
        document.body.innerHTML = `
      <div class="govuk-error-message" tabindex="-1">This is an error</div>
    `;
        window.scrollTo = jest.fn();
        Object.defineProperty(window, "scrollY", {
            configurable: true,
            value: 120,
        });
        document.querySelector(".govuk-error-message").getBoundingClientRect =
            jest.fn(() => ({ top: 500 }));
    });

    it("scrolls to the error message and focuses it", () => {
        goToFirstErrorField();

        expect(document.activeElement).toBe(
            document.querySelector(".govuk-error-message"),
        );
        expect(window.scrollTo).toHaveBeenCalledWith({
            top: 540,
            behavior: "instant",
        });
    });

    it("does not scroll or focus when there are no errors", () => {
        document.body.innerHTML = "<form><input /></form>";

        expect(() => goToFirstErrorField()).not.toThrow();
        expect(window.scrollTo).not.toHaveBeenCalled();
    });

    it("focuses only the first error when there are multiple errors", () => {
        document.body.insertAdjacentHTML(
            "beforeend",
            '<div class="govuk-error-message" tabindex="-1">Another error</div>',
        );

        goToFirstErrorField();

        expect(document.activeElement).toBe(
            document.querySelector(".govuk-error-message"),
        );
    });
});
