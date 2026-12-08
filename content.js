console.log("QuickFill content script loaded.");


/* -----------------------------------------
   FIELD IDENTIFICATION
----------------------------------------- */

function identifyField(field) {

    const text = (
        (field.name || "") + " " +
        (field.id || "") + " " +
        (field.placeholder || "") + " " +
        (field.getAttribute("aria-label") || "") + " " +
        (field.getAttribute("autocomplete") || "") + " " +
        (field.type || "")
    ).toLowerCase();


    /* Never handle passwords */

    if (field.type === "password") {
        return "password";
    }


    /* Email */

    if (
        text.includes("email") ||
        field.type === "email"
    ) {
        return "email";
    }


    /* Phone */

    if (
        text.includes("phone") ||
        text.includes("mobile") ||
        text.includes("telephone") ||
        text.includes("contact")
        || field.type === "tel"
    ) {
        return "phone";
    }


    /* First name */

    if (
        text.includes("first name") ||
        text.includes("firstname") ||
        text.includes("first_name") ||
        text.includes("fname") ||
        text.includes("given-name") ||
        text.includes("given name")
    ) {
        return "firstName";
    }


    /* Last name */

    if (
        text.includes("last name") ||
        text.includes("lastname") ||
        text.includes("last_name") ||
        text.includes("lname") ||
        text.includes("surname") ||
        text.includes("family-name")
    ) {
        return "lastName";
    }


    /* Full name */

    if (
        text.includes("full name") ||
        text.includes("fullname") ||
        text.includes("full_name")
    ) {
        return "fullName";
    }


    /* Address */

    if (
        text.includes("address") ||
        text.includes("street")
    ) {
        return "address";
    }


    /* City */

    if (
        text.includes("city") ||
        text.includes("town")
    ) {
        return "city";
    }


    /* State */

    if (
        text.includes("state") ||
        text.includes("province")
    ) {
        return "state";
    }


    /* Country */

    if (
        text.includes("country")
    ) {
        return "country";
    }


    /* Postal code */

    if (
        text.includes("postal") ||
        text.includes("postcode") ||
        text.includes("zip") ||
        text.includes("pincode") ||
        text.includes("pin code")
    ) {
        return "postalCode";
    }


    return "unknown";
}


/* -----------------------------------------
   GET FORM FIELDS
----------------------------------------- */

function getFormFields() {

    const fields = document.querySelectorAll(
        "input:not([type='password']), textarea, select"
    );


    const detectedFields = [];


    fields.forEach((field, index) => {

        detectedFields.push({

            index: index,

            type:
                field.type ||
                field.tagName.toLowerCase(),

            name:
                field.name || "",

            id:
                field.id || "",

            placeholder:
                field.placeholder || "",

            value:
                field.value || "",

            fieldType:
                identifyField(field)

        });

    });


    return detectedFields;
}


/* -----------------------------------------
   FILL FORM
----------------------------------------- */

function fillForm(savedFields) {

    const fields = document.querySelectorAll(
        "input:not([type='password']), textarea, select"
    );


    let filledCount = 0;


    savedFields.forEach(savedField => {

        if (!savedField.value) {
            return;
        }


        for (const field of fields) {

            const currentType =
                identifyField(field);


            if (
                currentType === savedField.fieldType
            ) {

                /*
                 * Don't overwrite a field
                 * that already contains data.
                 */

                if (
                    field.value &&
                    field.value.trim() !== ""
                ) {
                    continue;
                }


                setFieldValue(
                    field,
                    savedField.value
                );


                filledCount++;

                break;
            }

        }

    });


    return filledCount;
}


/* -----------------------------------------
SET FIELD VALUE
----------------------------------------- */

function setFieldValue(field, value) {

    /*
     * Use the native setter so frameworks
     * such as React can detect the change.
     */

    const prototype =
        Object.getPrototypeOf(field);


    const descriptor =
        Object.getOwnPropertyDescriptor(
            prototype,
            "value"
        );


    if (
        descriptor &&
        descriptor.set
    ) {

        descriptor.set.call(
            field,
            value
        );

    } else {

        field.value = value;

    }


    field.dispatchEvent(
        new Event(
            "input",
            {
                bubbles: true
            }
        )
    );


    field.dispatchEvent(
        new Event(
            "change",
            {
                bubbles: true
            }
        )
    );

}


/* -----------------------------------------
MESSAGE HANDLER
----------------------------------------- */

chrome.runtime.onMessage.addListener(
    (message, sender, sendResponse) => {

        /* Detect fields */

        if (
            message.action ===
            "getFormFields"
        ) {

            const fields =
                getFormFields();


            sendResponse({

                success: true,

                fields: fields

            });

        }


        /* Fill form */

        if (
            message.action ===
            "fillForm"
        ) {

            const count =
                fillForm(
                    message.fields
                );


            sendResponse({

                success: true,

                filledCount: count

            });

        }


        return true;

    }
);