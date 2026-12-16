# Sophidesk Frontend V2.1 verification

- 74/74 Node tests passed.
- Vite 6.4.6 production build passed; dist/ included.
- Chromium 131 browser smoke tests against mocked Backend V2 responses passed at desktop (1920×1000) and mobile (390×844): aligned filter toolbar, custom-date submit/reset, all-date ticket and inbox history requests, visibility of a prior-day call, suppression of empty email panel, and no mobile page overflow. Ticket table, ticket details, and inbox screenshots visually inspected.
- Public and built 3CX V27 XML remain byte-for-byte identical to supplied template.
- No live production backend, Microsoft Graph, 3CX, or actual assignment/notification delivery was tested in this frontend-only release. Existing backend V2 security and behavior are unchanged.
