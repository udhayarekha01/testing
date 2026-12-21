# testing

## Styling conventions

- Colors, type, spacing, radius and shadows live in `styles/tokens.css`; use the variables, not literal values.
- Components and states live in `styles/base.css`. Keep 44px touch targets, visible focus, and a `prefers-reduced-motion` rule.
- Feedback goes in a `role="status"` / `role="alert"` region, with text and not color alone.
