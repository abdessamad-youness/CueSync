# CueSync 1.8 playback check

1. Disable previous copies, load the new folder and refresh the video page. Use a video with YouTube captions available. Turn on CC.
2. Pause at 2 seconds. Click **Use this video** and open **Appearance** before loading any file. You should see **Browse files**. Close the popup, drop `Samples/Sample-AR.srt` on the video, then reopen CueSync. Check the filename and **Show track**.
3. Open **Appearance**. Set the color next to the Arabic filename to dark red, size to 60%, height to 2% and background to 0%. Turn off Bold and Outline. The popup preview should change first.
4. Click **Apply to video**. The same paused Arabic line should turn dark red, shrink and move down. Read the message below the button. Close and reopen the popup to check that the settings were kept.
5. Add `Samples/Sample-EN.srt` in Track 2. Give it a different color and apply. Both lines should share the new height and size, each with its own color.
6. Resume playback. Try fullscreen, then return to normal view. On a video longer than 15 seconds, seek to 14 seconds and click Apply. A brief sample should appear in the gap. Seek back to 2 seconds to see the dialogue.
7. Click **Reset** and **Apply to video** to restore the original appearance.

## Check the three popup themes

- Use the palette beside Settings to choose Eclipse, Signal or Lagoon. Check that the preview illustration and the popup layout change together.
- Change a subtitle color while paused. Switch themes before applying it. The draft color should remain in the popup while the subtitle on the video stays unchanged.
- Click Apply to video. Close and reopen the popup. Verify the selected theme, loaded files and applied color. With both tracks visible, switch themes again. The active video and colors should remain unchanged.
- Check that the top bar has no version badge. Files and Appearance should be at the bottom in Lagoon and above the controls in the other designs.

## Check for duplicate captions

- With at least one visible file, check that **Files → Hide other captions** is enabled. The YouTube captions should disappear while your file stays visible.
- Uncheck it to see both sources. Check it again and try changing the player size or entering fullscreen.
- Try adding the same SRT in the other track. CueSync should keep your current files and ask for different subtitles.
- Click **Unlock**. Your loaded subtitles should disappear. The original captions should return if CC is enabled.

## What was tested

The popup tests covered all three themes, preference restoration, preserving in-progress edits and applying colors to two active tracks. The development tests used a local video in headless Chromium, a separate popup document, a simulated YouTube player layout and test bridges for extension APIs. They covered selecting a video, browsing and dropping files, dual subtitles, ZIP selection, local IndexedDB storage, the transcript and SRT export.

A separate Chromium test ran the player code in an isolated JavaScript context and measured the colored subtitle pixels before and after applying changes on a paused and playing video, including fullscreen. The duplicate-line test ran an older CueSync player and the new one on the same video in separate JavaScript contexts. It counted white and red pixels, checked caption restoration and tested browser-native captions and a simulated YouTube caption layer.

Earlier tests on the same playback engine reproduced an earlier copy receiving the file while 1.6 still showed two empty tracks. That build received the drop with 1.2, 1.3, 1.4 and 1.5 each active in separate runs. A pixel check verified that the Arabic line turned dark red with 60% size, 2% height and a transparent background. A separate test applied appearance after restoring a remembered file.

These checks did not run on live YouTube or in an installed Chrome or Edge extension.
