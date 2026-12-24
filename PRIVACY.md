# How CueSync handles your data

CueSync 1.8.0 processes subtitle files in your browser. Its code makes no network requests and contains no analytics, external font requests or account sign-in. The video site still operates under its own privacy practices.

## Access to the current tab

- **activeTab** lets CueSync work with the current page when you invoke the extension. It reads page and player information, including video identifiers, title, duration and playback position, to select the video and follow it.
- **scripting** lets CueSync run the local player code on that page. This code handles file drops, draws subtitles and displays the transcript.

The manifest requests no permanent access to all sites.

## Saved settings and files

The popup theme is stored locally. In private browsing the theme lasts only while the popup stays open. Applied subtitle appearance settings are saved in the extension's local database when storage is available.

**Remember this video** is optional. It stores parsed subtitles, filenames and playback preferences using a digest of the media identifier as a lookup key. The database keeps up to 20 saved videos or about 48 MB of subtitle data, removing older entries when necessary. Someone with access to the same browser profile may be able to view saved subtitles.

To remove a saved video's tracks, select that video and uncheck **Remember this video**. For a full reset open **Settings → Clear all saved data** and confirm. Unlock or refresh other open video tabs to clear active displays. The original subtitle files and SRT copies you exported remain on your device.

## Handling sensitive subtitles

A page or another extension may also handle a file dropped on a webpage. Choose **Browse files** inside CueSync to avoid dropping a file onto the page. Browser-native caption tracks used in some fullscreen players may be readable by page scripts. Only use sensitive material on pages you trust.
