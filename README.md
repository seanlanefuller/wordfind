# Word Find

A Word Find puzzle game built as a Progressive Web App (PWA).

![Word Find PWA](icon.png)

## Features

- **Progressive Web App**: Installable on mobile and desktop for an app-like experience.
- **Dynamic Grid**: Generates a 12x12 grid with words placed in all 8 directions.
- **Interactive UI**: Supports both drag-to-select and tap-to-select interactions (Touch & Mouse).
- **Dictionary Integration**: Click on the target word to view its definition via the Free Dictionary API.
- **Micro-animations**: Smooth transitions, haptic feedback, and a confetti celebration upon winning.
- **Sound Effects**: Retro-style audio fanfares using the Web Audio API.

## How to Play

1.  **Open** `index.html` in any modern web browser or serve it locally.
2.  **Find** the word shown at the top of the screen in the grid.
3.  **Select** the word by:
    -   Dragging from the first letter to the last (or vice versa).
    -   Tapping/Clicking the first letter and then the last letter.
4.  **Pass** if you're stuck on a word to see the next one.
5.  **Win** by finding all the words in the puzzle!

## Development

This project is a static web application and does not require a build step.

### Local Development
To run locally with full PWA features (like service workers if added in the future), it is recommended to use a local server:
```bash
# Example using Python
python3 -m http.server 8000
```
Then visit `http://localhost:8000`.

## License

This project is licensed under the **GNU General Public License v3.0**. See [LICENSE.md](LICENSE.md) for details.

## Credits

Created by **Sean Lane Fuller**.
Words sourced from `words.txt`.
Definitions provided by [Free Dictionary API](https://dictionaryapi.dev/).
