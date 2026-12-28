// Compares two values and returns a number indicating their relative order to decide how to search based on order
function compareValues(leftValue, rightValue) {
    // If both values are strictly equal, return 0 (indicating equality in all the values).
    if (leftValue === rightValue) {
        return 0;
    }
    // If the left value is less than the right value, return -1 (indicating left values of array is smaller).
    if (leftValue < rightValue) {
        return -1;
    }
    // If the left value is greater than the right value, return 1 (indicating left values of array is larger).
    if (leftValue > rightValue) {
        return 1;
    }

    throw new TypeError("Cannot determine order of values: leftValue and rightValue must be comparable. Please add a comparator"); // If the values are not comparable, throw an error indicating that a comparator is needed.
}

function search(sortedItems, target, compare = compareValues) {
    // Check if input is an array and if the comparator is a function, throwing errors if not.
    if (!Array.isArray(sortedItems)) {
        throw new TypeError("The first argument must be an array.");
    }

    if (typeof compare !== "function") {
        throw new TypeError("The comparator must be a function.");
    }

    let lowerBound = 0;
    let upperBound = sortedItems.length - 1;

    // Perform binary search iteratively until the lower bound exceeds the upper bound.
    while (lowerBound <= upperBound) {
        const middleIndex = Math.floor((lowerBound + upperBound) / 2);
        const comparison = compare(sortedItems[middleIndex], target);

        // NaN is a special case in JavaScript that can cause unexpected behavior, so we check for it explicitly
        // If the comparison result is not a number or is NaN, throw an error indicating that the comparator must return a number.
        if (typeof comparison !== "number" || Number.isNaN(comparison)) {
            throw new TypeError("The comparator must return a number.");
        }

        // If the comparison result is 0, it means the target has been found at the middle index, so return that index.
        if (comparison === 0) {
            return middleIndex;
        }

        // If the comparison result is less than 0, it means the target is greater than the middle value, so we adjust the lower bound to search in the upper half of the array.
        if (comparison < 0) {
            lowerBound = middleIndex + 1;
        }
        // If the comparison result is greater than 0, search the lower half.
        else {
            upperBound = middleIndex - 1;
        }
    }

    return -1;
}

// Compare a drink group by its name while leaving its versions outside the search key.
function compareDrinkNames(drinkGroup, targetName) {
    return compareValues(drinkGroup.name, targetName);
}

// Group parsed JSON rows by exact name without changing the source records.
function groupDrinkRecords(beverageRecords) {
    if (!Array.isArray(beverageRecords)) {
        throw new TypeError("Beverage records must be an array.");
    }

    const groupsByName = new Map(); // Use a Map to group beverage records by their name for efficient lookups and to maintain insertion order.

    // Iterate through each beverage record to group them by name.
    for (const beverage of beverageRecords) {
        if (!beverage || typeof beverage.name !== "string" || beverage.name.length === 0) {
            throw new TypeError("Each beverage record must have a non-empty name.");
        }

        // Check if a group for the beverage name already exists in the map. If not, create a new group and add it to the map.
        let drinkGroup = groupsByName.get(beverage.name);
        if (!drinkGroup) {
            drinkGroup = { name: beverage.name, versions: [] };
            groupsByName.set(beverage.name, drinkGroup);
        }

        // Keep each source row separate so its category and nutrition remain intact.
        drinkGroup.versions.push(beverage);
    }

    const drinkGroups = Array.from(groupsByName.values());
    // The binary search requires groups sorted by the same name ordering.
    drinkGroups.sort((leftGroup, rightGroup) =>
        compareValues(leftGroup.name, rightGroup.name)
    );

    return drinkGroups;
}

// Return the matching group index so its name and versions stay directly accessible.
function searchDrinkName(sortedDrinkGroups, targetName) {
    return search(sortedDrinkGroups, targetName, compareDrinkNames);
}

const searchApi = { search, groupDrinkRecords, searchDrinkName };

// Keep the Node API while exposing one namespaced entry point for the browser adapter.
if (typeof module !== "undefined" && module.exports) {
    module.exports = searchApi;
} else {
    globalThis.RestaurantMenuSearch = searchApi;
}
