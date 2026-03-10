# Unicode Character Creator

A simple web tool that converts images into Unicode text art. You can either draw something directly on a canvas or upload an image, and the tool will turn it into characters you can copy and paste anywhere.

## What it does

- Lets you draw freehand on a canvas using a brush with adjustable size and color
- Supports image uploads via file picker or drag-and-drop
- Converts the drawing or image into one of three Unicode art styles:
  - Block elements (uses characters like `█▓▒░`)
  - Braille patterns (uses Unicode braille dots for higher detail)
  - ASCII art (uses standard characters like `.:-=+*#%@`)
- You can set the output width in characters (default is 80)
- One-click copy to clipboard
- Dark and light theme with toggle, preference saved in local storage

## How to use

1. Open `index.html` in a browser.
2. Pick the **Draw** tab to sketch something, or the **Upload Image** tab to load a picture.
3. If drawing, use the toolbar to change brush size, color, toggle the eraser, or clear the canvas.
4. Choose your preferred output style and width from the controls below.
5. Click **Convert to Unicode**.
6. The generated text art shows up at the bottom. Hit **Copy** to grab it.

## Project structure

```
Unicode Character Creator/
  index.html   - Main page with the UI
  script.js    - All the logic (drawing, image loading, conversion algorithms, theme toggle)
  style.css    - Styling with CSS variables for dark/light themes
```

## Technical notes

- Pure HTML, CSS, and vanilla JavaScript. No dependencies or build steps.
- The conversion works by scaling the source canvas down to the target character width, extracting grayscale luminance values per pixel, and mapping those to the appropriate character set.
- For braille mode, a 2x4 pixel block is encoded into a single braille character using the standard Unicode braille patterns starting at U+2800. This gives roughly double the horizontal and quadruple the vertical resolution compared to other modes.
- The output is trimmed on all sides to remove blank rows/columns before displaying.
- Touch events are supported so it works on mobile too.

## Running it

No server needed. Just open `index.html` in any modern browser and it works out of the box.
