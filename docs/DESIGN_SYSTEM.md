# Rasad Admin Design System

## Brand direction

Rasad Admin is a restrained, operational dashboard for grocery inventory and delivery teams. The visual language prioritizes speed, clarity, and trust over decoration.

## Color palette

| Token              | Light     | Dark      | Use                                    |
| ------------------ | --------- | --------- | -------------------------------------- |
| Primary            | `#166344` | `#4DAA82` | Navigation accents and primary actions |
| Primary foreground | `#FFFFFF` | `#07130D` | Text on primary surfaces               |
| Accent             | `#C58A2A` | `#DDB15E` | Selected and warning emphasis          |
| Background         | `#F7F8F6` | `#0D1511` | Application canvas                     |
| Surface            | `#FFFFFF` | `#141D18` | Cards and panels                       |
| Elevated surface   | `#FFFFFF` | `#1A261F` | Menus and dialogs                      |
| Text               | `#17201B` | `#EDF3EF` | Primary text                           |
| Muted text         | `#66736C` | `#A6B5AC` | Secondary text                         |
| Border             | `#DFE5E1` | `#2B3831` | Dividers and controls                  |
| Success            | `#238B57` | `#55B985` | Delivered and positive states          |
| Warning            | `#B7791F` | `#DDAA52` | Attention and low stock                |
| Danger             | `#C43D3D` | `#E66A6A` | Errors and destructive actions         |
| Information        | `#2D69B3` | `#77A7DD` | Informational states                   |

## Typography

- Interface: Geist or Inter, with system fallbacks.
- Numerals and operational data: Geist/Inter tabular numerals.
- Urdu: Noto Nastaliq Urdu when locale-specific rendering is enabled.
- Heading: semibold, tight tracking.
- Body: regular, 14–16px.
- Caption and labels: medium, 12–13px.

## Spacing

Use 4, 8, 12, 16, 24, and 32px as the standard scale. No arbitrary spacing between primitive components.

## Radius

- Small controls: 6px
- Cards and inputs: 8px
- Dialogs and drawers: 12px
- Pills and status badges: 999px

## Elevation

- Level 1: `0 1px 2px rgba(20, 33, 26, 0.05)` for cards
- Level 2: `0 8px 24px rgba(20, 33, 26, 0.10)` for menus and drawers
- Dialog: `0 20px 48px rgba(20, 33, 26, 0.16)`
- Dark mode uses borders in addition to subtle shadow for separation.

## Icon style

Use Lucide icons with 1.75px stroke, 16px default controls, and 20px navigation or empty states. Do not mix icon families or use emoji.

## Motion

Motion lasts 150ms for controls, 200ms for panels, and 300ms maximum for route transitions. Use ease-out. Honor `prefers-reduced-motion` and provide no motion when requested.

## Data and forms

- Tables use 48–56px rows, compact 12–14px text, visible borders, and restrained hover surfaces.
- Forms use 40–44px controls, 8px radius, and persistent labels; inline errors sit directly below fields.
- Charts use 1.5px lines, subtle fills, 8px tooltip radius, and no gradients.
- Status badges use a neutral label plus a semantic text color and light semantic background.
