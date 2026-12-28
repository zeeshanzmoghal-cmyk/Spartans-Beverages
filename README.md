# Spartans Beverages

Spartans Beverages is a mock online ordering system built as a portfolio project for the LPSS Computing Club Biweekly Projects System. It demonstrates a multi-page beverage menu and ordering experience. Placing an order currently displays a mock confirmation; it does not submit or save an order.

## Features

- Navigate between the Home, Menu, and Contact pages using the title bar.
- View mock contact information for a selected location.
- Search the beverage menu by name.
- View beverage preparation and nutrition information.
- Change the selected cup size and see the corresponding available information.
- Preview a mock order confirmation.

## Technology

- HTML, CSS, and JavaScript.
- Starbucks beverage data stored locally in JSON and converted from CSV with a JavaScript script.
- A project-specific binary search algorithm for exact drink-name matches, with partial-name filtering in the Menu.
- ECMAScript modules to make the search functions available in the browser.
- Node.js and Playwright for browser-based tests in [`tests/site.spec.js`](./tests/site.spec.js).

## Behaviour
- Runs the search algorithm each time a user types a letter for partial searching ability
- Sizes from JSON connect to the menu's "small", "medium", and "large" to display the information accordingly
- Almost every function is animated to improve user experience

##Search and menu data
The Menu searches as the user types. It tries an exact drink-name match with binary search; if there is no exact match, it shows drinks whose names contain the query, ignoring letter case.

The menu data is in Menu/functions/data/starbucks.json, with the CSV-to-JSON conversion script in Menu/functions/data/convert-csv-to-json.js. The size selector maps Small, Medium, and Large to the serving-size records available in the dataset.

## Project status
This is a mockup, not a live ordering service. It does not save orders, process payments, or connect to a delivery or pickup service. Those capabilities could be considered for future development.

The beverage data is used for demonstration; this project is not affiliated with or endorsed by Starbucks.
