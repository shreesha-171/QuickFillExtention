const detectButton =
    document.getElementById(
        "detectButton"
    );


const results =
    document.getElementById(
        "results"
    );


const saveSection =
    document.getElementById(
        "saveSection"
    );


const saveButton =
    document.getElementById(
        "saveButton"
    );


const entryName =
    document.getElementById(
        "entryName"
    );


const status =
    document.getElementById(
        "status"
    );


const savedEntriesContainer =
    document.getElementById(
        "savedEntries"
    );


let detectedFields = [];



/* -----------------------------------------
   GET CURRENT TAB
----------------------------------------- */

async function getCurrentTab() {

    const tabs =
        await chrome.tabs.query({

            active: true,

            currentWindow: true

        });


    return tabs[0];

}



/* -----------------------------------------
   DETECT FORM
----------------------------------------- */

detectButton.addEventListener(
    "click",
    async () => {

        results.innerHTML =
            "<p>Detecting fields...</p>";


        saveSection.classList.add(
            "hidden"
        );


        const tab =
            await getCurrentTab();


        if (
            !tab ||
            !tab.id
        ) {

            results.innerHTML =
                "<p>Unable to access this page.</p>";

            return;

        }


        chrome.tabs.sendMessage(
            tab.id,

            {
                action:
                    "getFormFields"
            },

            (response) => {

                if (
                    chrome.runtime.lastError ||
                    !response
                ) {

                    results.innerHTML =
                        "<p>Cannot access this page.</p>";

                    return;

                }


                if (
                    !response.success ||
                    response.fields.length === 0
                ) {

                    results.innerHTML =
                        "<p>No form fields found.</p>";

                    return;

                }


                detectedFields =
                    response.fields;


                results.innerHTML =
                    "";


                detectedFields.forEach(
                    (field, index) => {

                        /*
                         * Don't display
                         * password fields.
                         */

                        if (
                            field.fieldType ===
                            "password"
                        ) {

                            return;

                        }


                        const div =
                            document.createElement(
                                "div"
                            );


                        div.className =
                            "field";


                        const checkbox =
                            document.createElement(
                                "input"
                            );


                        checkbox.type =
                            "checkbox";


                        checkbox.checked =
                            field.value.trim() !== "";


                        checkbox.dataset.index =
                            index;


                        const info =
                            document.createElement(
                                "div"
                            );


                        info.className =
                            "field-info";


                        const name =
                            document.createElement(
                                "div"
                            );


                        name.className =
                            "field-name";


                        name.textContent =
                            field.fieldType;


                        const value =
                            document.createElement(
                                "div"
                            );


                        value.className =
                            "field-value";


                        value.textContent =
                            field.value ||
                            "(empty)";


                        info.appendChild(
                            name
                        );


                        info.appendChild(
                            value
                        );


                        div.appendChild(
                            checkbox
                        );


                        div.appendChild(
                            info
                        );


                        results.appendChild(
                            div
                        );

                    }
                );


                saveSection.classList.remove(
                    "hidden"
                );

            }

        );

    }
);



/* -----------------------------------------
   SAVE ENTRY
----------------------------------------- */

saveButton.addEventListener(
    "click",
    async () => {

        const name =
            entryName.value.trim();


        if (!name) {

            showStatus(
                "Enter a name for this entry."
            );

            return;

        }


        const checkboxes =
            results.querySelectorAll(
                "input[type='checkbox']"
            );


        const selectedFields = [];


        checkboxes.forEach(
            checkbox => {

                if (
                    checkbox.checked
                ) {

                    const index =
                        Number(
                            checkbox.dataset.index
                        );


                    selectedFields.push({

                        fieldType:
                            detectedFields[
                                index
                            ].fieldType,

                        value:
                            detectedFields[
                                index
                            ].value

                    });

                }

            }
        );


        if (
            selectedFields.length === 0
        ) {

            showStatus(
                "Select at least one field."
            );

            return;

        }


        const stored =
            await chrome.storage.local.get(
                ["entries"]
            );


        const entries =
            stored.entries || [];


        const newEntry = {

            id: Date.now(),

            name: name,

            fields: selectedFields

        };


        entries.push(
            newEntry
        );


        await chrome.storage.local.set({

            entries: entries

        });


        showStatus(
            "✓ Entry saved successfully!"
        );


        entryName.value = "";


        saveSection.classList.add(
            "hidden"
        );


        loadSavedEntries();

    }
);



