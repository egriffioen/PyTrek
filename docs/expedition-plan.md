# Expedition plan: the whole park (draft, 11/29/2026)

The park map students land on after signing in (`/expeditions`) has one
region of Pythonia National Park per expedition. Only **Web Crawling** is
built; the others are placeholders ("coming soon") listed in
[src/lib/park.ts](../src/lib/park.ts). This plan gives every CS 111 topic a
home and sketches a story and game for each expedition. Nothing here is built
yet, and every name is a working title.

**Coverage:** every topic in the course schedule and topic list
([research notes](../research/cs111/topics.md), private) is placed below. Those
notes come from the course's topic folders and schedule, not from a full read
of every lecture and lab, so a topic split across weeks could be grouped
differently once each expedition is planned in detail.

| # | Place | Expedition | CS 111 topics | Course weeks |
|---|---|---|---|---|
| 1 | Trailhead Meadow | Python Basics | getting started and setup, Python basics (variables, types), console input/output, strings | 1–2 |
| 2 | Whispering Forest | Decisions and Loops | booleans and conditionals, while loops, for loops | 2 |
| 3 | The Cliffs | Functions and Testing | functions, errors, debugging, intro to testing, doctest, pytest, docstrings, type hints, abstraction, modularity | 2–5, 8 |
| 4 | Tide Pools and Lighthouse | Lists, Dictionaries, and Files | lists, slicing, dictionaries, tuples, comprehensions, file input/output, command-line arguments, binary and hexadecimal | 2–5 |
| 5 | Painted Arches | Images | images (byuimage: pixels, filters, grids) | 5 |
| 6 | Mesa Dunes | Objects and Classes | classes, object-oriented design, inheritance, interfaces, special `__methods__`, polymorphism, Big O | 6–7 |
| 7 | River Rapids | Functions as Values | random numbers, higher-order functions, lambdas, decorators, composition, mutability | 8–9 |
| 8 | Echo Caverns | Recursion and Data Structures | recursion, linked lists, merge sort, tree recursion, trees, backtracking | 9–11 |
| 9 | The Mountain | Web Crawling (built) | regex, programming languages, HTML and BeautifulSoup, the web and HTTP, data visualization, URLs, robots.txt, scraping and crawling | 12–14 |
| (finale) | Night Sky Campfire | Final review (optional) | a last boss mixing every expedition, like the Final Programming Assessment | 15 |

## Story and game sketches

**1. Trailhead Meadow: Python Basics.** Your first day as a junior ranger: set
up your gear, fill out your ranger ID card with `input()` and `print()`, and
format name tags and trail signs with strings. *Game:* the radio dispatch
desk, where messages come in and you send the right replies, faster each
round. *Boss:* a garbled radio storm; fix every message before the hikers head
out.

**2. Whispering Forest: Decisions and Loops.** A scout dog runs off into the
forest. Forks in the trail are `if/elif/else`, a loop trail brings you back to
where you started, and you count trees and tracks with loops. *Game:* write the
directions the dog follows; wrong conditions send it in circles. *Boss:* the
forest maze at dusk.

**3. The Cliffs: Functions and Testing.** Every piece of climbing gear is a
function, and nothing goes up the cliff untested. Find the frayed rope
(debugging), read the warning tags (errors), and write the inspector's checks
(doctest and pytest), with clear labels (docstrings and type hints). *Game:*
gear inspection; each broken item is a buggy function to fix. *Boss:* the
climb, where untested gear fails partway up.

**4. Tide Pools and Lighthouse: Lists, Dictionaries, and Files.** A marine
survey: count creatures in each pool (lists), catalog species
(dictionaries), record positions (tuples), read old survey logs from files,
and filter with comprehensions. The lighthouse keeper sends messages in binary
flashes. *Game:* finish the survey before high tide. *Boss:* the keeper's old
logbook, years of messy files combined into one report.

**5. Painted Arches: Images.** The park's famous sunset photos of the arches
have faded. Restore them, make visitor-center posters, and build a photo booth
with filters. *Game:* a restoration contest, matching each "before" photo to an
"after" target. *Boss:* a ruined panorama that needs every filter you've
written.

**6. Mesa Dunes: Objects and Classes.** A wildlife station on the mesa. Design
an `Animal` class, then birds, lizards, and foxes that each move and speak
differently (polymorphism), with special `__methods__` for their field cards.
Wind blows sand across a grid of dunes, like Project 02's falling sand. *Game:*
a dune simulator where your classes decide how sand, water, and animals move;
Big O shows up when the grid gets big and slow. *Boss:* a sandstorm, where the
simulation has to keep up as the grid grows.

**7. River Rapids: Functions as Values.** Run a rafting company: sort trips
with `key=lambda`, build routes by combining functions, wrap every trip in a
safety-check decorator, and roll random water levels. A shared gear list that
one guide changes surprises everyone (mutability). *Game:* plan the day's
trips under random conditions. *Boss:* flood day, re-planning every trip with
one higher-order function.

**8. Echo Caverns: Recursion and Data Structures.** A cave rescue. Caves inside
caves call for recursion, a rope of anchor points is a linked list, supplies
need sorting fast (merge sort), the cave branches like a tree, and the way out
takes backtracking, as in the mazes project. *Game:* map the cavern one chamber
at a time. *Boss:* the deepest chamber, a maze you escape by backtracking.

**9. The Mountain: Web Crawling.** *The Case of the Missing Trail Markers*
(built; see [story-outline.md](story-outline.md)).

**Finale (optional): Night Sky Campfire.** A last boss mixing questions from
every expedition, under the whole park's night sky.

## Other places considered
Coral reef, glacier, volcano or crater, hoodoos (rock pillars), slot canyon,
marsh, prairie, hot springs, geyser (a good fit for random numbers), fire
lookout tower (Big O: how far things grow, seen from up high), footbridges
(links between places), and the northern lights.
