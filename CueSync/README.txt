CueSync 1.8  |  Chrome and Edge on desktop  |  Chromium 114+

UPDATE AN EXISTING INSTALLATION
1. Extract the ZIP. Open chrome://extensions or edge://extensions.
   Enable Developer mode. Keep one CueSync entry, disabling all others.
2. To update in place, copy the contents of the extracted CueSync
   folder into the folder you previously loaded, replacing its extension
   files. The new manifest.json must replace the old one at the same level.
3. Click Reload on the CueSync card. Verify it shows 1.8.0.
4. Refresh your YouTube tab. Confirm the video and reload your SRT if
   needed. Only one CueSync copy should be enabled.

FIRST INSTALL OR NEW FOLDER
Disable any older copies. Click Load unpacked and choose the extracted
CueSync folder containing manifest.json. Pin CueSync and refresh
the video tab. A new folder may have its own local preferences and
saved files. Keep the original SRT.

POPUP THEMES
Click the palette icon beside Settings in the upper right. Pick any of
the three designs. Your choice takes effect immediately.

• Eclipse uses violet controls and a twilight landscape.
• Signal uses lime controls, compact labels and marked sliders.
• Lagoon uses teal controls and a lighthouse at night. It is the default.

In Eclipse and Signal, Files and Appearance are above the controls.
In Lagoon they are at the bottom. The theme changes only the popup.
Switching themes keeps your video, loaded files and subtitle settings.
Choose Apply to video to commit subtitle edits before closing the popup.

The extension saves the theme name in its own local storage. In private
browsing, theme changes last until you close the popup. Clear all saved
data resets the theme to Lagoon along with your other preferences.

FILES
Start your movie. Open CueSync, check the title and duration, and click
Use this video. If there are several players, select the one you want.
Wait for Video locked. Pick Track 1 or Track 2. A colored border marks the
selected track. Choose one file in any of these ways.

• Drop the file onto the locked video, even with the popup closed.
• Drop it into the open popup.
• Click Browse files.

Look for the CueSync 1.8 label while dragging. After the drop, open
CueSync and check that Track 1 or Track 2 shows your filename. If it
doesn't, use Browse files in the popup. Another extension can receive
file drops before CueSync. Disable older copies and refresh the video.

Each track follows the video clock using the file's timestamps. Both
tracks can play together. An invalid replacement keeps the previous file.
A duration warning means you may have a different edit of the movie.
If text looks garbled, select the encoding and reload the file.
For an older Arabic file, try Arabic 1256.

APPEARANCE
1. Pause on a line. In Files, check Show track for the file you want.
2. Open Appearance. Click the color swatch beside the filename. Size,
   height, font, bold, outline and background opacity affect both tracks.
   Height sets the distance above the bottom edge of the video.
3. Check the preview, then click Apply to video before closing the popup.
   The message below the button confirms the result or tells you what
   needs attention. Reset previews the defaults. Click Apply to use them.

Between lines, Apply briefly shows a sample from your file. It clears
as soon as dialogue starts. With no file, Appearance lets you browse
or drop the file directly. If all tracks are hidden, click Show track.
The preview uses the first line of each visible file. The video shows
the current dialogue. Apply requires a visible file.

ONE COPY OF EACH LINE
In Files, Hide other captions starts on for every new video lock. While
a CueSync track is enabled, this hides YouTube's caption layer, browser
captions and recognizable older CueSync overlays on that player. The CC
setting itself stays unchanged. To see the site's captions again, turn
off Hide other captions, hide all loaded tracks, or click Unlock. If you
want two languages, load a different file into Track 2. You can keep
Hide other captions on. Matching lines are shown once.

If two copies appear, pause on a line and click Unlock. The line that
disappears belongs to the current CueSync session. If another line stays,
turn off YouTube CC, disable older CueSync copies and other subtitle
extensions, then refresh the video tab. If the line is part of the actual
video image, CueSync cannot remove it.

Try applying the style outside fullscreen if a player falls back to
browser-native caption styling.

SAMPLES
Try Samples/Sample-EN.srt and Samples/Sample-AR.srt on the first 12
seconds of a video. For Samples/Bilingual.zip, load the ZIP into each
track and choose a different entry each time. After dropping a ZIP with
multiple entries onto the player, open CueSync to choose the file.

TRANSCRIPT AND EXPORT
In Files, click Open transcript. Search for a line, click a line to play
from it, or use Follow, Previous, Replay and Next. Loop line and Auto-pause
are mutually exclusive. Closing the panel ends these modes. Appearance
on video in this panel changes size, height and the selected color directly.
CueSync registers no keyboard shortcuts. There are no manual timing controls.

Export SRT saves a UTF-8 copy of the selected subtitles with the playback
timestamps. Files restored from an older installation can retain saved
time adjustments. Reload the original file to use its original timestamps.
Your source file is never edited.

LOCAL DATA
Applied appearance settings are saved locally by default. Remember this
video is optional. It saves both parsed tracks, filenames and display
preferences. To restore them, open CueSync and confirm the same video.
Uncheck Remember this video to forget these tracks. Unlock releases the
player. Remove track clears it and updates the saved copy if enabled.
The sliders icon opens Clear all saved data. Other open tabs can retain
their current display until you unlock or refresh them.

CueSync keeps up to 20 videos or about 48 MB of saved subtitle data.
The oldest records are removed first. It uses the extension's local
database and makes no network requests. Anyone with access to this browser
profile may have access to saved subtitles. Sites can have their own drop
handlers. Browse files avoids dropping files onto a site. Page scripts
can read browser-native fullscreen caption tracks.

SUPPORTED FILES AND LIMITS
Text SRT, WebVTT, ASS, SSA, timestamped TXT and ZIP. Up to 8 MB per file
or ZIP and per extracted entry, 50,000 cues per track and 250 entries per
archive. Use stored or Deflate ZIPs without passwords or split volumes.
Image subtitles, karaoke effects and embedded fonts are unsupported.
The player displays up to ten simultaneous lines per track.

Use a direct video page. Detection reads the player and page metadata.
It does not identify movies by sound or picture. A page that replaces
its player can require a new lock. Cross-site embeds, protected browser
pages, picture-in-picture, casting and live streams are outside this build.

BUNDLED FONTS
The popup uses DM Sans, Space Grotesk, DM Mono and Manrope. Font files
are local. The respective SIL Open Font Licenses are included in DM-OFL.txt,
Space-OFL.txt, Mono-OFL.txt and Manrope-OFL.txt.
