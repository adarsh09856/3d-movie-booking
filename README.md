# 3d-movie-booking

Open **Start Cinema.cmd** on Windows, or run `npm ci` followed by `npm start` with Node.js 22.13 or later. Visit [Nocturne](http://127.0.0.1:4176/). To play the trailer in the theatre, place an authorized H.264/AAC file at public/doomsday.mp4 before starting the server. The trailer and promotional reels are excluded from this repository.

## Deploy to Vercel

Import this repository at its root with the Other preset. Leave build settings at their repository defaults. To check the same output locally, run `npm ci --include=dev` and `npm run build`, then serve `dist` over localhost.

This build runs in the browser. Tickets and seat reservations persist in that browser only. No payment is processed. The local Node server described below retains its SQLite booking system.

For in-theatre playback set `CINEMA_VIDEO_URL` before building to a public HTTPS link to an authorized MP4. The host must allow cross-origin video use from your website and should support byte ranges. This address is visible to visitors. Alternatively, build locally with the authorized file at `public/doomsday.mp4`. Without either source the screen shows the movie title and the official trailer opens separately.

## Try it

1. Change the showtime or keep the default evening screening. The six demonstration venues use India time.
2. Tap any available red seat to fly to its viewpoint. Drag the theatre around the screen to look around, or use the mouse wheel to zoom. **Back to seats** lets you add another. **Best pair** replaces your selection with two adjacent seats.
3. On mobile, tap a price to jump to Classic, Prime, Club or Recliner rows. Scroll the seats under the screen to preview individual seats. **Seat map** lets you select seats by row and number. Choose **View from** to preview the last seat. A seat chip lets you return to its view or remove it.
4. Add snacks or skip them. Review the price and confirm a simulated payment. The ticket is saved under **My tickets** in this browser. Use **Save or print ticket** to open the print dialog and save a PDF.

## Scope

The supplied 1080p trailer runs locally from `public/doomsday.mp4`. The cinema maps video frames directly onto the 3D screen. The house lights stay off. The lighting follows a 24 Hz colour track from four regions of the trailer. For another clip, run `python projection.py` in Website with FFmpeg installed to refresh the track. The aisle markers remain dim and the overhead seating view uses extra fill light for readability. Playback starts muted. The first theatre or seat click enables stereo sound with directional movement and room reflections. Use the speaker button to mute or unmute. The original file contains two channels. The [official trailer link](https://www.youtube.com/watch?v=irVNGjRFZGk) is separate and opens only on request. The media file is excluded from Git. On a fresh clone, place an authorized H.264/AAC MP4 at that path.

## Camera

**Overview** shows the complete room. **Top** reveals the seat rows. **Stage** looks back at the audience. **Aisle** gives an oblique view. In **Orbit**, drag horizontally to circle the room and vertically to change elevation. Other perspectives let you look around freely. Wheel or pinch to zoom. Use arrow keys, plus, minus and Home when the canvas is focused. Double-click an empty area to recenter the current camera. **Tour** takes you down the left aisle to the view from F7 without reserving the seat.

## Demo bookings

The server stores demo bookings in bookings.sqlite and uses an HTTP-only browser cookie to find tickets. Clearing cookies removes access to that browser's history. A database constraint prevents selling the same seat twice for a show. The server recalculates the bill before confirming. Prices, showtimes, occupancy, and payment screens are simulated. The QR code identifies the local demo booking and cannot be used for admission.

For temporary data, set the environment variable `CINEMA_DB` to `:memory:` before starting the Node server. For a different port, set `PORT`. The server listens on loopback only.

## Code & contact

**Request code on Instagram** opens [@swe_adarsh_nule](https://www.instagram.com/swe_adarsh_nule/). Visitors can DM **MOVIE** to request the project files. The creator shares the files manually.

Edit the two optional settings at the top of [creator.js](public/creator.js) before publishing. Use public links only. Leave a setting empty to show “Coming soon”.

- `supportURL` opens your optional coffee or tip page.
- `contactURL` opens a business profile or a `mailto:` link for custom development.

Use an HTTPS link for your tip page. The site opens that page directly and does not collect payment details.

On the published HTTPS site, **Code & contact → Copy demo link** copies the current website address without its query or fragment. Use that address for demo requests.
