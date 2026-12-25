# Hiten Patel - Portfolio Website

Personal portfolio of Hiten Patel, a Python and AI developer in Ahmedabad.

## Design

A near-black frame with off-white rounded canvases, heavy Inter Tight display type and one indigo accent.

- The hero sets the name in giant type. A "live call" card sits over it, and the intro transcribes itself inside the card like live captions, over a voice waveform that reacts to the cursor. "Replay intro" reads it aloud with the highlight following the spoken words.
- The hero has five scenes: the name, then AI agents, APIs, ML models and integrations, each with its own colour, card and text. A liquid blob follows the cursor and shows the next scene through it; a click or a tap floods the hero with that scene. Scenes live in `index.html` (`data-for`), their colours in `css/style.css` (`[data-scene]`).
- Headings rise word by word, the About lead lights up as it is scrolled, light panels open to full width and the experience line draws itself.
- Project cards stack as you scroll on wide screens. Each new card slides over the last, which shrinks and dims. Every card's browser window rises and settles as the card arrives, and a soft light follows the cursor. Cards only stack when they fit the screen height; otherwise they form a normal list.
- Smooth scrolling comes from Lenis. Without it, or with "reduce motion" on, the page uses native scrolling.
- **Ask this site**: visitors ask a question by voice or by typing ("What does Hiten build?", "Show me WellGenz", "Dark mode"). Their words appear as a live caption, the answer is read aloud with each word highlighted as it's spoken, and the page scrolls to the right section or project. It runs entirely in the browser (Web Speech API), with no server or API keys. Press `/` to open it from the keyboard.
- Light and dark themes follow the system setting, with a toggle in the header. The dark theme darkens the canvases.
- With "reduce motion" turned on in the OS, the intro appears instantly, nothing moves with the scroll, and the waveform stays still.

Typefaces: Inter Tight (headings) and Inter (body), from Google Fonts.

## Technologies

- HTML5, CSS3 (custom properties, grid), vanilla JavaScript
- [Lenis](https://github.com/darkroomengineering/lenis) 1.1.13 for smooth scrolling, loaded from jsDelivr
- Canvas 2D for the waveform
- Web Speech API (speech recognition and speech synthesis) for Ask this site; voice input works in Chrome, Edge and Safari, and every browser can type
- Formspree for the contact form

## Project structure

```
portfolio/
├── index.html          # Main page
├── thanks.html         # Shown after the contact form is sent
├── admin.html          # Lists contact messages saved in this browser
├── css/
│   └── style.css       # All styles, theme tokens at the top
├── js/
│   └── script.js       # Smooth scroll, hero, caption intro, waveform, project cards, Ask this site, nav, form
└── images/
    ├── web/            # Compressed WebP images used by the site
    └── hitenCV.pdf     # Resume
```

## Setup

No build step. Open `index.html` in a browser, or serve the folder with any static server:

```
python -m http.server
```

## Customizing

- Colours and type sizes: the `:root` block at the top of `css/style.css`
- Intro sentence: the `<h1 data-transcript>` in `index.html`
- Projects: each `<article class="pcard">` in `index.html`; give a new card the next `--i` number and a `data-project` id, and add an entry for it in the Ask this site `KB` list if visitors should be able to ask about it
- New images: add a WebP to `images/web/` (about 1400px wide for project screenshots)
- Ask this site answers: the `KB` list in `js/script.js`; each entry has trigger words (`keys`), the answer (`text`), optional spoken wording (`say`), buttons (`links`) and an action (`run`)

## Contact

Hiten Patel - [hp040912@gmail.com](mailto:hp040912@gmail.com)
