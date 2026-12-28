THE SERVER MUST BE CREATED WITH index.html, NO OTHER FILE
* i forgot to start logging when i began the project, this is the 2nd half of my progress * 

Thurs Dec 17 2026:
Achieved data from this github repository: https://github.com/reisanar/datasets/tree/master
The program uses data from a csv file found online based off the Starbucks menu. The csv data was copied into a json by ai

Sat Dec 19 2026:
Removed the order button as the ordering functions will happen in the menu section.
Created action listeners with the place holder buttons in Menu that grays the page and ungrays when esc is pressed. The idea is a window will pop up to display more data
Created a pop up window that is paired with the animations of the graying out and is designed to show all the beverage data. The popup window is rounded and has an exit button “X” to close it. The escape button also closes it. Currently, it holds nothing but place holders

Sun Dec 20 2026:
Replace all the placeholders with items in starbucks.json
Created a localhost server to run the program to prevent it from going to catch when trying to display names from file since browser rejects starbucks.json when running index.html as a file in the browser 
Added a footnote to menu page to credit starbucks for using their drinks

Mon Dec 21 2026:
Updated .gitignore
Updated the popup window for each beverage so that is uses general format (still needs some more components), filled with placeholder information for the time being

Wed Dec 23 2026:
Inserted an order button and a drink size drop down in the drink information popup. Inserted three sizes user can choose from
Resized the drinks information window to remove empty space

Thurs Dec 24 2026:
Inserted the nutrition data in the place of all the placeholders in respect to the drinks, data changes depending on drink size selected if multiple sizes exist for the drink, otherwise it stays the same
Inserted an action listener for the order button, fades out the nutrition details and since its a mockup, it just says “Thx for using the mockup ;)”

Fri Dec 25 2026:
began working on the iterative binary search for the search functionality of the menu
Sat Dec 26 2026:
Modified initial algorithm to fit JSON data
Created an API in an ECMAScript module to make the search algorithm accessible to the browser, for when Menu.js needs to access search.js and allow use in node.js 
Made it so that calling the API uses methods from search.js
Created search behaviour to menu, calling the api and using search to enable the use of the search bar and only showing valid results based off what user searches
Searches via indexes, if index = -1, it lets user know that there is no drink based of that name, 33 indexes total
Connected the search API to the search behaviour

Mon Dec 28 2026:
Thorough testing for efficiency and security flaws
Published code to github as a repository
Published site as github pages
