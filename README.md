![CueSync](assets/banner.svg)

# CueSync

Watch a video with your own subtitle file, or put two languages on screen at once. CueSync follows the video clock and lets you change how the subtitles look while you watch.

**Desktop Chrome and Edge** · Manifest V3 · Chromium 114+ · Local processing

| Eclipse | Signal | Lagoon |
| :---: | :---: | :---: |
| ![Purple sunset over mountains](CueSync/eclipse.svg) | ![A pine forest beside a lake](CueSync/signal.svg) | ![A lighthouse at night](CueSync/lagoon.svg) |
| Violet | Lime | Teal · default |

Choose the palette icon beside Settings to change the popup theme. Each theme keeps your active video, subtitle files and colors.

## Install from a release

1. Open **Releases** on this repository. Under **Assets**, download **CueSync-1.8.0.zip** and extract it.
2. Go to `chrome://extensions` or `edge://extensions` and enable **Developer mode**.
3. Select **Load unpacked** and choose the extracted **CueSync** folder containing `manifest.json`.
4. Pin CueSync and refresh the video tab.

If you cloned the repository, load the [CueSync](CueSync/) subfolder directly. No build step is required.

**Upgrading?** Replace the contents of your existing extension folder, click **Reload** on its extensions page, then refresh the video tab. Keep only one copy of CueSync enabled. A second copy can intercept file drops.

## Try it with two languages

1. Open an ordinary video page and pause two seconds into the video.
2. Open CueSync, check the title and duration, then choose **Use this video**. If you see several players, select the one you want.
3. Once the video is locked, drop [Sample-AR.srt](CueSync/Samples/Sample-AR.srt) onto the player or use **Browse files**. Both samples are already in the extracted `Samples` folder.
4. Select **Track 2** and add [Sample-EN.srt](CueSync/Samples/Sample-EN.srt). Both samples cover the first 12 seconds.
5. In **Appearance**, choose a color for each track, adjust text size and height, then click **Apply to video**. Each track has its own color. The other style controls affect both tracks.

**Seeing the same line twice?** Leave **Hide other captions** on. Choose **Unlock** to remove CueSync subtitles and check what remains. Video text baked into the image cannot be hidden.

## What you can do

- Load SRT, WebVTT, ASS, SSA, timestamped TXT and ZIP files. Try Arabic 1256 for older Arabic files that display incorrectly.
- Pick a font, change weight and outline, and set background opacity.
- Search the transcript, jump to a line, loop a phrase or pause after each line.
- Export the selected track as UTF-8 SRT. The original file stays unchanged.
- Turn on **Remember this video** to restore both tracks when you select the same video again.

## Limits and testing

Choose a subtitle file timed for your cut of the video. CueSync reads timestamps and player metadata. It does not identify films by sound or correct a mismatched edit.

The file limit is 8 MB per file, archive or extracted entry. Each track can contain up to 50,000 cues. Image subtitles, complex ASS effects and password-protected archives are unsupported. Use a direct video page. Cross-site embeds, picture-in-picture, casting and live streams are outside this release.

The development tests used local video in Chromium and a simulated YouTube player. Live YouTube and installed Chrome or Edge checks remain unverified. See the [playback checklist](CueSync/TESTING.md) and [full guide](CueSync/README.txt).

## Privacy and fonts

CueSync processes files locally. The [privacy guide](PRIVACY.md) explains the two permissions, what is saved and how to clear it.

Bundled fonts include [DM Sans](CueSync/DM-OFL.txt), [DM Mono](CueSync/Mono-OFL.txt), [Manrope](CueSync/Manrope-OFL.txt) and [Space Grotesk](CueSync/Space-OFL.txt). Each link opens the corresponding font license.
