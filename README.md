# testing

## Styling conventions

- Design tokens (colors, type scale, spacing, radius) live in `styles/tokens.css`; use them via `var(--...)` and never hard-code values in pages.
- Shared components (buttons, form fields, cards, nav, status messages) live in `styles/base.css`.
- Every page links both stylesheets, uses semantic HTML, a skip link, labelled form controls and `aria-live` regions for feedback.
- Below 768px the layout is a single column; animations are disabled under `prefers-reduced-motion`.