/* -----------------------------------------
   LOAD SAVED ENTRIES
----------------------------------------- */

async function loadSavedEntries() {

    const stored =
        await chrome.storage.local.get(
            ["entries"]
        );


    const entries =
        stored.entries || [];


    savedEntriesContainer.innerHTML =
        "";


    if (
        entries.length === 0
    ) {

        savedEntriesContainer.innerHTML =
            '<p class="empty">No saved entries yet.</p>';

        return;

    }


    entries.forEach(
        entry => {

            const div =
                document.createElement(
                    "div"
                );


            div.className =
                "saved-entry";


            const info =
                document.createElement(
                    "div"
                );


            info.className =
                "entry-info";


            const name =
                document.createElement(
                    "div"
                );


            name.className =
                "entry-name";


            name.textContent =
                entry.name;


            const count =
                document.createElement(
                    "div"
                );


            count.className =
                "entry-count";


            count.textContent =
                `${entry.fields.length} saved fields`;


            info.appendChild(
                name
            );


            info.appendChild(
                count
            );


            const fillButton =
                document.createElement(
                    "button"
                );


            fillButton.className =
                "fill-button";


            fillButton.textContent =
                "Fill";


            fillButton.addEventListener(
                "click",
                () => {

                    fillEntry(
                        entry
                    );

                }
            );


            const deleteButton =
                document.createElement(
                    "button"
                );


            deleteButton.className =
                "delete-button";


            deleteButton.textContent =
                "Delete";


            deleteButton.addEventListener(
                "click",
                () => {

                    deleteEntry(
                        entry.id
                    );

                }
            );


            div.appendChild(
                info
            );


            div.appendChild(
                fillButton
            );


            div.appendChild(
                deleteButton
            );


            savedEntriesContainer.appendChild(
                div
            );

        }
    );

}



/* -----------------------------------------
   FILL ENTRY
----------------------------------------- */

async function fillEntry(entry) {

    const tab =
        await getCurrentTab();


    if (
        !tab ||
        !tab.id
    ) {

        showStatus(
            "Unable to access this page."
        );

        return;

    }


    chrome.tabs.sendMessage(

        tab.id,

        {

            action:
                "fillForm",

            fields:
                entry.fields

        },

        response => {

            if (
                chrome.runtime.lastError ||
                !response
            ) {

                showStatus(
                    "Unable to fill this page."
                );

                return;

            }


            if (
                response.success
            ) {

                showStatus(
                    `✓ Filled ${response.filledCount} field(s)`
                );

            }

        }

    );

}



/* -----------------------------------------
   DELETE ENTRY
----------------------------------------- */

async function deleteEntry(id) {

    const stored =
        await chrome.storage.local.get(
            ["entries"]
        );


    const entries =
        stored.entries || [];


    const updated =
        entries.filter(
            entry =>
                entry.id !== id
        );


    await chrome.storage.local.set({

        entries: updated

    });


    loadSavedEntries();


    showStatus(
        "Entry deleted."
    );

}



/* -----------------------------------------
   STATUS
----------------------------------------- */

function showStatus(message) {

    status.textContent =
        message;


    setTimeout(
        () => {

            status.textContent =
                "";

        },
        2500
    );

}



/* -----------------------------------------
   INITIAL LOAD
----------------------------------------- */

loadSavedEntries();