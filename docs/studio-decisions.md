# Studio design decisions

## Optional refinements

Implemented on 2026-12-18.

Keep the category controls as the starting point. Once a modification is selected, offer a collapsed **Add details** / **Ajouter des précisions** field above the build summary. Leave it empty by default. Keep the left toolbar unchanged and the generated instructions read-only.

For example, someone choosing satin green paint and silver wheels could add “Keep the roof and mirror caps black.”

Show the refinements in the review alongside the selected changes. Users can return to the build to edit or clear them. Include them in the same confirmed image request, preserving the instructions to keep the vehicle, camera angle, background and untouched parts consistent. Typing never sends a request. Auto preview waits until the field is closed.

## AI previews

Local filters cannot reliably show part geometry, reflections or material changes. Use an optional lower-quality image request on compatible providers. Show the model, cost warning and photos before sending. Explicit consent for automatic previews lasts only for the current source, references, mask and connection. Preserve the choice to keep the draft as a version or review a fresh final edit from the same source.
