// EMAScript module for browser search functionality in the restaurant menu application.
// EMAScript is a standardized module system for JavaScript that allows for modular code organization and reuse across different environments, including browsers and Node.js.
import "./search.js"; // Import the search.js module to ensure that the search functions are available in the browser environment.

const searchApi = globalThis.RestaurantMenuSearch; // Access the search API from the global namespace, which should have been set up by the imported search.js module.

// Check if the search API is available in the global namespace. If not, throw an error to indicate that the browser search API could not be initialized.
if (!searchApi) {
    throw new Error("The browser search API could not be initialized.");
}

export const { search, groupDrinkRecords, searchDrinkName } = searchApi; // Export the search functions from the search API for use in other parts of the application.
